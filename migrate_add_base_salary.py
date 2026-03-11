"""
Migration script: Add base_salary column to users table
"""
import sqlite3
import os
from pathlib import Path

# Get database path
db_path = Path(__file__).parent / "logistics.db"

if not db_path.exists():
    print(f"[ERROR] Database file not found: {db_path}")
    exit(1)

print(f"[INFO] Connecting to database: {db_path}")

try:
    conn = sqlite3.connect(str(db_path))
    cursor = conn.cursor()
    
    # Check if column already exists
    cursor.execute("PRAGMA table_info(users)")
    columns = [col[1] for col in cursor.fetchall()]
    
    if 'base_salary' in columns:
        print("[SKIP] Column 'base_salary' already exists in users table")
    else:
        print("[INFO] Adding 'base_salary' column to users table...")
        cursor.execute("ALTER TABLE users ADD COLUMN base_salary REAL DEFAULT 0.0")
        conn.commit()
        print("[SUCCESS] Column 'base_salary' added successfully!")
    
    conn.close()
    print("[DONE] Migration completed!")
    
except Exception as e:
    print(f"[ERROR] Migration failed: {e}")
    if conn:
        conn.rollback()
        conn.close()
    exit(1)
