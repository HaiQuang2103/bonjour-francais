@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 set "PATH=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;%PATH%"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Can cai Node.js 22 hoac 24 de chay ung dung.
 pause
 exit /b 1
)
if not exist "node_modules\next\dist\bin\next" call npm.cmd ci
if not exist ".next\BUILD_ID" node node_modules\next\dist\bin\next build --webpack
if not exist ".next\BUILD_ID" (
 echo Khong the tao ban dung. Xem README.md.
 pause
 exit /b 1
)
echo Mo http://localhost:3000 tren trinh duyet. Giu cua so nay trong luc hoc.
node node_modules\next\dist\bin\next start -H 127.0.0.1 -p 3000
pause
