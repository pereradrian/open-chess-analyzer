@echo off
rem Starts OpenChessStats, offering to install whatever is missing.
rem
rem   bin\start.bat              start on http://localhost:3000
rem   bin\start.bat --yes        do not ask, install everything needed
rem   bin\start.bat --no-stockfish   turn off the analysis, to share the app
rem   set PORT=8080              run this first to use another port
rem
rem Node.js is installed with winget. pnpm is installed in .local\, inside the
rem project. Stockfish is installed from the app.
setlocal
cd /d "%~dp0.."

set "PNPM_VERSION=11.24.0"
set "PATH=%CD%\.local\pnpm\node_modules\.bin;%PATH%"
set "ASSUME_YES="
:options
if "%~1"=="" goto :options_done
if /i "%~1"=="--yes" set "ASSUME_YES=1"
if /i "%~1"=="-y" set "ASSUME_YES=1"
if /i "%~1"=="--no-stockfish" set "STOCKFISH=off"
shift
goto :options
:options_done

call :node_is_ready
if not errorlevel 1 goto :node_done
where winget >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13 or newer from https://nodejs.org and run this again.
  goto :failed
)
call :confirm "Node.js 22.13 or newer is needed. Install it with winget?"
if errorlevel 1 goto :failed
winget install --exact --id OpenJS.NodeJS.LTS --source winget
rem The new PATH only reaches new windows, so add Node.js here by hand
set "PATH=%ProgramFiles%\nodejs;%PATH%"
call :node_is_ready
if errorlevel 1 (
  echo Node.js is not ready yet. Close this window and run this again.
  goto :failed
)
:node_done

where pnpm >nul 2>nul
if not errorlevel 1 goto :pnpm_done
call :confirm "pnpm is needed to install the dependencies. Install it into this project?"
if errorlevel 1 goto :failed
call npm install --prefix .local\pnpm --no-audit --no-fund --no-update-notifier --loglevel=error pnpm@%PNPM_VERSION%
if errorlevel 1 goto :failed
:pnpm_done

rem Install on the first run, and again whenever the dependencies change
if not exist node_modules\.installed-lock.yaml goto :install
fc /b pnpm-lock.yaml node_modules\.installed-lock.yaml >nul 2>nul
if not errorlevel 1 goto :install_done
:install
call :confirm "The dependencies are missing or out of date. Install them now?"
if errorlevel 1 goto :failed
set "CI=true"
call pnpm install --frozen-lockfile
if errorlevel 1 goto :failed
set "CI="
copy /y pnpm-lock.yaml node_modules\.installed-lock.yaml >nul
:install_done

echo Preparing the app...
set "BUILD_LOG=%TEMP%\open-chess-stats-build.log"
call pnpm run build >"%BUILD_LOG%" 2>&1
if errorlevel 1 (
  type "%BUILD_LOG%"
  goto :failed
)

node dist\index.js
if errorlevel 1 goto :failed
exit /b 0

:node_is_ready
where node >nul 2>nul
if errorlevel 1 exit /b 1
node -e "const [a, b] = process.versions.node.split('.').map(Number); process.exit(a > 22 || (a === 22 && b >= 13) ? 0 : 1)"
exit /b %errorlevel%

rem Ask a question where Enter means yes
:confirm
if defined ASSUME_YES exit /b 0
set "ANSWER="
set /p "ANSWER=%~1 [Y|n] "
if not defined ANSWER exit /b 0
if /i "%ANSWER:~0,1%"=="y" exit /b 0
exit /b 1

:failed
echo.
echo OpenChessStats could not start.
pause
exit /b 1
