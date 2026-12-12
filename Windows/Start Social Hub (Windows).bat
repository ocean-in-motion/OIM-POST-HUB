@echo off
title OIM SOCIAL HUB
cd /d "%~dp0"
if not exist server.js cd ..
set "HUB=%CD%\"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download the LTS version from https://nodejs.org then run this again.
  pause
  exit /b
)
rem If the Hub is already running (for example from Run at Startup), just open it.
powershell -NoProfile -Command "try { $null = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://localhost:5757/healthz'; exit 0 } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
  echo   OIM SOCIAL HUB is already running - opening it.
  start "" http://localhost:5757
  exit /b
)
rem If Run at Startup is on, start the quiet background copy (no window to keep open).
set "VBS=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\OIM SOCIAL HUB.vbs"
if exist "%VBS%" (
  wscript "%VBS%"
  timeout /t 3 /nobreak >nul
  echo   OIM SOCIAL HUB is running in the background - you can close this window.
  start "" http://localhost:5757
  exit /b
)
start "" http://localhost:5757
node server.js
pause
