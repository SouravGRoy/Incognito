# 🚀 CampusVerse Deployment Guide

## Complete Build & Deployment Instructions

### 📋 Prerequisites Checklist

- [ ] Node.js 18+ installed
- [ ] Expo CLI installed globally
- [ ] EAS CLI installed globally
- [ ] Supabase project created
- [ ] Database schema deployed
- [ ] Storage buckets created
- [ ] Environment variables configured

---

## 🗄️ Part 1: Supabase Setup (Detailed)

### 1.1 Create Supabase Project

1. Go to https://supabase.com
2. Click "New Project"
3. Fill in:
   - Project name: `campusverse`
   - Database password: (save this securely)
   - Region: Choose closest to your users
4. Wait for project to initialize (2-3 minutes)

### 1.2 Deploy Database Schema

1. In Supabase Dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy entire contents of `supabase/schema.sql`
4. Paste and click **Run**
5. Verify success (should see "Success. No rows returned")

### 1.3 Create Storage Buckets

1. Go to **Storage** in sidebar
2. Create three buckets:

   - Name: `profiles`

     - Public: ✅ Yes
     - File size limit: 2MB
     - Allowed MIME types: `image/*`

   - Name: `posts`

     - Public: ✅ Yes
     - File size limit: 10MB
     - Allowed MIME types: `image/*`, `video/*`

   - Name: `stories`
     - Public: ✅ Yes
     - File size limit: 5MB
     - Allowed MIME types: `image/*`, `video/*`

3. For each bucket, go to Policies and add:
   - Policy name: "Allow authenticated uploads"
   - Policy definition: `(bucket_id = 'bucket_name'::text)`
   - Allowed operations: INSERT, UPDATE, DELETE
   - WITH CHECK: `(auth.role() = 'authenticated'::text)`

### 1.4 Get API Credentials

1. Go to **Settings** → **API**
2. Copy these values:
   - Project URL: `https://xxxxx.supabase.co`
   - Anon/Public key: `eyJhbGci...`
3. Save for environment variables

### 1.5 Test Database Connection

Run this SQL to verify setup:

```sql
-- Should return a random anonymous ID
SELECT generate_anonymous_id();

-- Should return sample cities
SELECT * FROM cities;

-- Should return sample colleges
SELECT * FROM colleges;
```

---

## 🔧 Part 2: Local Development Setup

### 2.1 Clone & Install

```bash
cd /Users/souravguharoy/Documents/INCOGNITO-SOCIO

# Install dependencies
npm install

# Verify installation
npx expo --version
```

### 2.2 Configure Environment

```bash
# Copy example file
cp .env.example .env

# Edit .env file
nano .env
```

Add your Supabase credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_RAZORPAY_KEY=optional-for-now
```

### 2.3 Test Local Development

```bash
# Start Expo development server
npx expo start

# Options will appear:
# - Press 'i' for iOS Simulator (Mac only)
# - Press 'a' for Android Emulator
# - Press 'w' for Web browser
# - Scan QR code with Expo Go app
```

### 2.4 Verify Features

Test these flows:

1. ✅ Sign up with email/password
2. ✅ Complete onboarding
3. ✅ View communities
4. ✅ Create a post
5. ✅ Like/comment
6. ✅ View events
7. ✅ Check profile

---

## 📱 Part 3: Android APK Build

### 3.1 Install EAS CLI

```bash
npm install -g eas-cli

# Login to Expo account
eas login

# If you don't have an account, create one at expo.dev
```

### 3.2 Configure EAS Build

```bash
# Initialize EAS in project
eas build:configure

# This creates eas.json (already included in project)
```

### 3.3 Build APK (Preview)

```bash
# Build APK for testing
eas build --platform android --profile preview

# Process:
# 1. EAS will ask to create/select project
# 2. Select: Create a new project
# 3. Wait for build (10-15 minutes)
# 4. Download APK link will appear
```

### 3.4 Install APK on Android Device

1. Download APK from EAS build link
2. Transfer to Android device
3. Enable "Install from Unknown Sources"
4. Install APK
5. Open CampusVerse app

### 3.5 Build Production App Bundle

```bash
# For Google Play Store
eas build --platform android --profile production

# This creates .aab file for Play Store upload
```

---

## 🍎 Part 4: iOS App Build

### 4.1 Prerequisites

- Mac computer with Xcode installed
- Apple Developer Account ($99/year)
- App Store Connect access

### 4.2 Configure iOS

```bash
# Build for iOS
eas build --platform ios --profile production

# EAS will ask for:
# 1. Apple ID
# 2. App Bundle ID: com.campusverse.app
# 3. Certificates (EAS can manage automatically)
```

### 4.3 TestFlight Distribution

1. Build completes → uploaded to App Store Connect
2. Go to App Store Connect
3. Select your app
4. Go to TestFlight tab
5. Add internal/external testers
6. Distribute build

---

## 🌐 Part 5: Web/PWA Deployment

### 5.1 Build for Web

```bash
# Create production web build
npx expo export --platform web

