"""
Script để khởi tạo system settings cho attendance module
"""
from database import SessionLocal
from models import SystemSettings, Base
from database import engine

# Tạo tables nếu chưa có
Base.metadata.create_all(bind=engine)

def init_system_settings():
    """Khởi tạo system settings mặc định"""
    db = SessionLocal()
    try:
        # Default settings
        default_settings = [
            {
                "key": "workingStartTime",
                "value": "08:00",
                "description": "Giờ bắt đầu làm việc (format: HH:MM)"
            },
            {
                "key": "workingEndTime",
                "value": "17:00",
                "description": "Giờ kết thúc làm việc (format: HH:MM)"
            },
            {
                "key": "lateThresholdMinutes",
                "value": "15",
                "description": "Số phút muộn cho phép (tính từ giờ bắt đầu)"
            },
            {
                "key": "earlyLeaveThresholdMinutes",
                "value": "30",
                "description": "Số phút về sớm cho phép (tính từ giờ kết thúc)"
            },
            {
                "key": "workingDaysPerWeek",
                "value": "5",
                "description": "Số ngày làm việc trong tuần"
            }
        ]
        
        for setting_data in default_settings:
            existing = db.query(SystemSettings).filter(SystemSettings.key == setting_data["key"]).first()
            if not existing:
                new_setting = SystemSettings(**setting_data)
                db.add(new_setting)
                print(f"[OK] Created setting: {setting_data['key']}")
            else:
                print(f"[SKIP] Setting already exists: {setting_data['key']}")
        
        db.commit()
        print("\n[SUCCESS] System settings initialized successfully!")
        
    except Exception as e:
        print(f"[ERROR] Failed to initialize settings: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_system_settings()
