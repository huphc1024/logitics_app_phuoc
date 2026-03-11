@echo off
chcp 65001 >nul
echo ========================================
echo   Quick Start - Logistics Backend
echo ========================================
echo.

cd /d "%~dp0"

REM Step 1: Check/Create venv
if not exist ".venv" (
    echo [Step 1/4] Creating virtual environment...
    py -m venv .venv
    call .venv\Scripts\activate.bat
) else (
    echo [Step 1/4] Using existing virtual environment...
    call .venv\Scripts\activate.bat
)

REM Step 2: Install dependencies (skip if already installed)
echo [Step 2/4] Checking dependencies...
python -c "import fastapi" 2>nul
if errorlevel 1 (
    echo Installing dependencies (this may take 2-3 minutes)...
    call install_deps.bat
) else (
    echo Dependencies already installed.
)

REM Step 3: Initialize database
echo [Step 3/4] Initializing database...
python init_db.py 2>nul
python init_users.py 2>nul

REM Step 4: Start server
echo [Step 4/4] Starting server...
echo.
echo ========================================
echo   Backend Server Starting...
echo   URL: http://localhost:8000
echo   Docs: http://localhost:8000/docs
echo ========================================
echo.
echo Press Ctrl+C to stop
echo.

python -m uvicorn main:app --host 127.0.0.1 --port 8000 --log-level info

pause
