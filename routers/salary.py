from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date, and_
from typing import List, Optional
from datetime import datetime, date, timedelta
from calendar import monthrange
from database import get_db
from models import Salary, User, UserRole, Attendance, AttendanceStatus, SystemSettings
from schemas import (
    SalaryResponse,
    SalaryCreate,
    SalaryUpdate,
    SalaryWithUser,
    SalaryCalculateRequest
)
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/salary", tags=["Salary"])


def get_system_setting(db: Session, key: str, default_value: str) -> str:
    """Lấy system setting, nếu không có thì trả về default"""
    setting = db.query(SystemSettings).filter(SystemSettings.key == key).first()
    if setting:
        return setting.value
    return default_value


def calculate_salary_from_attendance(
    db: Session,
    user_id: int,
    salary_month: str,
    base_salary: float
) -> dict:
    """
    Tính lương dựa trên dữ liệu chấm công
    Returns: {
        'actual_working_days': int,
        'absent_days': int,
        'late_days': int,
        'early_leave_days': int,
        'total_working_hours': float,
        'calculated_salary': float
    }
    """
    # Parse salary month (YYYY-MM)
    year, month = map(int, salary_month.split("-"))
    
    # Get working days per week from settings
    working_days_per_week = int(get_system_setting(db, "workingDaysPerWeek", "5"))
    
    # Calculate total working days in the month
    total_days_in_month = monthrange(year, month)[1]
    # Approximate: (total_days_in_month / 7) * working_days_per_week
    total_working_days = int((total_days_in_month / 7) * working_days_per_week)
    
    # Get month date range
    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1) - timedelta(days=1)
    else:
        month_end = datetime(year, month + 1, 1) - timedelta(days=1)
    
    month_start = datetime.combine(month_start.date(), datetime.min.time())
    month_end = datetime.combine(month_end.date(), datetime.max.time())
    
    # Get attendance data for the month
    attendances = db.query(Attendance).filter(
        Attendance.user_id == user_id,
        Attendance.working_date >= month_start,
        Attendance.working_date <= month_end
    ).all()
    
    # Count attendance statuses
    actual_working_days = 0
    absent_days = 0
    late_days = 0
    early_leave_days = 0
    total_working_hours = 0.0
    
    for att in attendances:
        if att.attendance_status == AttendanceStatus.ON_TIME:
            actual_working_days += 1
            total_working_hours += att.total_working_hours or 0.0
        elif att.attendance_status == AttendanceStatus.LATE:
            actual_working_days += 1
            late_days += 1
            total_working_hours += att.total_working_hours or 0.0
        elif att.attendance_status == AttendanceStatus.EARLY_LEAVE:
            actual_working_days += 1
            early_leave_days += 1
            total_working_hours += att.total_working_hours or 0.0
        elif att.attendance_status == AttendanceStatus.ABSENT:
            absent_days += 1
    
    # Calculate salary based on working days
    # Formula: (base_salary / total_working_days) * actual_working_days
    if total_working_days > 0:
        calculated_salary = (base_salary / total_working_days) * actual_working_days
    else:
        calculated_salary = 0.0
    
    return {
        'actual_working_days': actual_working_days,
        'absent_days': absent_days,
        'late_days': late_days,
        'early_leave_days': early_leave_days,
        'total_working_hours': round(total_working_hours, 2),
        'calculated_salary': round(calculated_salary, 2),
        'total_working_days': total_working_days
    }


@router.post("/calculate", response_model=SalaryResponse)
def calculate_salary(
    request: SalaryCalculateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Tính lương cho một user trong tháng cụ thể (SYSTEM only)
    """
    # Check if user exists
    user = db.query(User).filter(User.id == request.user_id, User.is_deleted == False).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check if salary already exists for this month
    existing_salary = db.query(Salary).filter(
        Salary.user_id == request.user_id,
        Salary.salary_month == request.salary_month
    ).first()
    
    if existing_salary:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Salary for {request.salary_month} already exists for this user"
        )
    
    # Calculate salary from attendance
    calc_result = calculate_salary_from_attendance(
        db, request.user_id, request.salary_month, request.base_salary
    )
    
    # Calculate final salary
    calculated_base = calc_result['calculated_salary']
    bonus = request.bonus or 0.0
    deduction = request.deduction or 0.0
    final_salary = calculated_base + bonus - deduction
    
    # If final_salary is provided, use it (manual override)
    if hasattr(request, 'final_salary') and request.final_salary is not None:
        final_salary = request.final_salary
    
    # Create salary record
    salary = Salary(
        user_id=request.user_id,
        base_salary=request.base_salary,
        bonus=request.bonus or 0.0,
        deduction=request.deduction or 0.0,
        final_salary=final_salary,
        salary_month=request.salary_month,
        note=None  # Note not in SalaryCalculateRequest
    )
    
    try:
        db.add(salary)
        db.commit()
        db.refresh(salary)
        return salary
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating salary record: {str(e)}"
        )


@router.post("/", response_model=SalaryResponse, status_code=status.HTTP_201_CREATED)
def create_salary(
    salary: SalaryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Tạo mới bản ghi lương (SYSTEM only)
    """
    # Check if user exists
    user = db.query(User).filter(User.id == salary.user_id, User.is_deleted == False).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check if salary already exists for this month
    existing_salary = db.query(Salary).filter(
        Salary.user_id == salary.user_id,
        Salary.salary_month == salary.salary_month
    ).first()
    
    if existing_salary:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Salary for {salary.salary_month} already exists for this user"
        )
    
    # Calculate final salary if not provided
    final_salary = salary.final_salary
    if final_salary is None:
        final_salary = salary.base_salary + salary.bonus - salary.deduction
    
    db_salary = Salary(
        user_id=salary.user_id,
        base_salary=salary.base_salary,
        bonus=salary.bonus,
        deduction=salary.deduction,
        final_salary=final_salary,
        salary_month=salary.salary_month,
        note=salary.note
    )
    
    db.add(db_salary)
    db.commit()
    db.refresh(db_salary)
    
    return db_salary


