@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ================================================
echo HD-2D RPG Workspace - GitHub First Push
echo Target: yeyunbingyang/HD-2D-RPG-Workspace
echo Branch: main
echo ================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Git was not found. Install Git for Windows first:
  echo https://git-scm.com/download/win
  pause
  exit /b 1
)

git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
  echo [1/6] Initializing local Git repository...
  git init
  if errorlevel 1 goto :failed
) else (
  echo [1/6] Existing local Git repository detected.
)

echo [2/6] Setting main branch...
git branch -M main
if errorlevel 1 goto :failed

echo [3/6] Configuring GitHub remote...
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin https://github.com/yeyunbingyang/HD-2D-RPG-Workspace.git
) else (
  git remote set-url origin https://github.com/yeyunbingyang/HD-2D-RPG-Workspace.git
)
if errorlevel 1 goto :failed

for /f "delims=" %%A in ('git config user.name 2^>nul') do set "GIT_USER_NAME=%%A"
if not defined GIT_USER_NAME (
  set /p GIT_USER_NAME=Enter your Git commit display name: 
  if not defined GIT_USER_NAME goto :failed
  git config user.name "%GIT_USER_NAME%"
)
for /f "delims=" %%A in ('git config user.email 2^>nul') do set "GIT_USER_EMAIL=%%A"
if not defined GIT_USER_EMAIL (
  set /p GIT_USER_EMAIL=Enter your Git commit email (GitHub noreply email is OK): 
  if not defined GIT_USER_EMAIL goto :failed
  git config user.email "%GIT_USER_EMAIL%"
)

echo [4/6] Staging project files...
git add -A
if errorlevel 1 goto :failed

echo [5/6] Creating commit if there are staged changes...
git diff --cached --quiet
if errorlevel 1 (
  git commit -m "Initial import: HD-2D RPG Workspace v0.4"
  if errorlevel 1 goto :failed
) else (
  echo No staged changes; keeping the existing local commit.
)

echo [6/6] Pushing main to GitHub...
git push -u origin main
if errorlevel 1 goto :failed

echo.
echo [SUCCESS] Project pushed to:
echo https://github.com/yeyunbingyang/HD-2D-RPG-Workspace
pause
exit /b 0

:failed
echo.
echo [FAILED] Push did not complete. No force-push was used.
echo Check the error above, GitHub login prompt, and repository status.
pause
exit /b 1
