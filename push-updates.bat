@echo off
setlocal
cd /d "%~dp0"

echo Current changes:
git status --short
echo.

set /p MSG="Commit message (leave blank for 'Update site'): "
if "%MSG%"=="" set "MSG=Update site"

git add -A
git diff --cached --quiet
if %errorlevel%==0 (
    echo No new changes to commit. Pushing any existing commits...
) else (
    git commit -m "%MSG%"
    if errorlevel 1 (
        echo.
        echo Commit failed.
        pause
        exit /b 1
    )
)

git push origin main
if errorlevel 1 (
    echo.
    echo Push failed.
    pause
    exit /b 1
)

echo.
echo Done! Updates pushed to origin/main.
pause
