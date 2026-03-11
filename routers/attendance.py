from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date, time, timedelta
import json
from database import get_db
from models import Attendance, AttendanceStatus, User, UserRole, SystemSettings
from schemas import (
    AttendanceResponse, 
    AttendanceCreate, 
    AttendanceUpdate,
    AttendanceWithUser
)
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/attendance", tags=["Attendance"])


def get_system_setting(db: Session, key: str, default_value: str) -> str:
    """Lấy system setting, nếu không có thì trả về default"""
    setting = db.query(SystemSettings).filter(SystemSettings.key == key).first()
    if setting:
        return setting.value
    return default_value


def get_working_time_settings(db: Session) -> dict:
    """Lấy cài đặt giờ làm việc từ system settings"""
    working_start_time_str = get_system_setting(db, "workingStartTime", "08:00")
    working_end_time_str = get_system_setting(db, "workingEndTime", "17:00")
    late_threshold = int(get_system_setting(db, "lateThresholdMinutes", "15"))
    early_leave_threshold = int(get_system_setting(db, "earlyLeaveThresholdMinutes", "30"))
    
    # Parse time strings (format: "HH:MM")
    start_hour, start_minute = map(int, working_start_time_str.split(":"))
    end_hour, end_minute = map(int, working_end_time_str.split(":"))
    
    return {
        "working_start_time": time(start_hour, start_minute),
        "working_end_time": time(end_hour, end_minute),
        "late_threshold_minutes": late_threshold,
        "early_leave_threshold_minutes": early_leave_threshold
    }


def calculate_attendance_status(
    check_in_time: Optional[datetime],
    check_out_time: Optional[datetime],
    working_date: date,
    settings: dict
) -> AttendanceStatus:
    """Tính toán trạng thái chấm công"""
    if not check_in_time:
        return AttendanceStatus.ABSENT
    
    # So sánh check-in với giờ bắt đầu làm việc
    check_in_time_only = check_in_time.time()
    working_start = settings["working_start_time"]
    late_threshold = settings["late_threshold_minutes"]
    
    # Tính số phút muộn
    check_in_minutes = check_in_time_only.hour * 60 + check_in_time_only.minute
    start_minutes = working_start.hour * 60 + working_start.minute
    
    if check_in_minutes > start_minutes + late_threshold:
        return AttendanceStatus.LATE
    
    # Nếu đã check-out, kiểm tra early leave
    if check_out_time:
        check_out_time_only = check_out_time.time()
        working_end = settings["working_end_time"]
        early_leave_threshold = settings["early_leave_threshold_minutes"]
        
        check_out_minutes = check_out_time_only.hour * 60 + check_out_time_only.minute
        end_minutes = working_end.hour * 60 + working_end.minute
        
        if check_out_minutes < end_minutes - early_leave_threshold:
            return AttendanceStatus.EARLY_LEAVE
    
    return AttendanceStatus.ON_TIME


def calculate_working_hours(check_in_time: Optional[datetime], check_out_time: Optional[datetime]) -> float:
    """Tính tổng giờ làm việc"""
    if not check_in_time or not check_out_time:
        return 0.0
    
    delta = check_out_time - check_in_time
    return round(delta.total_seconds() / 3600.0, 2)  # Convert to hours


@router.post("/check-in", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
def check_in(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Check-in cho user hiện tại
    - Chỉ được check-in 1 lần/ngày
    - Không được check-in nếu user bị khóa
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is locked, cannot check-in"
        )
    
    # Lấy ngày hôm nay (chỉ lấy date, không có time)
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, time.min)
    today_end = datetime.combine(today, time.max)
    
    # Kiểm tra đã check-in chưa
    existing = db.query(Attendance).filter(
        Attendance.user_id == current_user.id,
        Attendance.working_date >= today_start,
        Attendance.working_date <= today_end
    ).first()
    
    if existing and existing.check_in_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already checked in today"
        )
    
    # Lấy settings
    settings = get_working_time_settings(db)
    
    # Tạo hoặc cập nhật attendance record
    now = datetime.utcnow()
    if existing:
        # Update existing record
        existing.check_in_time = now
        existing.working_date = datetime.combine(today, time.min)
        existing.attendance_status = calculate_attendance_status(
            now, existing.check_out_time, today, settings
        )
        db.commit()
        db.refresh(existing)
        return existing
    else:
        # Create new record
        new_attendance = Attendance(
            user_id=current_user.id,
            working_date=datetime.combine(today, time.min),
            check_in_time=now,
            attendance_status=calculate_attendance_status(now, None, today, settings)
        )
        db.add(new_attendance)
        db.commit()
        db.refresh(new_attendance)
        return new_attendance


