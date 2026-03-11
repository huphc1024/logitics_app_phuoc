from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_, cast, Date
from typing import List, Optional
from datetime import datetime, date, timedelta, time
from database import get_db
from models import User, UserRole, Attendance, AttendanceStatus, Product, Transaction, TransactionType
from schemas import DashboardSummaryResponse, AttendanceTrendResponse, WorkingHoursResponse, AttendanceTableResponse, LogisticsSummaryResponse, TransactionTrendResponse
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def get_user_filter_by_role(db: Session, current_user: User):
    """Lấy filter user IDs dựa trên role của current_user"""
    if current_user.role == UserRole.SYSTEM:
        # SYSTEM thấy tất cả
        return None
    elif current_user.role == UserRole.MANAGEMENT:
        # MANAGEMENT chỉ thấy EMPLOYEE
        employee_ids = db.query(User.id).filter(
            User.role == UserRole.EMPLOYEE,
            User.is_deleted == False
        ).all()
        return [uid[0] for uid in employee_ids]
    else:
        # EMPLOYEE chỉ thấy chính mình
        return [current_user.id]


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy summary metrics cho dashboard (attendance)
    - SYSTEM: thấy tất cả
    - MANAGEMENT: chỉ thấy EMPLOYEE
    - EMPLOYEE: trả về empty data (chỉ xem logistics)
    """
    user_filter = get_user_filter_by_role(db, current_user)
    
    # Attendance metrics chỉ dành cho SYSTEM và MANAGEMENT
    if current_user.role == UserRole.EMPLOYEE:
        # Return empty attendance data for employees
        return {
            "total_users": 0,
            "total_employers": 0,
            "total_managers": 0,
            "today_attendance": {
                "on_time": 0,
                "late": 0,
                "absent": 0
            },
            "total_working_hours_this_month": 0.0,
            "on_time_change_percent": 0.0,
            "working_hours_change_percent": 0.0
        }
    
    # Total Users
    total_users_query = db.query(User).filter(User.is_deleted == False)
    if user_filter:
        total_users_query = total_users_query.filter(User.id.in_(user_filter))
    total_users = total_users_query.count()
    
    # Total Employers
    total_employers_query = db.query(User).filter(
        User.role == UserRole.EMPLOYEE,
        User.is_deleted == False
    )
    if user_filter:
        total_employers_query = total_employers_query.filter(User.id.in_(user_filter))
    total_employers = total_employers_query.count()
    
    # Total Managers (SYSTEM only)
    total_managers = 0
    if current_user.role == UserRole.SYSTEM:
        total_managers = db.query(User).filter(
            User.role == UserRole.MANAGEMENT,
            User.is_deleted == False
        ).count()
    
    # Today's attendance
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, time.min)
    today_end = datetime.combine(today, time.max)
    
    today_attendance_query = db.query(Attendance).filter(
        Attendance.working_date >= today_start,
        Attendance.working_date <= today_end
    )
    if user_filter:
        today_attendance_query = today_attendance_query.filter(Attendance.user_id.in_(user_filter))
    
    today_attendance = today_attendance_query.all()
    
    today_on_time = len([a for a in today_attendance if a.attendance_status == AttendanceStatus.ON_TIME])
    today_late = len([a for a in today_attendance if a.attendance_status == AttendanceStatus.LATE])
    today_absent = len([a for a in today_attendance if a.attendance_status == AttendanceStatus.ABSENT])
    
    # Yesterday for comparison
    yesterday = today - timedelta(days=1)
    yesterday_start = datetime.combine(yesterday, time.min)
    yesterday_end = datetime.combine(yesterday, time.max)
    
    yesterday_attendance_query = db.query(Attendance).filter(
        Attendance.working_date >= yesterday_start,
        Attendance.working_date <= yesterday_end
    )
    if user_filter:
        yesterday_attendance_query = yesterday_attendance_query.filter(Attendance.user_id.in_(user_filter))
    
    yesterday_attendance = yesterday_attendance_query.all()
    yesterday_on_time = len([a for a in yesterday_attendance if a.attendance_status == AttendanceStatus.ON_TIME])
    
    # Calculate percentage change
    on_time_change = 0
    if yesterday_on_time > 0:
        on_time_change = ((today_on_time - yesterday_on_time) / yesterday_on_time) * 100
    elif today_on_time > 0:
        on_time_change = 100
    
    # Total working hours this month
    month_start = datetime.combine(today.replace(day=1), time.min)
    month_end = datetime.combine(today, time.max)
    
    month_hours_query = db.query(func.sum(Attendance.total_working_hours)).filter(
        Attendance.working_date >= month_start,
        Attendance.working_date <= month_end,
        Attendance.total_working_hours > 0
    )
    if user_filter:
        month_hours_query = month_hours_query.filter(Attendance.user_id.in_(user_filter))
    
    total_working_hours = month_hours_query.scalar() or 0.0
    
    # Last month for comparison
    last_month_start = datetime.combine((today.replace(day=1) - timedelta(days=1)).replace(day=1), time.min)
    last_month_end = datetime.combine(today.replace(day=1) - timedelta(days=1), time.max)
    
    last_month_hours_query = db.query(func.sum(Attendance.total_working_hours)).filter(
        Attendance.working_date >= last_month_start,
        Attendance.working_date <= last_month_end,
        Attendance.total_working_hours > 0
    )
    if user_filter:
        last_month_hours_query = last_month_hours_query.filter(Attendance.user_id.in_(user_filter))
    
    last_month_hours = last_month_hours_query.scalar() or 0.0
    
    hours_change = 0
    if last_month_hours > 0:
        hours_change = ((total_working_hours - last_month_hours) / last_month_hours) * 100
    elif total_working_hours > 0:
        hours_change = 100
    
    return {
        "total_users": total_users,
        "total_employers": total_employers,
        "total_managers": total_managers,
        "today_attendance": {
            "on_time": today_on_time,
            "late": today_late,
            "absent": today_absent
        },
        "total_working_hours_this_month": round(total_working_hours, 2),
        "on_time_change_percent": round(on_time_change, 1),
        "working_hours_change_percent": round(hours_change, 1)
    }


@router.get("/logistics-summary", response_model=LogisticsSummaryResponse)
def get_logistics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy summary metrics cho logistics (sản phẩm, xuất nhập kho)
    Tất cả roles đều xem được
    """
    # Total products
    total_products = db.query(Product).count()
    
    # Low stock and out of stock
    low_stock_products = db.query(Product).filter(
        Product.current_stock < Product.min_stock,
        Product.current_stock > 0
    ).count()
    
    out_of_stock_products = db.query(Product).filter(
        Product.current_stock <= 0
    ).count()
    
    # This month transactions
    today = datetime.utcnow().date()
    month_start = datetime.combine(today.replace(day=1), time.min)
    month_end = datetime.combine(today, time.max)
    
    month_imports = db.query(Transaction).filter(
        Transaction.transaction_type == TransactionType.IMPORT,
        Transaction.created_at >= month_start,
        Transaction.created_at <= month_end
    ).all()
    
    month_exports = db.query(Transaction).filter(
        Transaction.transaction_type == TransactionType.EXPORT,
        Transaction.created_at >= month_start,
        Transaction.created_at <= month_end
    ).all()
    
    total_import_this_month = sum(t.quantity for t in month_imports)
    total_export_this_month = sum(t.quantity for t in month_exports)
    total_import_amount_this_month = sum(t.total_amount for t in month_imports)
    total_export_amount_this_month = sum(t.total_amount for t in month_exports)
    
    # Last month for comparison
    last_month_start = datetime.combine((today.replace(day=1) - timedelta(days=1)).replace(day=1), time.min)
    last_month_end = datetime.combine(today.replace(day=1) - timedelta(days=1), time.max)
    
    last_month_imports = db.query(Transaction).filter(
        Transaction.transaction_type == TransactionType.IMPORT,
        Transaction.created_at >= last_month_start,
        Transaction.created_at <= last_month_end
    ).all()
    
    last_month_exports = db.query(Transaction).filter(
        Transaction.transaction_type == TransactionType.EXPORT,
        Transaction.created_at >= last_month_start,
        Transaction.created_at <= last_month_end
    ).all()
    
    last_month_import = sum(t.quantity for t in last_month_imports)
    last_month_export = sum(t.quantity for t in last_month_exports)
    
    import_change = 0
    if last_month_import > 0:
        import_change = ((total_import_this_month - last_month_import) / last_month_import) * 100
    elif total_import_this_month > 0:
        import_change = 100
    
    export_change = 0
    if last_month_export > 0:
        export_change = ((total_export_this_month - last_month_export) / last_month_export) * 100
    elif total_export_this_month > 0:
        export_change = 100
    
    return {
        "total_products": total_products,
        "low_stock_count": low_stock_products,
        "out_of_stock_count": out_of_stock_products,
        "total_import_this_month": round(total_import_this_month, 2),
        "total_export_this_month": round(total_export_this_month, 2),
        "total_import_amount_this_month": round(total_import_amount_this_month, 2),
        "total_export_amount_this_month": round(total_export_amount_this_month, 2),
        "import_change_percent": round(import_change, 1),
        "export_change_percent": round(export_change, 1)
    }


