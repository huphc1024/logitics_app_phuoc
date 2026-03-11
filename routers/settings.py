from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import SystemSettings, User, UserRole
from schemas import WorkingTimeSettingsResponse, WorkingTimeSettingsUpdate
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/settings", tags=["Settings"])


def get_setting_value(db: Session, key: str, default: str = "") -> str:
    """Lấy giá trị setting theo key"""
    setting = db.query(SystemSettings).filter(SystemSettings.key == key).first()
    return setting.value if setting else default


def set_setting_value(db: Session, key: str, value: str, description: Optional[str] = None):
    """Tạo hoặc cập nhật setting"""
    setting = db.query(SystemSettings).filter(SystemSettings.key == key).first()
    if setting:
        setting.value = value
        if description:
            setting.description = description
    else:
        setting = SystemSettings(key=key, value=value, description=description)
        db.add(setting)
    db.commit()
    db.refresh(setting)
    return setting


@router.get("/working-time", response_model=WorkingTimeSettingsResponse)
def get_working_time_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Lấy cài đặt giờ làm việc (SYSTEM only)
    """
    return {
        "working_start_time": get_setting_value(db, "workingStartTime", "08:00"),
        "working_end_time": get_setting_value(db, "workingEndTime", "17:00"),
        "late_threshold_minutes": int(get_setting_value(db, "lateThresholdMinutes", "15")),
        "early_leave_threshold_minutes": int(get_setting_value(db, "earlyLeaveThresholdMinutes", "30")),
        "working_days_per_week": int(get_setting_value(db, "workingDaysPerWeek", "5")),
    }


@router.put("/working-time", response_model=WorkingTimeSettingsResponse)
def update_working_time_settings(
    settings: WorkingTimeSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Cập nhật cài đặt giờ làm việc (SYSTEM only)
    """
    # Validate time format (HH:mm)
    import re
    time_pattern = re.compile(r'^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$')
    
    if settings.working_start_time and not time_pattern.match(settings.working_start_time):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="working_start_time must be in HH:mm format"
        )
    
    if settings.working_end_time and not time_pattern.match(settings.working_end_time):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="working_end_time must be in HH:mm format"
        )
    
    # Validate positive numbers
    if settings.late_threshold_minutes is not None and settings.late_threshold_minutes < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="late_threshold_minutes must be a positive number"
        )
    
    if settings.early_leave_threshold_minutes is not None and settings.early_leave_threshold_minutes < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="early_leave_threshold_minutes must be a positive number"
        )
    
    if settings.working_days_per_week is not None:
        if settings.working_days_per_week < 1 or settings.working_days_per_week > 7:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="working_days_per_week must be between 1 and 7"
            )
    
    # Update settings
    if settings.working_start_time is not None:
        set_setting_value(
            db, 
            "workingStartTime", 
            settings.working_start_time,
            "Giờ bắt đầu làm việc (format: HH:MM)"
        )
    
    if settings.working_end_time is not None:
        set_setting_value(
            db, 
            "workingEndTime", 
            settings.working_end_time,
            "Giờ kết thúc làm việc (format: HH:MM)"
        )
    
    if settings.late_threshold_minutes is not None:
        set_setting_value(
            db, 
            "lateThresholdMinutes", 
            str(settings.late_threshold_minutes),
            "Số phút muộn cho phép (tính từ giờ bắt đầu)"
        )
    
    if settings.early_leave_threshold_minutes is not None:
        set_setting_value(
            db, 
            "earlyLeaveThresholdMinutes", 
            str(settings.early_leave_threshold_minutes),
            "Số phút về sớm cho phép (tính từ giờ kết thúc)"
        )
    
    if settings.working_days_per_week is not None:
        set_setting_value(
            db, 
            "workingDaysPerWeek", 
            str(settings.working_days_per_week),
            "Số ngày làm việc trong tuần"
        )
    
    # Return updated settings
    return {
        "working_start_time": get_setting_value(db, "workingStartTime", "08:00"),
        "working_end_time": get_setting_value(db, "workingEndTime", "17:00"),
        "late_threshold_minutes": int(get_setting_value(db, "lateThresholdMinutes", "15")),
        "early_leave_threshold_minutes": int(get_setting_value(db, "earlyLeaveThresholdMinutes", "30")),
        "working_days_per_week": int(get_setting_value(db, "workingDaysPerWeek", "5")),
    }
