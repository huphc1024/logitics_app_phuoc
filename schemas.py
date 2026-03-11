from pydantic import BaseModel, Field, EmailStr
from typing import Optional
from datetime import datetime, date
from models import TransactionType, UserRole, AttendanceStatus


# Product Schemas
class ProductBase(BaseModel):
    code: str = Field(..., description="Mã hàng hóa")
    name: str = Field(..., description="Tên hàng hóa")
    description: Optional[str] = None
    unit: str = Field(..., description="Đơn vị tính")
    category: Optional[str] = None
    min_stock: float = 0.0
    max_stock: float = 0.0
    unit_price: float = 0.0


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    unit: Optional[str] = None
    category: Optional[str] = None
    min_stock: Optional[float] = None
    max_stock: Optional[float] = None
    unit_price: Optional[float] = None


class ProductResponse(ProductBase):
    id: int
    current_stock: float
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# Transaction Schemas
class TransactionBase(BaseModel):
    product_id: int = Field(..., description="ID sản phẩm")
    transaction_type: TransactionType = Field(..., description="Loại giao dịch: import hoặc export")
    quantity: float = Field(..., gt=0, description="Số lượng")
    unit_price: float = Field(..., ge=0, description="Đơn giá")
    reference_number: Optional[str] = None
    notes: Optional[str] = None
    created_by: Optional[str] = None


class TransactionCreate(TransactionBase):
    pass


class TransactionResponse(TransactionBase):
    id: int
    total_amount: float
    created_at: datetime
    product: Optional[ProductResponse] = None
    
    class Config:
        from_attributes = True


# Warehouse Schemas
class WarehouseBase(BaseModel):
    code: str = Field(..., description="Mã kho")
    name: str = Field(..., description="Tên kho")
    address: Optional[str] = None
    manager: Optional[str] = None
    phone: Optional[str] = None


class WarehouseCreate(WarehouseBase):
    pass


class WarehouseResponse(WarehouseBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# Stock Report Schema
class StockReport(BaseModel):
    product_id: int
    product_code: str
    product_name: str
    current_stock: float
    unit: str
    min_stock: float
    max_stock: float
    status: str  # "OK", "LOW", "OUT", "OVER"
    
    class Config:
        from_attributes = True


# Auth Schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=1, description="Username không được để trống")
    email: EmailStr = Field(..., description="Email phải đúng định dạng")
    full_name: Optional[str] = None
    role: UserRole = UserRole.EMPLOYEE


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, description="Mật khẩu phải có ít nhất 6 ký tự")


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(None, min_length=6)
    base_salary: Optional[float] = Field(None, ge=0, description="Lương cơ bản")


class UserResponse(UserBase):
    id: int
    is_active: bool
    base_salary: float = 0.0
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LoginRequest(BaseModel):
    username: str
    password: str


# Attendance Schemas
class AttendanceBase(BaseModel):
    working_date: date = Field(..., description="Ngày làm việc")
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    total_working_hours: float = 0.0
    attendance_status: AttendanceStatus = AttendanceStatus.ABSENT


class AttendanceCreate(BaseModel):
    """Schema for check-in (only working_date needed, check_in_time is set automatically)"""
    pass


class AttendanceUpdate(BaseModel):
    """Schema for editing attendance (SYSTEM only)"""
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    attendance_status: Optional[AttendanceStatus] = None


