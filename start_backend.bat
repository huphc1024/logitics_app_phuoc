@echo off
chcp 65001 >nul
echo ========================================
echo   Logistics Backend Server
echo ========================================
echo.

cd /d "%~dp0"

REM Check if venv exists
if not exist ".venv" (
    echo [1/3] Creating virtual environment...
    py -m venv .venv
    if errorlevel 1 (
        echo ERROR: Failed to create virtual environment
        pause
        exit /b 1
    )
    echo OK: Virtual environment created
    echo.
)

REM Activate venv
echo [2/3] Activating virtual environment...
call .venv\Scripts\activate.bat
if errorlevel 1 (
    echo ERROR: Failed to activate virtual environment
    pause
    exit /b 1
)
echo OK: Virtual environment activated
echo.

REM Install/upgrade dependencies
echo [3/3] Checking dependencies...
python -m pip install --upgrade pip --quiet
python -m pip install -r requirements.txt --quiet
if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
echo OK: Dependencies installed
echo.

REM Initialize database and users
echo [4/4] Initializing database...
python init_db.py 2>nul
python init_users.py 2>nul
echo OK: Database initialized
echo.

REM Start server
echo ========================================
echo   Starting Backend Server...
echo   URL: http://localhost:8000
echo   Docs: http://localhost:8000/docs
echo ========================================
echo.
echo Press Ctrl+C to stop the server
echo.

python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000

pause
