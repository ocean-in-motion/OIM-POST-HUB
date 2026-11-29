@echo off
title OIM Social Hub
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download the LTS version from https://nodejs.org then run this again.
  pause
  exit /b
)
start "" http://localhost:5757
node server.js
pause
