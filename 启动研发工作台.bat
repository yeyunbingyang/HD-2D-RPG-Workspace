@echo off
cd /d "%~dp0"
title HD-2D 武侠 RPG · 本地研发工作台
where py >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 未找到 Python Launcher（py）。请安装 Python 3 后重试。
  pause
  exit /b 1
)
where git >nul 2>nul
if errorlevel 1 (
  echo [WARN] 未检测到 Git。工作台仍可打开，但远程仓库同步不可用。
  echo 请安装 Git for Windows：https://git-scm.com/download/win
)
echo Starting HD-2D Game Development Workspace...
echo Open http://localhost:8000 in your browser.
py server.py --host 127.0.0.1 --port 8000
pause
