@echo off
chcp 65001 >nul
echo ========================================
echo   Starting Backend (Simple Mode)
echo ========================================
echo.

cd /d "%~dp0"

REM Activate venv
if exist ".venv\Scripts\activate.bat" (
    call .venv\Scripts\activate.bat
) else (
    echo ERROR: Virtual environment not found!
    echo Please run quick_start.bat first
    pause
    exit /b 1
)

REM Start server without reload (more stable on Windows)
echo Starting server...
echo.
echo ========================================
echo   Backend Server
echo   URL: http://localhost:8000
echo   Docs: http://localhost:8000/docs
echo ========================================
echo.
echo Press Ctrl+C to stop
echo.

python -m uvicorn main:app --host 127.0.0.1 --port 8000 --log-level info

pause
