@echo off
setlocal
cd /d "%~dp0"
set OUT=%~dp0..\ArisDockBuild
py -m PyInstaller --noconfirm --clean --onedir --name ArisDock ^
  --distpath "%OUT%\dist" --workpath "%OUT%\build" ^
  --add-data "web;web" --hidden-import cv2 ^
  --collect-all webview --collect-all clr_loader --collect-all pythonnet ^
  app.py
if exist "%~dp0ArisDock.spec" del /q "%~dp0ArisDock.spec"
echo.
echo 输出：%OUT%\dist\ArisDock
pause
