from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum as SQLEnum, Boolean, Time
from sqlalchemy.orm import relationship
from datetime import datetime, time
import enum
from database import Base


class TransactionType(enum.Enum):
    IMPORT = "import"  # Nhập kho
    EXPORT = "export"  # Xuất kho


class UserRole(enum.Enum):
    SYSTEM = "system"  # Quản trị hệ thống
    EMPLOYEE = "employee"  # Nhân viên
    MANAGEMENT = "management"  # Quản lý


class Product(Base):
    """Model cho sản phẩm/hàng hóa"""
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)  # Mã hàng
    name = Column(String(200), nullable=False)  # Tên hàng
    description = Column(Text, nullable=True)  # Mô tả
    unit = Column(String(20), nullable=False)  # Đơn vị tính (kg, thùng, cái...)
    category = Column(String(100), nullable=True)  # Loại hàng
    current_stock = Column(Float, default=0.0)  # Tồn kho hiện tại
    min_stock = Column(Float, default=0.0)  # Tồn kho tối thiểu
    max_stock = Column(Float, default=0.0)  # Tồn kho tối đa
    unit_price = Column(Float, default=0.0)  # Đơn giá
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    transactions = relationship("Transaction", back_populates="product")


class Transaction(Base):
    """Model cho giao dịch xuất nhập kho"""
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    transaction_type = Column(SQLEnum(TransactionType), nullable=False)  # Loại giao dịch
    quantity = Column(Float, nullable=False)  # Số lượng
    unit_price = Column(Float, nullable=False)  # Đơn giá tại thời điểm giao dịch
    total_amount = Column(Float, nullable=False)  # Tổng tiền
    reference_number = Column(String(100), nullable=True)  # Số chứng từ
    notes = Column(Text, nullable=True)  # Ghi chú
    created_by = Column(String(100), nullable=True)  # Người tạo
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    product = relationship("Product", back_populates="transactions")


class Warehouse(Base):
    """Model cho kho hàng"""
    __tablename__ = "warehouses"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)  # Mã kho
    name = Column(String(200), nullable=False)  # Tên kho
    address = Column(String(500), nullable=True)  # Địa chỉ
    manager = Column(String(100), nullable=True)  # Người quản lý
    phone = Column(String(20), nullable=True)  # Số điện thoại
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class StockMovement(Base):
    """Model cho chi tiết tồn kho theo kho"""
    __tablename__ = "stock_movements"
    
    id = Column(Integer, primary_key=True, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Float, default=0.0)  # Số lượng tồn
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    warehouse = relationship("Warehouse")
    product = relationship("Product")


class User(Base):
    """Model cho người dùng"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)  # Tên đăng nhập
    email = Column(String(100), unique=True, index=True, nullable=False)  # Email
    hashed_password = Column(String(255), nullable=False)  # Mật khẩu đã hash
    full_name = Column(String(100), nullable=True)  # Họ tên
    role = Column(SQLEnum(UserRole), nullable=False, default=UserRole.EMPLOYEE)  # Vai trò
    is_active = Column(Boolean, default=True)  # Trạng thái hoạt động
    is_deleted = Column(Boolean, default=False, nullable=False)  # Soft delete flag
    base_salary = Column(Float, default=0.0)  # Lương cơ bản
    created_by = Column(String(100), nullable=True)  # Người tạo (username của người tạo)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    attendances = relationship("Attendance", back_populates="user")
    salaries = relationship("Salary", back_populates="user")


class AttendanceStatus(enum.Enum):
    """Trạng thái chấm công"""
    ON_TIME = "ON_TIME"  # Đúng giờ
    LATE = "LATE"  # Muộn
    EARLY_LEAVE = "EARLY_LEAVE"  # Về sớm
    ABSENT = "ABSENT"  # Vắng mặt


class SystemSettings(Base):
    """Model cho cài đặt hệ thống"""
    __tablename__ = "system_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, index=True, nullable=False)  # Key của setting
    value = Column(Text, nullable=False)  # Giá trị (JSON string hoặc plain text)
    description = Column(String(500), nullable=True)  # Mô tả
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Attendance(Base):
    """Model cho chấm công"""
    __tablename__ = "attendances"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)  # ID người dùng
    working_date = Column(DateTime, nullable=False, index=True)  # Ngày làm việc (chỉ lấy date)
    check_in_time = Column(DateTime, nullable=True)  # Giờ check-in
    check_out_time = Column(DateTime, nullable=True)  # Giờ check-out
    total_working_hours = Column(Float, default=0.0)  # Tổng giờ làm việc
    attendance_status = Column(SQLEnum(AttendanceStatus), nullable=False, default=AttendanceStatus.ABSENT)  # Trạng thái
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="attendances")


class Salary(Base):
    """Model cho lương"""
    __tablename__ = "salaries"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)  # ID người dùng
    base_salary = Column(Float, nullable=False, default=0.0)  # Lương cơ bản
    bonus = Column(Float, default=0.0)  # Thưởng
    deduction = Column(Float, default=0.0)  # Khấu trừ
    final_salary = Column(Float, nullable=False, default=0.0)  # Lương cuối cùng
    salary_month = Column(String(7), nullable=False, index=True)  # Tháng lương (YYYY-MM)
    note = Column(Text, nullable=True)  # Ghi chú
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="salaries")