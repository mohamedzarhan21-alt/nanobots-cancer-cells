@echo off
setlocal EnableExtensions
title Nanobots and Cancer Cells - local launcher
rem Starts the API (port 8000) and the website (port 5173), then opens http://localhost:5173
rem Caches and temp files stay inside the project drive, not on C:.

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "API_PORT=8000"
set "WEB_PORT=5173"

if exist "E:\claude\_cache" (set "CACHE=E:\claude\_cache") else (set "CACHE=%ROOT%.cache")
if not exist "%CACHE%\tmp" mkdir "%CACHE%\tmp"
set "TEMP=%CACHE%\tmp"
set "TMP=%CACHE%\tmp"
set "npm_config_cache=%CACHE%\npm"
set "PIP_CACHE_DIR=%CACHE%\pip"
set "PYTHONDONTWRITEBYTECODE=1"
set "PYTHONUTF8=1"

echo.
echo  ============================================
echo    Nanobots and Cancer Cells - local site
echo  ============================================
echo.

rem ---------- first-time setup ----------
if not exist "%BACKEND%\.venv\Scripts\python.exe" (
  echo [setup] Creating the Python environment ...
  where py >nul 2>nul && (py -3.11 -m venv "%BACKEND%\.venv") || (python -m venv "%BACKEND%\.venv")
  if errorlevel 1 goto :fail_python
  "%BACKEND%\.venv\Scripts\python.exe" -m pip install --quiet --upgrade pip
  "%BACKEND%\.venv\Scripts\python.exe" -m pip install --quiet -e "%BACKEND%[dev]"
  if errorlevel 1 goto :fail_python
)
if not exist "%FRONTEND%\node_modules" (
  echo [setup] Installing website packages ^(first time only^) ...
  pushd "%FRONTEND%"
  call npm install --no-audit --no-fund
  if errorlevel 1 ( popd & goto :fail_node )
  popd
)
if not exist "%BACKEND%\.env" (
  if exist "%BACKEND%\.env.example" copy /Y "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
  echo [setup] Created backend\.env from the example. Fill the SEED_ values to create demo accounts.
)

rem ---------- database ----------
echo [1/3] Preparing the database ...
pushd "%BACKEND%"
"%BACKEND%\.venv\Scripts\python.exe" -m alembic upgrade head
if errorlevel 1 ( popd & goto :fail_db )
"%BACKEND%\.venv\Scripts\python.exe" -m app.seed >nul 2>nul
popd

rem ---------- servers ----------
echo [2/3] Starting the servers ...
call :port_busy %API_PORT%
if "%BUSY%"=="1" (
  echo        API already running on port %API_PORT%.
) else (
  start "Nanobots API (port %API_PORT%)" /D "%BACKEND%" cmd /k ""%BACKEND%\.venv\Scripts\python.exe" -m uvicorn app.main:get_app --factory --host 127.0.0.1 --port %API_PORT%"
)
call :port_busy %WEB_PORT%
if "%BUSY%"=="1" (
  echo        Website already running on port %WEB_PORT%.
) else (
  start "Nanobots website (port %WEB_PORT%)" /D "%FRONTEND%" cmd /k "npx vite --host 127.0.0.1 --port %WEB_PORT% --strictPort"
)

rem ---------- wait until both answer, then open the browser ----------
echo [3/3] Waiting for the site to be ready ...
powershell -NoProfile -Command "$ok=$false; for($i=0;$i -lt 90 -and -not $ok;$i++){ try{ $a=(Invoke-WebRequest 'http://127.0.0.1:%API_PORT%/api/health' -UseBasicParsing -TimeoutSec 2).StatusCode; $w=(Invoke-WebRequest 'http://127.0.0.1:%WEB_PORT%/' -UseBasicParsing -TimeoutSec 2).StatusCode; if($a -eq 200 -and $w -eq 200){$ok=$true} }catch{ Start-Sleep -Seconds 1 } }; if(-not $ok){ exit 1 }"
if errorlevel 1 goto :fail_wait

echo.
echo  Ready:  http://localhost:%WEB_PORT%
echo  (Two server windows were opened. Close them, or run stop.bat, to stop the site.)
echo.
start "" "http://localhost:%WEB_PORT%"
timeout /t 4 >nul
exit /b 0

:port_busy
set "BUSY=0"
powershell -NoProfile -Command "if(Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue){exit 1}else{exit 0}"
if errorlevel 1 set "BUSY=1"
exit /b 0

:fail_python
echo.
echo  [error] Python 3.11 or newer was not found, or the packages could not be installed.
echo          Install Python from https://www.python.org/downloads/ and run this file again.
goto :end
:fail_node
echo.
echo  [error] The website packages could not be installed. Install Node.js from https://nodejs.org/ and run this file again.
goto :end
:fail_db
echo.
echo  [error] The database could not be prepared. Check backend\.env ^(DATABASE_URL^).
goto :end
:fail_wait
echo.
echo  [error] The site did not answer in time. Look at the two server windows for the error message.
:end
echo.
pause
exit /b 1
