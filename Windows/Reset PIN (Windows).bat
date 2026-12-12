@echo off
title Reset OIM SOCIAL HUB PIN
cd /d "%~dp0"
if not exist server.js cd ..
set "HUB=%CD%\"
node reset-password.js
pause
