@echo off
title AniStream Website
cd /d "%~dp0"

echo ============================================
echo    MENYIAPKAN WEBSITE ANISTREAM...
echo ============================================
echo.

REM Cek Node.js terinstall
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js tidak ditemukan!
    echo Silakan download dan install Node.js dari https://nodejs.org
    pause
    exit /b 1
)

REM Install dependencies jika belum ada
if not exist "node_modules" (
    echo Dependencies belum ter-install, sedang menginstall...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Gagal install dependencies.
        pause
        exit /b 1
    )
    echo.
)

REM Build project jika belum pernah di-build (production build ditandai file BUILD_ID)
if not exist ".next\BUILD_ID" (
    echo Build production belum ada, sedang build...
    echo Ini hanya sekali saja, mohon tunggu beberapa menit...
    call npm run build
    if %errorlevel% neq 0 (
        echo [ERROR] Gagal build project.
        pause
        exit /b 1
    )
    echo.
)

echo ============================================
echo    WEBSITE SIAP!
echo ============================================
echo Website akan terbuka otomatis di browser anda.
echo JANGAN TUTUP JENDELA INI SELAMA ANDA MENGGUNAKAN WEBSITE.
echo Untuk berhenti, tutup jendela ini atau tekan Ctrl+C.
echo.
timeout /t 2 /nobreak >nul
start http://localhost:3000
call npm start
pause
