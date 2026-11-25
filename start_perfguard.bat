@echo off
title PerfGuard AI - One-Click Launcher
echo ==========================================================
echo       PerfGuard AI - Application Performance Anomaly Detector
echo ==========================================================
echo Starting Backend (FastAPI + PyTorch Autoencoder) and Frontend (React + Vite)...
echo.

cd /d "%~dp0"

:: Start Backend in a background window
echo [1/2] Launching Backend REST API on http://127.0.0.1:8000 ...
start "PerfGuard AI - Backend API" cmd /k "python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"

:: Wait 3 seconds for backend initialization
timeout /t 3 /nobreak >nul

:: Start Frontend in a background window
echo [2/2] Launching Frontend Dashboard on http://localhost:5173 ...
cd frontend
start "PerfGuard AI - Frontend UI" cmd /k "npm run dev -- --host 127.0.0.1 --port 5173"

:: Wait 2 seconds and open browser
timeout /t 2 /nobreak >nul
start http://localhost:5173

echo.
echo ==========================================================
echo   PerfGuard AI is now running!
echo   Frontend: http://localhost:5173
echo   Backend:  http://127.0.0.1:8000
echo   API Docs: http://127.0.0.1:8000/docs
echo ==========================================================
echo Keep the terminal windows open while using the application.
pause
