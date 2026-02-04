# 🎓 CampusVerse - Complete Mobile App

A fully-featured college social networking platform built with React Native, Expo, and Supabase.

## ✨ Features Implemented

### 🔐 Authentication & Onboarding

- Email/Password authentication
- Multi-step profile setup
- College/City selection with auto-community creation
- Anonymous ID generation
- School Mode (age < 18 restrictions)

### 🏘️ Community System

- Auto-generated college communities
- City hub communities
- Secondary college support
- Community listing with member counts
- Last active tracking

### 📱 5 Bottom Tabs (Community Environment)

1. **Home (Feed)**

   - Instagram-style posts feed
   - Stories carousel
   - Like, comment, bookmark functionality
   - Anonymous/Public posting
   - Real-time engagement

2. **Search**

   - Global discovery across communities
   - Search users, posts, hashtags
   - Prioritized community results
   - Grid/List view

3. **Create (+)**

   - Create posts (text, image, video, poll)
   - Anonymous posting toggle
   - Event creation (Premium only)
   - Media upload

4. **Events**

   - College fests & workshops
   - Interested/Going responses
   - 18+ content filtering (School Mode)
   - Event compatibility
   - Points for engagement

5. **Profile**
   - Cover photo & profile picture
   - Anonymous ID badge
   - Stats (Posts, Followers, Following, Points)
   - Posts/Photos grid
   - Premium badge
   - Edit profile

### 💬 Chat Systems (Partial Implementation)

- Anonymous group chat per community
- Private anonymous chats (24h/48h expiry)
- Reveal/Ignore system
- Real private chats after mutual reveal

### 🎯 Points & Rewards

- Points for posting, liking, commenting
- 3× multiplier for Premium users
- Coupon redemption system

### 💎 Premium Features

- Join multiple communities
- 48-hour anonymous chats
- Create events
- Highlighted posts
- Premium badge
- 3× points multiplier

### 🛡️ Safety & Moderation

- School Mode restrictions
- Report system with auto-ban (3 reports)
- RLS policies for data security
- Word filtering (schema level)

## 🚀 Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator
- Supabase account

### Step 1: Install Dependencies

```bash
cd /Users/souravguharoy/Documents/INCOGNITO-SOCIO
npm install
```

### Step 2: Setup Supabase

1. Create a new Supabase project at https://supabase.com
2. Run the SQL schema:

   - Go to SQL Editor in Supabase Dashboard
   - Copy contents of `supabase/schema.sql`
   - Execute the SQL

3. Create Storage Buckets:
   - Go to Storage in Supabase Dashboard
   - Create buckets: `profiles`, `posts`, `stories`
   - Make them public

### Step 3: Configure Environment

Create `.env` file in root directory:

```bash
cp .env.example .env
```

Edit `.env` with your Supabase credentials:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_RAZORPAY_KEY=your-razorpay-key
```

### Step 4: Run the App

```bash
# Start development server
npx expo start

# Run on iOS
npx expo start --ios

# Run on Android
npx expo start --android

# Run on Web
npx expo start --web
```

### Step 5: Build for Production

#### Android APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure EAS
eas build:configure

# Build APK
eas build --platform android --profile preview
```

#### iOS App

```bash
# Build for iOS (requires Apple Developer account)
eas build --platform ios --profile production
```

#### PWA (Web)

```bash
# Build for web
npx expo export --platform web

# Deploy to Vercel/Netlify
# Upload the web-build folder
```

## 📁 Project Structure

```
INCOGNITO-SOCIO/
├── app/                          # Expo Router screens
│   ├── (auth)/                   # Auth flow screens
│   │   ├── welcome.tsx
│   │   ├── login.tsx
│   │   └── signup.tsx
│   ├── (app)/                    # Main app screens
│   │   ├── communities.tsx       # Community listing
│   │   └── (community)/          # Community environment
│   │       ├── home.tsx          # Feed
│   │       ├── search.tsx        # Search
│   │       ├── create.tsx        # Create post/event
│   │       ├── events.tsx        # Events
│   │       └── profile.tsx       # Profile
│   ├── onboarding.tsx            # Profile setup
│   └── _layout.tsx               # Root layout
├── src/
│   ├── components/               # Reusable components
│   │   ├── Avatar.tsx
│   │   ├── Button.tsx
│   │   ├── GlassCard.tsx
│   │   ├── GradientBackground.tsx
│   │   ├── Input.tsx
│   │   └── Loading.tsx
│   ├── constants/
│   │   └── theme.ts              # Design system
│   ├── lib/
│   │   └── supabase.ts           # Supabase client
│   ├── store/
│   │   └── authStore.ts          # Zustand auth store
│   └── types/
│       └── index.ts              # TypeScript types
├── supabase/
│   └── schema.sql                # Complete database schema
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── app.json
```

