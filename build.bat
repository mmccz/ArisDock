@echo off
setlocal
cd /d "%~dp0"
set OUT=%~dp0..\ArisDockBuild
set "EXCLUDES=--exclude-module cv2 --exclude-module numpy --exclude-module tkinter --exclude-module PIL"
if /i "%FULL%"=="1" set "EXCLUDES="
python -m PyInstaller --noconfirm --clean --onedir --windowed --name ArisDock ^
  --icon "%~dp0assets\icon.ico" ^
  --distpath "%OUT%\dist" --workpath "%OUT%\build" ^
  --add-data "web;web" ^
  --collect-all webview --collect-all clr_loader --collect-all pythonnet ^
  %EXCLUDES% ^
  app.py
if exist "%~dp0ArisDock.spec" del /q "%~dp0ArisDock.spec"
echo.
echo 输出：%OUT%\dist\ArisDock
pause
