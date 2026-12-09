@echo off
title Project Management System (ProjectHub)
color 0b

echo ========================================================
echo      STARTING PROJECT MANAGEMENT SYSTEM (PROJECTHUB)
echo ========================================================
echo.

:: 1. Start PostgreSQL Daemon on Port 5433
echo [1/3] Starting PostgreSQL Database Engine on port 5433...
start "Project Management System - PostgreSQL" /min "C:\Program Files\PostgreSQL\18\bin\postgres.exe" -D "%~dp0pgdata" -p 5433
timeout /t 3 /nobreak >nul

:: 2. Start Express.js Backend Server
echo [2/3] Starting Node.js / Express.js Backend API (Port 5000)...
start "Project Management System - Backend" cmd /k "cd /d "%~dp0server" && node src/server.js"
timeout /t 3 /nobreak >nul

:: 3. Start Vite Frontend Development Server
echo [3/3] Starting React + TypeScript Frontend Server (Port 5173)...
start "Project Management System - Frontend" cmd /k "cd /d "%~dp0" && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo ========================================================
echo   ALL SERVICES STARTED SUCCESSFULLY!
echo ========================================================
echo   - Frontend: http://localhost:5173
echo   - Backend:  http://localhost:5000
echo   - Database: PostgreSQL on port 5433
echo   - Account:  admin@projecthub.com / demo1234
echo   - Profile:  Yogeshwar Patil
echo ========================================================
echo.
echo Opening browser at http://localhost:5173 ...
start http://localhost:5173/login

pause
