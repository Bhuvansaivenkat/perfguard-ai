@echo off
title PerfGuard AI - One-Time Setup Script
echo ==========================================================
echo        PerfGuard AI - Automatic Setup & Installation
echo ==========================================================
echo.
echo [1/3] Installing Python backend dependencies...
pip install -r requirements.txt

echo.
echo [2/3] Installing Frontend Node.js dependencies...
cd frontend
call npm install
cd ..

echo.
echo [3/3] Initializing database and training Autoencoder model...
python backend/init_system.py

echo.
echo ==========================================================
echo Setup Complete! You can now start the application anytime
echo by running start_perfguard.bat
echo ==========================================================
pause
