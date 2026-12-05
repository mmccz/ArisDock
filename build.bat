@echo off
setlocal
cd /d "%~dp0"
set OUT=%~dp0..\ArisDockBuild
python -m PyInstaller --noconfirm --clean --onedir --windowed --name ArisDock ^
  --icon "%~dp0assets\icon.ico" ^
  --distpath "%OUT%\dist" --workpath "%OUT%\build" ^
  --add-data "web;web" ^
  --collect-all webview --collect-all clr_loader --collect-all pythonnet ^
  app.py
if exist "%~dp0ArisDock.spec" del /q "%~dp0ArisDock.spec"
echo.
echo 输出：%OUT%\dist\ArisDock
pause
