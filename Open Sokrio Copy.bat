@echo off
title Sokrio copy - local preview
cd /d "%~dp0tools"
where python >nul 2>nul
if %errorlevel%==0 (
  python -I serve.py %*
) else (
  py -I serve.py %*
)
pause
