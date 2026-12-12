@echo off
title OIM SOCIAL HUB - run at startup
cd /d "%~dp0"
if not exist server.js cd ..
set "HUB=%CD%\"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "VBS=%STARTUP%\OIM SOCIAL HUB.vbs"
set "HERE=0"
if exist "%VBS%" powershell -NoProfile -Command "if ((Get-Content -Raw -LiteralPath $env:VBS).Contains('%HUB%')) { exit 0 } else { exit 1 }" && set "HERE=1"
if "%HERE%"=="1" (
  del "%VBS%"
  echo.
  echo   OIM SOCIAL HUB will NO LONGER start automatically.
  echo   Run this file again to turn it back on.
  goto done
)
if exist "%VBS%" (
  echo   Switching automatic start from your old Hub folder to this one.
  powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }" >nul 2>nul
)
(
  > "%VBS%" echo CreateObject("WScript.Shell"^).Run "cmd /c cd /d ""%HUB%"" && node server.js > hub.log 2>&1", 0, False
  echo.
  echo   Done! OIM SOCIAL HUB will now start quietly in the background
  echo   every time you sign in to Windows, so scheduled posts go out on time.
  echo   Open http://localhost:5757 any time to use it.
  echo.
  echo   Run this file again to turn it off.
  wscript "%VBS%"
)
echo.
:done
pause
