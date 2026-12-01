@echo off
title OIM SOCIAL HUB
cd /d "%~dp0"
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
start "" http://localhost:5757
node server.js
pause
