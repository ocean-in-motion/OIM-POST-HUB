@echo off
title Update OIM Social Hub
cd /d "%~dp0"
echo.
echo   Downloading the latest OIM Social Hub...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop'; $t=Join-Path $env:TEMP ('oimhub'+[guid]::NewGuid()); New-Item -ItemType Directory $t | Out-Null;" ^
  "Invoke-WebRequest 'https://github.com/ocean-in-motion/OIM-POST-HUB/archive/refs/heads/main.zip' -OutFile (Join-Path $t 'hub.zip');" ^
  "Expand-Archive (Join-Path $t 'hub.zip') $t; $src=Get-ChildItem $t -Directory | Where-Object Name -like 'OIM-POST-HUB-*' | Select-Object -First 1;" ^
  "Get-ChildItem $src.FullName | Where-Object Name -ne 'data' | Copy-Item -Destination '%~dp0' -Recurse -Force; Remove-Item $t -Recurse -Force"
if errorlevel 1 (
  echo   Couldn't download the update. Check your internet connection.
) else (
  echo   Updated! Your PIN, accounts and history were kept.
  echo   If the Hub is running, close its window and start it again.
)
echo.
pause
