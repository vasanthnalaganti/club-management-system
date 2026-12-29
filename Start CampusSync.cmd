@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\.bin\vite.cmd (
  call npm.cmd ci
  if errorlevel 1 goto fail
)
call npm.cmd run build
if errorlevel 1 goto fail
echo Open http://127.0.0.1:4173 in a browser. Keep this window open while using CampusSync.
call npm.cmd start
if errorlevel 1 goto fail
exit /b 0
:fail
echo CampusSync could not start. Check the output above and confirm Node.js 24 or newer is installed.
pause
exit /b 1
