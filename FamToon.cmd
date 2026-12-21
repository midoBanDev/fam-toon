@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\node\bin\node.exe (
  echo Installing FamToon packages...
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run build
if errorlevel 1 goto failed
call npm.cmd start -- --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo FamToon could not start. See docs\development_setup.md.
pause
exit /b 1
