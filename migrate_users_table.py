"""
Script để thêm các columns mới vào bảng users
"""
from database import engine
from sqlalchemy import text

def migrate_users_table():
    """Thêm created_by và is_deleted columns vào users table"""
    conn = engine.connect()
    trans = conn.begin()
    
    try:
        # Thêm created_by column (nếu chưa có)
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN created_by VARCHAR(100)"))
            print("[OK] Added created_by column")
        except Exception as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print("[INFO] created_by column already exists")
            else:
                print(f"[WARN] created_by: {e}")
        
        # Thêm is_deleted column (nếu chưa có)
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN is_deleted BOOLEAN DEFAULT 0 NOT NULL"))
            print("[OK] Added is_deleted column")
        except Exception as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print("[INFO] is_deleted column already exists")
            else:
                print(f"[WARN] is_deleted: {e}")
        
        trans.commit()
        print("\n[SUCCESS] Migration completed successfully!")
        
    except Exception as e:
        trans.rollback()
        print(f"[ERROR] Migration failed: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    migrate_users_table()
