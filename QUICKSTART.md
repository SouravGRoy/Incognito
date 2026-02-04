# 🚀 Quick Start Guide

Get CampusVerse running in 5 minutes!

## Step 1: Install Dependencies (1 minute)

```bash
cd /Users/souravguharoy/Documents/INCOGNITO-SOCIO
npm install
```

## Step 2: Setup Supabase (2 minutes)

1. Go to https://supabase.com and create free project
2. In SQL Editor, paste contents of `supabase/schema.sql` and run
3. Create Storage buckets: `profiles`, `posts`, `stories` (make them public)
4. Copy your Project URL and Anon Key from Settings → API

## Step 3: Configure Environment (30 seconds)

```bash
# Create .env file
cp .env.example .env

# Add your Supabase credentials
nano .env
```

Paste:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Step 4: Run the App! (30 seconds)

```bash
npx expo start
```

Then:

- Press `w` for web browser
- Press `i` for iOS simulator (Mac)
- Press `a` for Android emulator
- Scan QR code with Expo Go app

## Step 5: Test the App (1 minute)

1. Click "Get Started"
2. Create account with email/password
3. Fill profile (name, age, gender)
4. Select city and college
5. Generate anonymous ID
6. Complete → You're in!

## 🎉 That's it!

You now have:

- ✅ Full authentication system
- ✅ Profile creation & onboarding
- ✅ Community auto-generation
- ✅ 5-tab community environment
- ✅ Post creation (text/images)
- ✅ Feed with likes/comments
- ✅ Events system
- ✅ Profile with stats
- ✅ Points & rewards
- ✅ School Mode
- ✅ Premium features
- ✅ Complete database with RLS

## 📱 Build APK

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

## 🌐 Deploy Web

```bash
npx expo export --platform web
# Upload web-build/ to Netlify or Vercel
```

## 📚 Need Help?

- Read `README.md` for full features
- Read `DEPLOYMENT.md` for detailed deployment
- Check Expo docs: https://docs.expo.dev
- Check Supabase docs: https://supabase.com/docs

## 🐛 Common Issues

**"Network error"**: Check Supabase URL in .env

**"Auth failed"**: Verify anon key is correct

**"Can't create post"**: Ensure Storage buckets exist

**"Build fails"**: Run `npm install` again

---

**Happy coding! 🎓✨**
