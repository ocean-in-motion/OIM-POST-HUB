@echo off
title OIM Social Hub - run at startup
cd /d "%~dp0"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "VBS=%STARTUP%\OIM Social Hub.vbs"
if exist "%VBS%" (
  del "%VBS%"
  echo.
  echo   OIM Social Hub will NO LONGER start automatically.
  echo   Run this file again to turn it back on.
) else (
  > "%VBS%" echo CreateObject("WScript.Shell"^).Run "cmd /c cd /d ""%~dp0"" && node server.js > hub.log 2>&1", 0, False
  echo.
  echo   Done! OIM Social Hub will now start quietly in the background
  echo   every time you sign in to Windows, so scheduled posts go out on time.
  echo   Open http://localhost:5757 any time to use it.
  echo.
  echo   Run this file again to turn it off.
)
echo.
pause
