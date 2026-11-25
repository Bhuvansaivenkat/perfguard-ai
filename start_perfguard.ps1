# PerfGuard AI - PowerShell Launcher
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "     PerfGuard AI - Application Performance Anomaly Detector" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Starting Backend and Frontend services..." -ForegroundColor Yellow

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

# 1. Start Backend in new process
Write-Host "[1/2] Starting Backend REST API on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir'; python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"

Start-Sleep -Seconds 3

# 2. Start Frontend in new process
Write-Host "[2/2] Starting Frontend Dashboard on http://localhost:5173 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir/frontend'; npm run dev -- --host 127.0.0.1 --port 5173"

Start-Sleep -Seconds 2

# 3. Open browser
Start-Process "http://localhost:5173"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "PerfGuard AI is live!" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:5173"
Write-Host "  Backend:  http://127.0.0.1:8000"
Write-Host "  API Docs: http://127.0.0.1:8000/docs"
Write-Host "==========================================================" -ForegroundColor Cyan
