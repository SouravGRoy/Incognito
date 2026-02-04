@echo off
REM CampusVerse Setup Script for Windows
REM Run this to set up the project automatically

echo 🎓 CampusVerse Setup Script
echo ============================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo ✅ Node.js installed
node --version

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed
    pause
    exit /b 1
)

echo ✅ npm installed
npm --version
echo.

REM Install dependencies
echo 📦 Installing dependencies...
call npm install

if %errorlevel% equ 0 (
    echo ✅ Dependencies installed successfully
) else (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo.

REM Check if .env exists
if not exist .env (
    echo 📝 Creating .env file from template...
    copy .env.example .env
    echo ✅ .env file created
    echo.
    echo ⚠️  IMPORTANT: Edit .env and add your Supabase credentials
    echo    1. Go to https://supabase.com
    echo    2. Create a new project
    echo    3. Get your Project URL and Anon Key from Settings → API
    echo    4. Edit .env file and paste your credentials
    echo.
) else (
    echo ✅ .env file already exists
)

echo.

REM Install Expo CLI globally if not installed
expo --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 📱 Installing Expo CLI globally...
    call npm install -g expo-cli
    if %errorlevel% equ 0 (
        echo ✅ Expo CLI installed
    ) else (
        echo ⚠️  Failed to install Expo CLI globally
        echo    You can still use npx expo instead
    )
) else (
    echo ✅ Expo CLI already installed
    expo --version
)

echo.
echo 🎉 Setup Complete!
echo.
echo 📋 Next Steps:
echo    1. Set up Supabase:
echo       - Create project at https://supabase.com
echo       - Run SQL schema from supabase/schema.sql
echo       - Create Storage buckets: profiles, posts, stories
echo       - Copy credentials to .env file
echo.
echo    2. Start development server:
echo       npx expo start
echo.
echo    3. Test the app:
echo       - Press 'w' for web
echo       - Press 'i' for iOS
echo       - Press 'a' for Android
echo.
echo 📚 Documentation:
echo    - QUICKSTART.md - Quick start guide
echo    - README.md - Full documentation
echo    - DEPLOYMENT.md - Deployment guide
echo.
echo Happy coding! 🚀
echo.
pause
