"""
Script tạo users mặc định
"""
from database import SessionLocal
from models import User, UserRole
from auth import get_password_hash

db = SessionLocal()

try:
    # Tạo system admin
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        admin = User(
            username="admin",
            email="admin@logistics.com",
            hashed_password=get_password_hash("admin123"),
            full_name="System Administrator",
            role=UserRole.SYSTEM,
            is_active=True
        )
        db.add(admin)
        print("[OK] Da tao system admin (username: admin, password: admin123)")

    # Tạo management user
    manager = db.query(User).filter(User.username == "manager").first()
    if not manager:
        manager = User(
            username="manager",
            email="manager@logistics.com",
            hashed_password=get_password_hash("manager123"),
            full_name="Quan ly",
            role=UserRole.MANAGEMENT,
            is_active=True
        )
        db.add(manager)
        print("[OK] Da tao management user (username: manager, password: manager123)")

    # Tạo employee user
    employee = db.query(User).filter(User.username == "employee").first()
    if not employee:
        employee = User(
            username="employee",
            email="employee@logistics.com",
            hashed_password=get_password_hash("employee123"),
            full_name="Nhan vien",
            role=UserRole.EMPLOYEE,
            is_active=True
        )
        db.add(employee)
        print("[OK] Da tao employee user (username: employee, password: employee123)")

    db.commit()
    print("\n[OK] Khoi tao users thanh cong!")
    print("\nTai khoan mac dinh:")
    print("  - System Admin: admin / admin123")
    print("  - Management: manager / manager123")
    print("  - Employee: employee / employee123")

except Exception as e:
    db.rollback()
    print(f"[ERROR] Loi khi khoi tao users: {e}")
finally:
    db.close()