@router.get("/transaction-trend", response_model=List[TransactionTrendResponse])
def get_transaction_trend(
    days: int = Query(30, ge=7, le=90, description="Number of days to show"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy transaction trend data cho charts
    Tất cả roles đều xem được
    """
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days-1)
    
    # Get current period data
    current_query = db.query(
        cast(Transaction.created_at, Date).label('date'),
        func.sum(Transaction.quantity).filter(Transaction.transaction_type == TransactionType.IMPORT).label('import_qty'),
        func.sum(Transaction.quantity).filter(Transaction.transaction_type == TransactionType.EXPORT).label('export_qty'),
        func.sum(Transaction.total_amount).filter(Transaction.transaction_type == TransactionType.IMPORT).label('import_amt'),
        func.sum(Transaction.total_amount).filter(Transaction.transaction_type == TransactionType.EXPORT).label('export_amt')
    ).filter(
        cast(Transaction.created_at, Date) >= start_date,
        cast(Transaction.created_at, Date) <= end_date
    )
    
    current_data = current_query.group_by(cast(Transaction.created_at, Date)).all()
    
    # Get previous period data
    prev_start = start_date - timedelta(days=30)
    prev_end = end_date - timedelta(days=30)
    
    prev_query = db.query(
        cast(Transaction.created_at, Date).label('date'),
        func.sum(Transaction.quantity).filter(Transaction.transaction_type == TransactionType.IMPORT).label('import_qty'),
        func.sum(Transaction.quantity).filter(Transaction.transaction_type == TransactionType.EXPORT).label('export_qty'),
        func.sum(Transaction.total_amount).filter(Transaction.transaction_type == TransactionType.IMPORT).label('import_amt'),
        func.sum(Transaction.total_amount).filter(Transaction.transaction_type == TransactionType.EXPORT).label('export_amt')
    ).filter(
        cast(Transaction.created_at, Date) >= prev_start,
        cast(Transaction.created_at, Date) <= prev_end
    )
    
    prev_data = prev_query.group_by(cast(Transaction.created_at, Date)).all()
    
    # Create date map
    prev_map = {str(row.date): row for row in prev_data}
    
    # Build response
    result = []
    for row in current_data:
        date_str = str(row.date)
        prev_row = prev_map.get(date_str)
        result.append({
            "date": date_str,
            "import_quantity": round(row.import_qty or 0.0, 2),
            "export_quantity": round(row.export_qty or 0.0, 2),
            "import_amount": round(row.import_amt or 0.0, 2),
            "export_amount": round(row.export_amt or 0.0, 2),
            "import_quantity_prev": round(prev_row.import_qty if prev_row else 0.0, 2),
            "export_quantity_prev": round(prev_row.export_qty if prev_row else 0.0, 2),
            "import_amount_prev": round(prev_row.import_amt if prev_row else 0.0, 2),
            "export_amount_prev": round(prev_row.export_amt if prev_row else 0.0, 2)
        })
    
    return result


@router.get("/attendance-trend", response_model=List[AttendanceTrendResponse])
def get_attendance_trend(
    days: int = Query(30, ge=7, le=90, description="Number of days to show"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy attendance trend data cho line chart
    Chỉ SYSTEM và MANAGEMENT xem được
    """
    if current_user.role == UserRole.EMPLOYEE:
        return []  # Return empty for employees
    
    user_filter = get_user_filter_by_role(db, current_user)
    
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days-1)
    
    # Get current period data
    current_query = db.query(
        cast(Attendance.working_date, Date).label('date'),
        func.count(Attendance.id).filter(Attendance.attendance_status == AttendanceStatus.ON_TIME).label('on_time'),
        func.count(Attendance.id).filter(Attendance.attendance_status == AttendanceStatus.LATE).label('late'),
        func.count(Attendance.id).filter(Attendance.attendance_status == AttendanceStatus.ABSENT).label('absent')
    ).filter(
        cast(Attendance.working_date, Date) >= start_date,
        cast(Attendance.working_date, Date) <= end_date
    )
    
    if user_filter:
        current_query = current_query.filter(Attendance.user_id.in_(user_filter))
    
    current_data = current_query.group_by(cast(Attendance.working_date, Date)).all()
    
    # Get previous period data (same period last month)
    prev_start = start_date - timedelta(days=30)
    prev_end = end_date - timedelta(days=30)
    
    prev_query = db.query(
        cast(Attendance.working_date, Date).label('date'),
        func.count(Attendance.id).filter(Attendance.attendance_status == AttendanceStatus.ON_TIME).label('on_time'),
        func.count(Attendance.id).filter(Attendance.attendance_status == AttendanceStatus.LATE).label('late'),
        func.count(Attendance.id).filter(Attendance.attendance_status == AttendanceStatus.ABSENT).label('absent')
    ).filter(
        cast(Attendance.working_date, Date) >= prev_start,
        cast(Attendance.working_date, Date) <= prev_end
    )
    
    if user_filter:
        prev_query = prev_query.filter(Attendance.user_id.in_(user_filter))
    
    prev_data = prev_query.group_by(cast(Attendance.working_date, Date)).all()
    
    # Create date map for easy lookup
    prev_map = {str(row.date): row for row in prev_data}
    
    # Build response
    result = []
    for row in current_data:
        date_str = str(row.date)
        prev_row = prev_map.get(date_str)
        result.append({
            "date": date_str,
            "on_time": row.on_time or 0,
            "late": row.late or 0,
            "absent": row.absent or 0,
            "on_time_prev": prev_row.on_time if prev_row else 0,
            "late_prev": prev_row.late if prev_row else 0,
            "absent_prev": prev_row.absent if prev_row else 0
        })
    
    return result


@router.get("/working-hours", response_model=List[WorkingHoursResponse])
def get_working_hours(
    days: int = Query(30, ge=7, le=90, description="Number of days to show"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy working hours data cho bar chart
    Chỉ SYSTEM và MANAGEMENT xem được
    """
    if current_user.role == UserRole.EMPLOYEE:
        return []  # Return empty for employees
    
    user_filter = get_user_filter_by_role(db, current_user)
    
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days-1)
    
    # Get current period data
    current_query = db.query(
        cast(Attendance.working_date, Date).label('date'),
        func.sum(Attendance.total_working_hours).label('total_hours')
    ).filter(
        cast(Attendance.working_date, Date) >= start_date,
        cast(Attendance.working_date, Date) <= end_date,
        Attendance.total_working_hours > 0
    )
    
    if user_filter:
        current_query = current_query.filter(Attendance.user_id.in_(user_filter))
    
    current_data = current_query.group_by(cast(Attendance.working_date, Date)).all()
    
    # Get previous period data
    prev_start = start_date - timedelta(days=30)
    prev_end = end_date - timedelta(days=30)
    
    prev_query = db.query(
        cast(Attendance.working_date, Date).label('date'),
        func.sum(Attendance.total_working_hours).label('total_hours')
    ).filter(
        cast(Attendance.working_date, Date) >= prev_start,
        cast(Attendance.working_date, Date) <= prev_end,
        Attendance.total_working_hours > 0
    )
    
    if user_filter:
        prev_query = prev_query.filter(Attendance.user_id.in_(user_filter))
    
    prev_data = prev_query.group_by(cast(Attendance.working_date, Date)).all()
    
    # Create date map
    prev_map = {str(row.date): row for row in prev_data}
    
    # Build response
    result = []
    for row in current_data:
        date_str = str(row.date)
        prev_row = prev_map.get(date_str)
        result.append({
            "date": date_str,
            "total_hours": round(row.total_hours or 0.0, 2),
            "total_hours_prev": round(prev_row.total_hours if prev_row else 0.0, 2)
        })
    
    return result


@router.get("/attendance-table", response_model=List[AttendanceTableResponse])
def get_attendance_table(
    start_date: Optional[date] = Query(None, description="Start date filter"),
    end_date: Optional[date] = Query(None, description="End date filter"),
    status_filter: Optional[AttendanceStatus] = Query(None, description="Status filter"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    sort_by: str = Query("total_hours", description="Sort by: date, total_hours"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Lấy attendance table data với filters và pagination
    Chỉ SYSTEM và MANAGEMENT xem được
    """
    if current_user.role == UserRole.EMPLOYEE:
        return []  # Return empty for employees
    
    user_filter = get_user_filter_by_role(db, current_user)
    
    query = db.query(Attendance).join(User)
    
    if user_filter:
        query = query.filter(Attendance.user_id.in_(user_filter))
    
    # Date filters
    if start_date:
        query = query.filter(cast(Attendance.working_date, Date) >= start_date)
    if end_date:
        query = query.filter(cast(Attendance.working_date, Date) <= end_date)
    
    # Status filter
    if status_filter:
        query = query.filter(Attendance.attendance_status == status_filter)
    
    # Sort
    if sort_by == "total_hours":
        query = query.order_by(Attendance.total_working_hours.desc())
    else:
        query = query.order_by(Attendance.working_date.desc())
    
    attendances = query.offset(skip).limit(limit).all()
    
    result = []
    for att in attendances:
        user = db.query(User).filter(User.id == att.user_id).first()
        result.append({
            "id": att.id,
            "user_name": user.full_name if user and user.full_name else user.username if user else "Unknown",
            "role": user.role.value if user and hasattr(user.role, 'value') else str(user.role) if user else "",
            "working_date": att.working_date.date() if isinstance(att.working_date, datetime) else att.working_date,
            "check_in_time": att.check_in_time.isoformat() if att.check_in_time else None,
            "check_out_time": att.check_out_time.isoformat() if att.check_out_time else None,
            "status": att.attendance_status.value if hasattr(att.attendance_status, 'value') else str(att.attendance_status),
            "total_hours": round(att.total_working_hours, 2)
        })
    
    return result


@router.get("/salary-overview", response_model=List[dict])
def get_salary_overview(
    months: int = Query(6, ge=1, le=12, description="Number of months to show"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """
    Lấy salary overview (SYSTEM only)
    Note: This is a placeholder since salary module doesn't exist yet
    """
    # Placeholder - return empty data for now
    # When salary module is implemented, calculate monthly salary totals here
    return []