@router.post("/check-out", response_model=AttendanceResponse)
def check_out(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Check-out cho user hiện tại
    - Phải check-in trước khi check-out
    - Tính toán total_working_hours và attendance_status
    """
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, time.min)
    today_end = datetime.combine(today, time.max)
    
    # Tìm attendance record hôm nay
    attendance = db.query(Attendance).filter(
        Attendance.user_id == current_user.id,
        Attendance.working_date >= today_start,
        Attendance.working_date <= today_end
    ).first()
    
    if not attendance or not attendance.check_in_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must check-in before check-out"
        )
    
    if attendance.check_out_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already checked out today"
        )
    
    # Lấy settings
    settings = get_working_time_settings(db)
    
    # Update check-out
    now = datetime.utcnow()
    attendance.check_out_time = now
    attendance.total_working_hours = calculate_working_hours(attendance.check_in_time, now)
    attendance.attendance_status = calculate_attendance_status(
        attendance.check_in_time, now, today, settings
    )
    
    db.commit()
    db.refresh(attendance)
    return attendance


@router.get("/history", response_model=List[AttendanceWithUser])
def get_attendance_history(
    user_id: Optional[int] = Query(None, description="Filter by user ID (optional)"),
    start_date: Optional[date] = Query(None, description="Start date filter"),
    end_date: Optional[date] = Query(None, description="End date filter"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy lịch sử chấm công
    - EMPLOYEE: chỉ xem được của mình
    - MANAGEMENT: xem được của EMPLOYEE users
    - SYSTEM: xem được tất cả
    """
    query = db.query(Attendance)
    
    # RBAC: Filter based on role
    if current_user.role == UserRole.EMPLOYEE:
        # Employee chỉ xem được của mình
        query = query.filter(Attendance.user_id == current_user.id)
    elif current_user.role == UserRole.MANAGEMENT:
        # Manager xem được của employee users
        if user_id:
            # Check if target user is employee
            target_user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
            if not target_user:
                raise HTTPException(status_code=404, detail="User not found")
            if target_user.role != UserRole.EMPLOYEE:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Managers can only view attendance of employee users"
                )
            query = query.filter(Attendance.user_id == user_id)
        else:
            # Get all employee user IDs
            employee_ids = db.query(User.id).filter(
                User.role == UserRole.EMPLOYEE,
                User.is_deleted == False
            ).subquery()
            query = query.filter(Attendance.user_id.in_(employee_ids))
    # SYSTEM can see all, no filter needed
    
    # Apply user_id filter if provided (and allowed by RBAC)
    if user_id and current_user.role in [UserRole.SYSTEM, UserRole.MANAGEMENT]:
        query = query.filter(Attendance.user_id == user_id)
    
    # Date filters
    if start_date:
        query = query.filter(Attendance.working_date >= datetime.combine(start_date, time.min))
    if end_date:
        query = query.filter(Attendance.working_date <= datetime.combine(end_date, time.max))
    
    # Order by date descending
    query = query.order_by(Attendance.working_date.desc())
    
    attendances = query.offset(skip).limit(limit).all()
    
    # Populate user info
    result = []
    for att in attendances:
        user = db.query(User).filter(User.id == att.user_id).first()
        att_dict = {
            "id": att.id,
            "user_id": att.user_id,
            "working_date": att.working_date.date() if isinstance(att.working_date, datetime) else att.working_date,
            "check_in_time": att.check_in_time,
            "check_out_time": att.check_out_time,
            "total_working_hours": att.total_working_hours,
            "attendance_status": att.attendance_status,
            "created_at": att.created_at,
            "updated_at": att.updated_at,
            "user": {
                "id": user.id,
                "username": user.username,
                "full_name": user.full_name,
                "email": user.email,
                "role": user.role.value if hasattr(user.role, 'value') else str(user.role)
            } if user else None
        }
        result.append(AttendanceWithUser(**att_dict))
    
    return result


@router.get("/today", response_model=Optional[AttendanceResponse])
def get_today_attendance(
    user_id: Optional[int] = Query(None, description="User ID (optional, defaults to current user)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Lấy attendance record hôm nay của user"""
    target_user_id = user_id if user_id else current_user.id
    
    # RBAC check
    if target_user_id != current_user.id:
        if current_user.role == UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Can only view own attendance"
            )
        elif current_user.role == UserRole.MANAGEMENT:
            target_user = db.query(User).filter(User.id == target_user_id, User.is_deleted == False).first()
            if not target_user or target_user.role != UserRole.EMPLOYEE:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Can only view attendance of employee users"
                )
    
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, time.min)
    today_end = datetime.combine(today, time.max)
    
    attendance = db.query(Attendance).filter(
        Attendance.user_id == target_user_id,
        Attendance.working_date >= today_start,
        Attendance.working_date <= today_end
    ).first()
    
    return attendance


@router.put("/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: int,
    attendance_update: AttendanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Chỉnh sửa attendance record (SYSTEM only)
    """
    attendance = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Lấy settings
    settings = get_working_time_settings(db)
    
    # Update fields
    if attendance_update.check_in_time is not None:
        attendance.check_in_time = attendance_update.check_in_time
    if attendance_update.check_out_time is not None:
        attendance.check_out_time = attendance_update.check_out_time
    if attendance_update.attendance_status is not None:
        attendance.attendance_status = attendance_update.attendance_status
    
    # Recalculate if times changed
    if attendance_update.check_in_time is not None or attendance_update.check_out_time is not None:
        attendance.total_working_hours = calculate_working_hours(
            attendance.check_in_time, attendance.check_out_time
        )
        # Recalculate status if not explicitly set
        if attendance_update.attendance_status is None:
            working_date = attendance.working_date.date() if isinstance(attendance.working_date, datetime) else attendance.working_date
            attendance.attendance_status = calculate_attendance_status(
                attendance.check_in_time,
                attendance.check_out_time,
                working_date,
                settings
            )
    
    db.commit()
    db.refresh(attendance)
    return attendance
