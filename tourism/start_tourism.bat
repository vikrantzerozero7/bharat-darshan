@echo off
title Bharat Darshan - Tourism Explorer
cd /d "%~dp0"

echo ============================================
echo   Bharat Darshan - Tourism Explorer
echo ============================================
echo.
echo Local server start ho raha hai...
echo Browser khud khul jayega: http://127.0.0.1:8081/
echo Band karne ke liye yeh window close karein.
echo.

start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:8081/"
python -m http.server 8081 --bind 127.0.0.1

if errorlevel 1 (
  echo.
  echo Python nahi mila. Doosra option: is folder me chalao
  echo   npx serve .
  pause
)