class AttendanceResponse(AttendanceBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class AttendanceWithUser(AttendanceResponse):
    """Attendance with user information"""
    user: Optional[dict] = None  # Will be populated with user info


# System Settings Schemas
class SystemSettingsResponse(BaseModel):
    id: int
    key: str
    value: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class SystemSettingsUpdate(BaseModel):
    value: str = Field(..., description="Giá trị setting")
    description: Optional[str] = None


# Working Time Settings Schemas
class WorkingTimeSettingsResponse(BaseModel):
    working_start_time: str = Field(..., description="Giờ bắt đầu làm việc (HH:mm)")
    working_end_time: str = Field(..., description="Giờ kết thúc làm việc (HH:mm)")
    late_threshold_minutes: int = Field(..., description="Số phút muộn cho phép")
    early_leave_threshold_minutes: int = Field(..., description="Số phút về sớm cho phép")
    working_days_per_week: int = Field(..., description="Số ngày làm việc trong tuần (1-7)")


class WorkingTimeSettingsUpdate(BaseModel):
    working_start_time: Optional[str] = Field(None, description="Giờ bắt đầu làm việc (HH:mm)")
    working_end_time: Optional[str] = Field(None, description="Giờ kết thúc làm việc (HH:mm)")
    late_threshold_minutes: Optional[int] = Field(None, ge=0, description="Số phút muộn cho phép")
    early_leave_threshold_minutes: Optional[int] = Field(None, ge=0, description="Số phút về sớm cho phép")
    working_days_per_week: Optional[int] = Field(None, ge=1, le=7, description="Số ngày làm việc trong tuần (1-7)")


# Dashboard Schemas
class TodayAttendance(BaseModel):
    on_time: int
    late: int
    absent: int


class DashboardSummaryResponse(BaseModel):
    total_users: int
    total_employers: int
    total_managers: int
    today_attendance: TodayAttendance
    total_working_hours_this_month: float
    on_time_change_percent: float
    working_hours_change_percent: float


class AttendanceTrendResponse(BaseModel):
    date: str
    on_time: int
    late: int
    absent: int
    on_time_prev: int = 0
    late_prev: int = 0
    absent_prev: int = 0


class WorkingHoursResponse(BaseModel):
    date: str
    total_hours: float
    total_hours_prev: float = 0.0


class AttendanceTableResponse(BaseModel):
    id: int
    user_name: str
    role: str
    working_date: date
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    status: str
    total_hours: float


# Logistics Dashboard Schemas
class LogisticsSummaryResponse(BaseModel):
    total_products: int
    low_stock_count: int
    out_of_stock_count: int
    total_import_this_month: float
    total_export_this_month: float
    total_import_amount_this_month: float
    total_export_amount_this_month: float
    import_change_percent: float
    export_change_percent: float


class TransactionTrendResponse(BaseModel):
    date: str
    import_quantity: float
    export_quantity: float
    import_amount: float
    export_amount: float
    import_quantity_prev: float = 0.0
    export_quantity_prev: float = 0.0
    import_amount_prev: float = 0.0
    export_amount_prev: float = 0.0


# Salary Schemas
class SalaryBase(BaseModel):
    base_salary: float = Field(..., ge=0, description="Lương cơ bản")
    bonus: float = Field(0.0, ge=0, description="Thưởng")
    deduction: float = Field(0.0, ge=0, description="Khấu trừ")
    final_salary: float = Field(..., ge=0, description="Lương cuối cùng")
    salary_month: str = Field(..., pattern=r"^\d{4}-\d{2}$", description="Tháng lương (YYYY-MM)")
    note: Optional[str] = None


class SalaryCreate(BaseModel):
    user_id: int = Field(..., description="ID người dùng")
    base_salary: float = Field(..., ge=0, description="Lương cơ bản")
    bonus: float = Field(0.0, ge=0, description="Thưởng")
    deduction: float = Field(0.0, ge=0, description="Khấu trừ")
    final_salary: Optional[float] = Field(None, ge=0, description="Lương cuối cùng (tự động tính nếu không có)")
    salary_month: str = Field(..., pattern=r"^\d{4}-\d{2}$", description="Tháng lương (YYYY-MM)")
    note: Optional[str] = None


class SalaryUpdate(BaseModel):
    base_salary: Optional[float] = Field(None, ge=0, description="Lương cơ bản")
    bonus: Optional[float] = Field(None, ge=0, description="Thưởng")
    deduction: Optional[float] = Field(None, ge=0, description="Khấu trừ")
    final_salary: Optional[float] = Field(None, ge=0, description="Lương cuối cùng")
    note: Optional[str] = None


class SalaryResponse(BaseModel):
    id: int
    user_id: int
    base_salary: float
    bonus: float
    deduction: float
    final_salary: float
    salary_month: str
    note: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SalaryWithUser(SalaryResponse):
    user_name: str
    user_role: str


class SalaryCalculateRequest(BaseModel):
    user_id: int = Field(..., description="ID người dùng")
    salary_month: str = Field(..., pattern=r"^\d{4}-\d{2}$", description="Tháng lương (YYYY-MM)")
    base_salary: float = Field(..., ge=0, description="Lương cơ bản")
    bonus: float = Field(0.0, ge=0, description="Thưởng")
    deduction: float = Field(0.0, ge=0, description="Khấu trừ")
