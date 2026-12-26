@echo off
setlocal EnableExtensions
title Stop Nanobots local site
rem Stops whatever is listening on the API port (8000) and the website port (5173).
for %%P in (8000 5173) do (
  powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %%P -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"
)
echo The local site was stopped.
timeout /t 2 >nul
exit /b 0
