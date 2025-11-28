@echo off
REM =====================================================
REM Rural Health Care System - First Time Setup
REM =====================================================
REM Run this script once to install all dependencies
REM =====================================================

title Rural Health Care - Setup

echo.
echo  ====================================================
echo   Rural Health Care System - First Time Setup
echo  ====================================================
echo.

REM Check if Python is installed
where python >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

REM Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js 18+ from https://nodejs.org
    pause
    exit /b 1
)

REM Get the directory where this script is located
set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

echo [STEP 1/4] Installing frontend dependencies...
call npm install
echo.

echo [STEP 2/4] Creating Python virtual environment...
cd backend
python -m venv venv
echo.

echo [STEP 3/4] Activating virtual environment and installing dependencies...
call venv\Scripts\activate.bat
pip install -r requirements.txt
echo.

echo [STEP 4/4] Setup complete!
cd ..
echo.

echo  ====================================================
echo   Setup Complete! You can now run:
echo  ====================================================
echo.
echo   For Web Application:
echo     Double-click: start-web.bat
echo     Or run: npm run web
echo.
echo   For Desktop Application:
echo     Double-click: start-desktop.bat
echo     Or run: npm run desktop
echo.
echo  ====================================================
echo.
pause
