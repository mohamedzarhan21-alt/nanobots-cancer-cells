# Starts the API for local development. All caches and temp files stay on E:.
. "E:/claude/_cache/env.ps1"
Set-Location $PSScriptRoot
& "$PSScriptRoot/.venv/Scripts/python.exe" -m uvicorn app.main:get_app --factory --host 127.0.0.1 --port 8000
