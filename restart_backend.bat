@echo off
chcp 65001 >nul
echo ========================================
echo   Restarting Backend Server
echo ========================================
echo.

cd /d "%~dp0"

REM Kill processes on port 8000
echo [1/3] Stopping existing processes on port 8000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do (
    echo Stopping process %%a
    taskkill /F /PID %%a >nul 2>&1
)

timeout /t 3 /nobreak >nul

REM Double check
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do (
    echo Force stopping process %%a
    taskkill /F /PID %%a >nul 2>&1
)

timeout /t 2 /nobreak >nul

REM Activate venv
echo [2/3] Activating virtual environment...
if exist ".venv\Scripts\activate.bat" (
    call .venv\Scripts\activate.bat
) else (
    echo ERROR: Virtual environment not found!
    echo Please run quick_start.bat first
    pause
    exit /b 1
)

REM Start server
echo [3/3] Starting backend server...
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
