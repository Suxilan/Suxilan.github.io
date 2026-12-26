@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Install Node.js LTS 24 with npm, then run this file again.
  goto :failed
)
call npm.cmd run studio:resume
if not errorlevel 1 exit /b 0
:failed
echo Setup or launch failed. See studio\README.md for recovery steps.
pause
exit /b 1
