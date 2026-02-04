#!/bin/bash

# CampusVerse Setup Script
# Run this to set up the project automatically

echo "🎓 CampusVerse Setup Script"
echo "============================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed"
    exit 1
fi

echo "✅ npm version: $(npm --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env and add your Supabase credentials"
    echo "   1. Go to https://supabase.com"
    echo "   2. Create a new project"
    echo "   3. Get your Project URL and Anon Key from Settings → API"
    echo "   4. Edit .env file and paste your credentials"
    echo ""
else
    echo "✅ .env file already exists"
fi

echo ""

# Install Expo CLI globally if not installed
if ! command -v expo &> /dev/null; then
    echo "📱 Installing Expo CLI globally..."
    npm install -g expo-cli
    if [ $? -eq 0 ]; then
        echo "✅ Expo CLI installed"
    else
        echo "⚠️  Failed to install Expo CLI globally"
        echo "   You can still use npx expo instead"
    fi
else
    echo "✅ Expo CLI already installed: $(expo --version)"
fi

echo ""
echo "🎉 Setup Complete!"
echo ""
echo "📋 Next Steps:"
echo "   1. Set up Supabase:"
echo "      - Create project at https://supabase.com"
echo "      - Run SQL schema from supabase/schema.sql"
echo "      - Create Storage buckets: profiles, posts, stories"
echo "      - Copy credentials to .env file"
echo ""
echo "   2. Start development server:"
echo "      npx expo start"
echo ""
echo "   3. Test the app:"
echo "      - Press 'w' for web"
echo "      - Press 'i' for iOS"
echo "      - Press 'a' for Android"
echo ""
echo "📚 Documentation:"
echo "   - QUICKSTART.md - Quick start guide"
echo "   - README.md - Full documentation"
echo "   - DEPLOYMENT.md - Deployment guide"
echo ""
echo "Happy coding! 🚀"
