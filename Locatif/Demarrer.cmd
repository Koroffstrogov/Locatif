@echo off
cd /d "%~dp0"
where py.exe >nul 2>nul
if errorlevel 1 (
  start "" "Locatif-V2.1.html"
  exit /b
)
py -3 lancer.py
if errorlevel 1 pause
