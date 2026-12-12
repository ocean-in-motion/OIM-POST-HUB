@echo off
title Stop OIM SOCIAL HUB
cd /d "%~dp0"
if not exist server.js cd ..
set "HUB=%CD%\"
echo.
echo   Stopping OIM SOCIAL HUB...
rem The Hub saves its process number here when it starts.
if exist "data\hub.pid" (
  powershell -NoProfile -Command "$p = Get-Process -Id ([int](Get-Content 'data\hub.pid')) -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force }" >nul 2>nul
)
rem Anything else still answering on the Hub's address.
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5757 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force } }" >nul 2>nul
timeout /t 1 /nobreak >nul
powershell -NoProfile -Command "try { $null = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://localhost:5757/healthz'; exit 0 } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
  echo   Stopped. Nothing is running now.
  echo   It starts again next time you sign in, or double-click "Start Social Hub (Windows)".
) else (
  echo   The Hub is still running. Restart your PC to stop it.
)
echo.
pause
