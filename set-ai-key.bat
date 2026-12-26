@echo off
setlocal EnableExtensions
title Set the AI key for the site assistant
rem Asks for the SovereignEG API key WITHOUT showing it, and saves it in backend\.env (never in the code).
set "ENVFILE=%~dp0backend\.env"
if not exist "%ENVFILE%" (
  echo backend\.env was not found. Run run.bat once first.
  pause
  exit /b 1
)
echo.
echo  Paste your SovereignEG API key (it starts with sk-). Nothing is shown while you type.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s = Read-Host 'API key' -AsSecureString; $k = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)).Trim();" ^
  "if ($k.Length -lt 20 -or -not $k.StartsWith('sk-')) { Write-Host 'That does not look like a SovereignEG key (it should start with sk-). Nothing was changed.'; exit 1 };" ^
  "$p = '%ENVFILE%'; $lines = @(Get-Content $p | Where-Object { $_ -notmatch '^(SOVEREIGN_API_KEY|CHAT_PROVIDER)=' });" ^
  "$lines += 'CHAT_PROVIDER=sovereign'; $lines += ('SOVEREIGN_API_KEY=' + $k);" ^
  "[IO.File]::WriteAllLines($p, $lines, (New-Object Text.UTF8Encoding $false)); Write-Host 'Saved. Restart the site (stop.bat then run.bat) to use the AI model.'"
if errorlevel 1 ( pause & exit /b 1 )
echo.
pause
exit /b 0
