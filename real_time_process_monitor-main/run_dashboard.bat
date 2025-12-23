@echo off
REM Run helper for Real-Time Process Monitor (Windows CMD)
REM This script will create a venv if missing, install deps, start the app in a new window,
REM and open the dashboard URL in the default browser.

SETLOCAL ENABLEDELAYEDEXPANSION
REM project root (this batch file's directory) - ensures trailing slash
SET "ROOT=%~dp0"
cd /d "%ROOT%"

REM Create virtual environment if it doesn't exist
IF NOT EXIST "%ROOT%venv\Scripts\python.exe" (
  echo Creating virtual environment...
  python -m venv "%ROOT%venv"
)

echo Installing requirements (this may take a moment)...
"%ROOT%venv\Scripts\pip.exe" install -r "%ROOT%requirements.txt"

REM Start Flask server in a new window using the venv python executable
echo Starting Flask server in a new window...
start "RTPM Server" "%ROOT%venv\Scripts\python.exe" "%ROOT%app.py"

REM Give the server a moment to start, then open the default browser
timeout /t 2 /nobreak >nul
echo Opening dashboard in default browser...
start "" "http://127.0.0.1:5000"

ENDLOCAL

echo Server started. Close the server window to stop the app.
pause