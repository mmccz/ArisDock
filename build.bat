@echo off
setlocal
cd /d "%~dp0"
set OUT=%~dp0..\ArisDock-build
py -m PyInstaller --noconfirm --clean --onedir --name ArisDock ^
  --distpath "%OUT%\dist" --workpath "%OUT%\build" --specpath "%OUT%" ^
  --add-data "web;web" --hidden-import cv2 ^
  --collect-all webview --collect-all clr_loader --collect-all pythonnet ^
  app.py
echo.
echo 输出：%OUT%\dist\ArisDock
pause
