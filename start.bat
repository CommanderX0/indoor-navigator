@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo.
echo =================================
echo DARB START SCRIPT
echo =================================
echo.
echo Project folder: %CD%
echo.

set "NODE_EXE="
if exist "D:\Node.js\node.exe" set "NODE_EXE=D:\Node.js\node.exe"
if not defined NODE_EXE (
  for /f "delims=" %%N in ('where.exe node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%N"
)
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"

if not defined NODE_EXE (
  echo [ERROR] Node.js was not found. Install Node.js 22.13 or newer.
  pause
  exit /b 1
)

if not exist "server\index.js" (
  echo [ERROR] server\index.js was not found. Run this file from the Darb project folder.
  pause
  exit /b 1
)

echo [OK] Node.js executable:
echo %NODE_EXE%
"%NODE_EXE%" -v
if errorlevel 1 (
  echo [ERROR] Node.js could not start.
  pause
  exit /b 1
)

echo.
echo Starting Darb. Keep this window open.
echo Open http://localhost:3000 in your browser.
echo.
"%NODE_EXE%" server\index.js
set "APP_EXIT=%ERRORLEVEL%"
if not "%APP_EXIT%"=="0" echo [ERROR] Darb stopped with exit code %APP_EXIT%.
pause
endlocal
