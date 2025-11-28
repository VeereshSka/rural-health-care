@echo off
REM =====================================================
REM Rural Health Care System - Web Application Launcher
REM =====================================================
REM This script starts both backend and frontend servers
REM for the web application in a single command.
REM =====================================================

title Rural Health Care - Web Application

echo.
echo  ====================================================
echo   Rural Health Care System - Web Application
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

echo [INFO] Starting Rural Health Care Web Application...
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

echo [INFO] Starting servers...
echo.
echo   Backend  : http://localhost:5000
echo   Frontend : http://localhost:3000
echo.
echo   Press Ctrl+C in each window to stop the servers.
echo.

REM Start backend in a new terminal
start "Rural Health Care - Backend" cmd /k "cd /d %SCRIPT_DIR%backend && venv\Scripts\activate.bat && python run.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend in a new terminal
start "Rural Health Care - Frontend" cmd /k "cd /d %SCRIPT_DIR% && npm run dev"

echo [SUCCESS] Both servers are starting...
echo.
echo   Backend window  : Flask API Server
echo   Frontend window : Vite Dev Server
echo.
echo   Open your browser to: http://localhost:3000
echo.
pause
