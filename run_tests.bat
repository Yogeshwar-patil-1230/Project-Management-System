@echo off
title Project Management System - STQA Test Suite
color 0a

echo ========================================================
echo   RUNNING PROJECT MANAGEMENT SYSTEM STQA TEST SUITE
echo ========================================================
echo.

echo [1/4] Running REST API Automated Test Suite (14 Tests)...
cd /d "%~dp0server"
node test/api-test.js
echo.

echo [2/4] Running PostgreSQL Database Integrity Suite (6 Tests)...
node test/db-test.js
echo.

echo [3/4] Running Concurrency & Performance Load Test (150 requests)...
node test/performance-test.js
echo.

echo [4/4] Running Selenium UI Automation Suite...
cd /d "%~dp0"
python tests/selenium/test_projecthub.py
echo.

echo ========================================================
echo   ALL STQA AUTOMATED TESTS COMPLETED!
echo ========================================================
pause
