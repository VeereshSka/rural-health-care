@echo off
REM =====================================================
REM Rural Health Care System - Desktop App Launcher
REM =====================================================
REM This script starts the backend server and launches
REM the Electron desktop application in a single command.
REM =====================================================

title Rural Health Care - Desktop Application

echo.
echo  ====================================================
echo   Rural Health Care System - Desktop Application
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

echo [INFO] Starting Rural Health Care Desktop Application...
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo [SETUP] Installing frontend dependencies...
    call npm install
    echo.
)

REM Check if backend venv exists
if not exist "backend\venv\" (
    echo [SETUP] Creating Python virtual environment...
    cd backend
    python -m venv venv
    call venv\Scripts\activate.bat
    echo [SETUP] Installing backend dependencies...
    pip install -r requirements.txt
    cd ..
    echo.
)

echo [INFO] Starting Backend Server...
echo.

REM Start backend in a new minimized terminal
start "Rural Health Care - Backend" /min cmd /k "cd /d %SCRIPT_DIR%backend && venv\Scripts\activate.bat && python run.py"

REM Wait for backend to start
echo [INFO] Waiting for backend server to start...
timeout /t 4 /nobreak >nul

echo [INFO] Launching Desktop Application...
echo.

REM Start Electron with Vite dev server
call npm run dev:electron

echo.
echo [INFO] Application closed.
pause
