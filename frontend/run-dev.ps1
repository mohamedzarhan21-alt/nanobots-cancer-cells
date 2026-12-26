# Starts the web dev server. All caches and temp files stay on E:.
. "E:/claude/_cache/env.ps1"
Set-Location $PSScriptRoot
npx vite --host 127.0.0.1 --port 5173
