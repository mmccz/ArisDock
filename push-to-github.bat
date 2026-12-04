@echo off
setlocal
cd /d "%~dp0"
set REPO=https://github.com/mmccz/ArisDock.git
set GIT_CONFIG_GLOBAL=NUL

echo [1/4] 检查 GitHub 连通性...
curl --ssl-no-revoke -s -o nul -m 10 https://github.com
if errorlevel 1 (
  echo.
  echo [X] 连不上 github.com。先开 Steam++/Watt Toolkit 的 GitHub 加速或 VPN。
  pause
  exit /b 1
)

git remote get-url origin >nul 2>nul || git remote add origin %REPO%
echo [2/4] 推送 main
git -c http.schannelCheckRevoke=false -c credential.helper=wincred push -u origin main
if errorlevel 1 (
  echo [X] 推送失败：确认仓库已创建、账号有权限
  pause
  exit /b 1
)

echo [3/4] 打 tag v0.1.0
git tag -f v0.1.0

echo [4/4] 推送 tag（触发 Actions 构建 + Release）
git -c http.schannelCheckRevoke=false -c credential.helper=wincred push -f origin v0.1.0

echo.
echo 完成：https://github.com/mmccz/ArisDock/actions
pause
