@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Download it from https://nodejs.org ^(LTS version^) then run this file again. & pause & exit /b 1)
echo Starting Indoor Navigator... keep this window open.
start /b cmd /c "timeout /t 3 >nul & start http://localhost:3000"
node server\index.js
pause
