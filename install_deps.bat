@echo off
chcp 65001 >nul
echo ========================================
echo   Installing Dependencies
echo ========================================
echo.

cd /d "%~dp0"

REM Activate venv
if exist ".venv\Scripts\activate.bat" (
    call .venv\Scripts\activate.bat
) else (
    echo Creating virtual environment...
    py -m venv .venv
    call .venv\Scripts\activate.bat
)

echo Upgrading pip...
python -m pip install --upgrade pip --no-warn-script-location

echo.
echo Installing dependencies (this may take a few minutes)...
echo Installing packages one by one to avoid build issues...
echo.

REM Install từng package để tránh lỗi build
echo [1/11] Installing fastapi...
python -m pip install fastapi --no-warn-script-location --quiet

echo [2/11] Installing uvicorn...
python -m pip install "uvicorn[standard]" --no-warn-script-location --quiet

echo [3/11] Installing sqlalchemy...
python -m pip install sqlalchemy --no-warn-script-location --quiet

echo [4/11] Installing pydantic...
python -m pip install pydantic --no-warn-script-location --quiet

echo [5/11] Installing pydantic-settings...
python -m pip install pydantic-settings --no-warn-script-location --quiet

echo [6/11] Installing python-dotenv...
python -m pip install python-dotenv --no-warn-script-location --quiet

echo [7/11] Installing alembic...
python -m pip install alembic --no-warn-script-location --quiet

echo [8/11] Installing python-multipart...
python -m pip install python-multipart --no-warn-script-location --quiet

echo [9/11] Installing python-jose...
python -m pip install python-jose --no-warn-script-location --quiet

echo [10/11] Installing passlib...
python -m pip install passlib --no-warn-script-location --quiet

echo [11/12] Installing bcrypt...
python -m pip install bcrypt --no-warn-script-location --quiet

echo [12/12] Installing email-validator...
python -m pip install email-validator --no-warn-script-location --quiet

echo.
echo ========================================
echo   Dependencies installed successfully!
echo ========================================
echo.
pause
