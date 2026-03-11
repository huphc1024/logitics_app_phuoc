@echo off
chcp 65001 >nul
echo ========================================
echo   Killing processes on port 8000
echo ========================================
echo.

echo Finding processes using port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do (
    echo Stopping process %%a
    taskkill /F /PID %%a >nul 2>&1
    if errorlevel 1 (
        echo Failed to stop process %%a
    ) else (
        echo Successfully stopped process %%a
    )
)

timeout /t 2 /nobreak >nul

echo.
echo Checking if port 8000 is free...
netstat -aon | findstr :8000 | findstr LISTENING >nul
if errorlevel 1 (
    echo [OK] Port 8000 is now free
) else (
    echo [WARNING] Port 8000 may still be in use
)

echo.
pause