@router.put("/{salary_id}", response_model=SalaryResponse)
def update_salary(
    salary_id: int,
    salary_update: SalaryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Cập nhật bản ghi lương (SYSTEM only)
    """
    salary = db.query(Salary).filter(Salary.id == salary_id).first()
    if not salary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Salary record not found"
        )
    
    # Update fields
    if salary_update.base_salary is not None:
        salary.base_salary = salary_update.base_salary
    if salary_update.bonus is not None:
        salary.bonus = salary_update.bonus
    if salary_update.deduction is not None:
        salary.deduction = salary_update.deduction
    if salary_update.note is not None:
        salary.note = salary_update.note
    
    # Recalculate final salary if any relevant field changed
    if (salary_update.base_salary is not None or 
        salary_update.bonus is not None or 
        salary_update.deduction is not None):
        if salary_update.final_salary is None:
            # Auto calculate
            salary.final_salary = salary.base_salary + salary.bonus - salary.deduction
        else:
            # Manual override
            salary.final_salary = salary_update.final_salary
    elif salary_update.final_salary is not None:
        salary.final_salary = salary_update.final_salary
    
    salary.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(salary)
    
    return salary


@router.delete("/{salary_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_salary(
    salary_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Xóa bản ghi lương (SYSTEM only)
    """
    salary = db.query(Salary).filter(Salary.id == salary_id).first()
    if not salary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Salary record not found"
        )
    
    db.delete(salary)
    db.commit()
    
    return None


@router.get("/me", response_model=List[SalaryResponse])
def get_my_salary(
    salary_month: Optional[str] = Query(None, pattern=r"^\d{4}-\d{2}$", description="Filter by month (YYYY-MM)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy lương của chính mình (EMPLOYER only)
    """
    if current_user.role != UserRole.EMPLOYEE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only employees can view their own salary"
        )
    
    query = db.query(Salary).filter(Salary.user_id == current_user.id)
    
    if salary_month:
        query = query.filter(Salary.salary_month == salary_month)
    
    salaries = query.order_by(Salary.salary_month.desc()).all()
    
    return salaries


@router.get("/employers", response_model=List[SalaryWithUser])
def get_employer_salaries(
    salary_month: Optional[str] = Query(None, pattern=r"^\d{4}-\d{2}$", description="Filter by month (YYYY-MM)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.MANAGEMENT]))
):
    """
    Lấy danh sách lương của EMPLOYER users (MANAGER only)
    """
    # Get all EMPLOYEE user IDs
    employee_ids = db.query(User.id).filter(
        User.role == UserRole.EMPLOYEE,
        User.is_deleted == False
    ).all()
    employee_id_list = [uid[0] for uid in employee_ids]
    
    if not employee_id_list:
        return []
    
    query = db.query(Salary, User).join(User).filter(
        Salary.user_id.in_(employee_id_list)
    )
    
    if salary_month:
        query = query.filter(Salary.salary_month == salary_month)
    
    results = query.order_by(Salary.salary_month.desc(), User.full_name).all()
    
    salary_list = []
    for salary, user in results:
        salary_dict = {
            "id": salary.id,
            "user_id": salary.user_id,
            "base_salary": salary.base_salary,
            "bonus": salary.bonus,
            "deduction": salary.deduction,
            "final_salary": salary.final_salary,
            "salary_month": salary.salary_month,
            "note": salary.note,
            "created_at": salary.created_at,
            "updated_at": salary.updated_at,
            "user_name": user.full_name if user.full_name else user.username,
            "user_role": user.role.value if hasattr(user.role, 'value') else str(user.role)
        }
        salary_list.append(salary_dict)
    
    return salary_list


@router.get("/", response_model=List[SalaryWithUser])
def get_all_salaries(
    salary_month: Optional[str] = Query(None, pattern=r"^\d{4}-\d{2}$", description="Filter by month (YYYY-MM)"),
    user_id: Optional[int] = Query(None, description="Filter by user ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Lấy tất cả bản ghi lương (SYSTEM only)
    """
    query = db.query(Salary, User).join(User).filter(User.is_deleted == False)
    
    if salary_month:
        query = query.filter(Salary.salary_month == salary_month)
    
    if user_id:
        query = query.filter(Salary.user_id == user_id)
    
    results = query.order_by(Salary.salary_month.desc(), User.full_name).all()
    
    salary_list = []
    for salary, user in results:
        salary_dict = {
            "id": salary.id,
            "user_id": salary.user_id,
            "base_salary": salary.base_salary,
            "bonus": salary.bonus,
            "deduction": salary.deduction,
            "final_salary": salary.final_salary,
            "salary_month": salary.salary_month,
            "note": salary.note,
            "created_at": salary.created_at,
            "updated_at": salary.updated_at,
            "user_name": user.full_name if user.full_name else user.username,
            "user_role": user.role.value if hasattr(user.role, 'value') else str(user.role)
        }
        salary_list.append(salary_dict)
    
    return salary_list
