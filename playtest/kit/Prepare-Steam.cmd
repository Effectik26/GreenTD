@echo off
setlocal
powershell.exe -NoProfile -File "%~dp0Tools\Prepare-Playtest.ps1"
if errorlevel 1 (
 echo Preparation failed. No upload was performed.
 pause
 exit /b 1
)
pause