# Output in: web-build/
```

### 5.2 Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod

# Point to web-build folder
```

### 5.3 Deploy to Netlify

1. Go to https://netlify.com
2. Click "Add new site" → "Deploy manually"
3. Drag & drop `web-build` folder
4. Site will be live at `https://random-name.netlify.app`

### 5.4 Configure PWA

Web build automatically includes PWA manifest. Users can:

1. Open site in mobile browser
2. Click "Add to Home Screen"
3. App installs as PWA

---

## 🔐 Part 6: Security & Environment

### 6.1 Production Environment Variables

For production, set these in:

- **Vercel**: Settings → Environment Variables
- **Netlify**: Site settings → Environment variables
- **EAS**: Use `eas secret:create`

```bash
# Set secrets for EAS builds
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "your-url"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "your-key"
```

### 6.2 Supabase RLS Check

Verify Row Level Security is working:

```sql
-- Test as anonymous user (should fail)
SELECT * FROM users;

-- Test as authenticated user (should see own data only)
-- RLS policies handle this automatically
```

### 6.3 Enable Supabase Realtime

For chat features:

1. Go to Supabase Dashboard → Database → Replication
2. Enable replication for:
   - `anonymous_group_messages`
   - `private_anonymous_messages`
   - `private_messages`
   - `notifications`

---

## 📊 Part 7: Monitoring & Analytics

### 7.1 Supabase Dashboard

Monitor:

- **Auth**: User signups, active users
- **Database**: Query performance
- **Storage**: File uploads, bandwidth
- **API**: Request logs

### 7.2 Expo Analytics (Optional)

```bash
# View app usage
eas analytics

# View builds
eas build:list
```

### 7.3 Error Tracking

Add Sentry (optional):

```bash
npm install @sentry/react-native

# Configure in app/_layout.tsx
```

---

## 🚀 Part 8: Go Live Checklist

### Before Launch:

- [ ] All screens load without errors
- [ ] Authentication works (signup/login/logout)
- [ ] Onboarding flow completes
- [ ] Posts can be created/liked/commented
- [ ] Events display correctly
- [ ] Profile shows accurate data
- [ ] Anonymous ID generation works
- [ ] School Mode filters 18+ content
- [ ] Premium features are restricted
- [ ] Points system awards correctly
- [ ] RLS policies prevent unauthorized access
- [ ] Storage uploads work (images)

### Launch:

1. Build production APK/IPA
2. Submit to Play Store / App Store
3. Deploy web version
4. Create social media accounts
5. Prepare marketing materials
6. Set up support email/discord
7. Monitor for bugs in first 24h

---

## 🐛 Part 9: Common Issues & Fixes

### Issue: "Network request failed"

**Fix**: Check `.env` file has correct Supabase URL

### Issue: "Authentication failed"

**Fix**: Verify Supabase anon key is correct and has no extra spaces

### Issue: "Cannot read property of undefined"

**Fix**: Ensure database schema is fully deployed

### Issue: "Image upload fails"

**Fix**: Verify Storage buckets are created and public

### Issue: "RLS policy violation"

**Fix**: Check user is authenticated before queries

### Issue: "Build fails on EAS"

**Fix**: Run `eas build:configure` again and ensure all dependencies are in package.json

---

## 📞 Part 10: Support & Next Steps

### Getting Help

- Expo Discord: https://chat.expo.dev
- Supabase Discord: https://discord.supabase.com
- Stack Overflow: Tag with `expo`, `supabase`, `react-native`

### Scaling Up

When you reach 100+ users:

- Upgrade Supabase plan for more bandwidth
- Implement caching (React Query)
- Add CDN for images (Cloudflare)
- Enable database connection pooling
- Add read replicas for queries

### Monetization

- In-app purchases (RevenueCat)
- Subscription plans (Stripe/Razorpay)
- Ad integration (AdMob)
- Sponsored events

---

## ✅ Final Verification

Run through this user journey:

1. Open app → Welcome screen ✅
2. Sign up → Email verification ✅
3. Onboarding → Complete profile ✅
4. Communities → See college community ✅
5. Enter community → 5 tabs visible ✅
6. Create post → Upload image ✅
7. View feed → See posts ✅
8. Like post → Counter increases ✅
9. Check profile → Points awarded ✅
10. Sign out → Returns to welcome ✅

**If all steps pass, you're ready to launch! 🎉**

---

## 📈 Growth Roadmap

### Month 1: MVP Launch

- Core features working
- Single college pilot
- Bug fixes based on feedback

### Month 2-3: Feature Expansion

- Anonymous chat implementation
- Dating-lite features
- Payment integration
- Push notifications

### Month 4-6: Scale

- Multi-college expansion
- Admin moderation panel
- Advanced analytics
- Video content support

### Month 6+: Enterprise

- College partnerships
- Official event integrations
- Campus ambassador program
- Native app improvements

---

**🎓 Good luck with CampusVerse! You have a complete, production-ready MVP.**