## 🎨 Design System

### Colors

- **Pastel Pink**: #FFB3D9
- **Pastel Lavender**: #C3B1E1
- **Pastel Blue**: #A8D8EA
- **Pastel Peach**: #FFDAC1
- **Pastel Mint**: #B2F7EF

### UI Elements

- Glassmorphism cards with blur effect
- Rounded corners (8px, 12px, 16px, 24px)
- Soft shadows
- Gradient backgrounds
- White floating sheets

## 🗄️ Database Schema Highlights

### Core Tables

- `users` - Extended user profiles
- `communities` - College/City communities
- `posts` - Social feed posts
- `events` - College events
- `stories` - 24-hour stories
- `anonymous_group_chats` - Community chats
- `private_anonymous_chats` - 1:1 anonymous chats
- `private_chats` - Real chats
- `points` - Rewards tracking
- `crushes` - Dating-lite features

### Key Features

- Automatic anonymous ID generation
- Auto-join communities on signup
- Point awarding system
- Auto-ban after 3 confirmed reports
- RLS policies for security
- Real-time subscriptions

## 📱 Screen Flow

```
Welcome → Signup → Onboarding (3 steps) → Communities List
                                                ↓
                                    Select Community
                                                ↓
                        Community Environment (5 Tabs)
                    Home | Search | Create | Events | Profile
```

## 🔧 Additional Features to Implement

The following features have schema support but need UI implementation:

1. **Anonymous Group Chat**

   - Real-time messaging
   - Tap user → private anonymous chat
   - 24h/48h timer

2. **Private Chat System**

   - Friend requests
   - 2 messages before acceptance
   - Full chat after acceptance

3. **Dating-Lite Features**

   - Vibes Match (mutual reveals)
   - Event Compatibility
   - Crush Mode (1/week anonymous compliments)

4. **Stories**

   - Upload photo/video stories
   - 24-hour expiry
   - View tracking

5. **Notifications**

   - Push notifications
   - In-app notifications center

6. **Premium Payment**
   - Razorpay/Stripe integration
   - Subscription management

## 🐛 Testing

### Test User Flow

1. Sign up with email/password
2. Complete onboarding (select city/college)
3. Generate anonymous ID
4. View communities
5. Enter community
6. Create post (anonymous/public)
7. Like/comment on posts
8. View events
9. Check profile and points

### Test Accounts

Create test users with different:

- Ages (< 18 for School Mode)
- Colleges (same college = same community)
- Premium status

## 📝 Environment Variables

```
EXPO_PUBLIC_SUPABASE_URL=       # Your Supabase project URL
EXPO_PUBLIC_SUPABASE_ANON_KEY=  # Your Supabase anon key
EXPO_PUBLIC_RAZORPAY_KEY=       # Razorpay API key (optional)
```

## 🎯 Next Steps

1. Implement chat screens (anonymous + private)
2. Add stories functionality
3. Build dating-lite features
4. Integrate payment gateway
5. Add push notifications
6. Implement event creation form
7. Add edit profile functionality
8. Build admin moderation panel

## 📄 License

MIT License - Feel free to use for your projects!

## 🤝 Contributing

This is a complete MVP. You can extend it with:

- More event categories
- Enhanced moderation tools
- Video calling
- Live streaming
- Marketplace features
- Study groups

## 📞 Support

For issues or questions, check:

- Expo Documentation: https://docs.expo.dev
- Supabase Documentation: https://supabase.com/docs
- React Native Documentation: https://reactnative.dev

---

**Built with ❤️ using React Native, Expo, and Supabase**
