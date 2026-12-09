@echo off
title Update OIM SOCIAL HUB
cd /d "%~dp0"
echo.
echo   Downloading the latest OIM SOCIAL HUB...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop'; $t=Join-Path $env:TEMP ('oimhub'+[guid]::NewGuid()); New-Item -ItemType Directory $t | Out-Null;" ^
  "Invoke-WebRequest -UseBasicParsing 'https://github.com/ocean-in-motion/OIM-POST-HUB/releases/latest/download/OIM-SOCIAL-HUB-Windows.zip' -OutFile (Join-Path $t 'hub.zip');" ^
  "Expand-Archive (Join-Path $t 'hub.zip') $t; $src=Get-Item (Join-Path $t 'OIM SOCIAL HUB'); if (-not (Test-Path (Join-Path $src.FullName 'server.js'))) { throw 'incomplete download' };" ^
  "Get-ChildItem $src.FullName | Where-Object Name -ne 'data' | Copy-Item -Destination '%~dp0' -Recurse -Force; Remove-Item $t -Recurse -Force"
if errorlevel 1 (
  echo   Couldn't download the update. Check your internet connection.
  echo.
  pause
  exit /b
)
rem This is a Windows PC, so remove the Mac-only files the download brings along.
del /q "%~dp0*.command" >nul 2>nul
if exist "%~dp0Mac" rmdir /s /q "%~dp0Mac"
if exist "%~dp0Windows" rmdir /s /q "%~dp0Windows"
echo   Updated! Your PIN, accounts and history were kept.

rem Restart a Hub that runs in the background (Run at Startup), so the update takes effect now.
set "VBS=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\OIM SOCIAL HUB.vbs"
if exist "data\hub.pid" (
  powershell -NoProfile -Command "$p = Get-Process -Id ([int](Get-Content 'data\hub.pid')) -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force }" >nul 2>nul
)
if exist "%VBS%" (
  timeout /t 2 /nobreak >nul
  wscript "%VBS%"
  echo   Restarted the Hub in the background.
) else (
  echo   If the Hub window is open, close it and start the Hub again.
)
echo.
pause
