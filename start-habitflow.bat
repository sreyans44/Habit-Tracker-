@echo off
setlocal
cd /d "%~dp0"

set "BUNDLED_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"

where node >nul 2>nul
if %errorlevel%==0 (
  echo Starting HabitFlow with system Node.js...
  node server.js
  goto :end
)

if exist "%BUNDLED_NODE%" (
  echo Starting HabitFlow with bundled Node.js...
  "%BUNDLED_NODE%" server.js
  goto :end
)

echo Node.js was not found.
echo Please install Node.js from https://nodejs.org/ and run this file again.
pause

:end
endlocal
