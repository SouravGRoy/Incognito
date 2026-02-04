# 🏗️ CampusVerse Architecture

## 📁 Project Structure

```
INCOGNITO-SOCIO/
├── 📄 Configuration Files
│   ├── package.json              # Dependencies & scripts
│   ├── tsconfig.json             # TypeScript config (strict mode)
│   ├── app.json                  # Expo config
│   ├── eas.json                  # EAS Build config
│   ├── babel.config.js           # Babel with NativeWind
│   ├── metro.config.js           # Metro bundler config
│   ├── tailwind.config.js        # Tailwind CSS config
│   ├── .env.example              # Environment template
│   └── .gitignore                # Git ignore rules
│
├── 🗄️ Database
│   └── supabase/
│       └── schema.sql            # Complete PostgreSQL schema (1000+ lines)
│                                 # - 30+ tables
│                                 # - 20+ RLS policies
│                                 # - 5 triggers
│                                 # - 3 stored procedures
│
├── 🎨 Source Code
│   ├── src/
│   │   ├── lib/
│   │   │   └── supabase.ts       # Supabase client with AsyncStorage
│   │   │
│   │   ├── store/
│   │   │   └── authStore.ts      # Zustand auth state management
│   │   │
│   │   ├── constants/
│   │   │   └── theme.ts          # Design system tokens
│   │   │
│   │   ├── types/
│   │   │   └── index.ts          # TypeScript interfaces
│   │   │
│   │   └── components/           # Reusable UI library (6 components)
│   │       ├── GradientBackground.tsx
│   │       ├── GlassCard.tsx
│   │       ├── Button.tsx
│   │       ├── Input.tsx
│   │       ├── Avatar.tsx
│   │       └── Loading.tsx
│   │
│   └── app/                      # Expo Router screens
│       ├── _layout.tsx           # Root layout with auth listener
│       ├── index.js              # Entry point (redirects to auth/app)
│       │
│       ├── (auth)/               # 🔐 Authentication Flow
│       │   ├── _layout.tsx       # Auth stack navigator
│       │   ├── welcome.tsx       # Landing screen
│       │   ├── login.tsx         # Email/password login
│       │   └── signup.tsx        # Email/password signup
│       │
│       ├── onboarding.tsx        # 🎓 3-Step Profile Creation
│       │                         # Step 1: Name, age, gender, photo
│       │                         # Step 2: City & college selection
│       │                         # Step 3: Anonymous ID, bio
│       │
│       └── (app)/                # 🏠 Main App (requires auth)
│           ├── _layout.tsx       # App stack navigator
│           ├── communities.tsx   # Community selector
│           │
│           └── (community)/      # 🎯 Community Environment
│               ├── _layout.tsx   # Bottom tab navigator (5 tabs)
│               ├── home.tsx      # 📰 Feed (stories + posts)
│               ├── search.tsx    # 🔍 Search (users/posts/hashtags)
│               ├── create.tsx    # ➕ Create (post/event/poll)
│               ├── events.tsx    # 🎉 Events (interested/going)
│               └── profile.tsx   # 👤 Profile (stats + grid)
│
├── 🖼️ Assets
│   └── assets/
│       └── README.md             # Icon generation guide
│
├── 📚 Documentation
│   ├── README.md                 # Project overview
│   ├── QUICKSTART.md             # 5-minute setup
│   ├── DEPLOYMENT.md             # Complete deployment guide
│   ├── CONTRIBUTING.md           # Developer contribution guide
│   ├── FEATURES_CHECKLIST.md     # Implementation status
│   ├── PROJECT_SUMMARY.md        # Delivery document
│   └── ARCHITECTURE.md           # This file!
│
└── 🚀 Setup Scripts
    ├── setup.sh                  # macOS/Linux setup
    └── setup.bat                 # Windows setup
```

---

## 🔄 Data Flow Architecture

### Authentication Flow

```
┌─────────────┐
│   Welcome   │
│   Screen    │
└──────┬──────┘
       │
   ┌───┴───┐
   │       │
┌──▼──┐ ┌──▼───┐
│Login│ │Signup│
└──┬──┘ └──┬───┘
   │       │
   │    ┌──▼────────────┐
   │    │  Onboarding   │
   │    │  (3 steps)    │
   │    └──┬────────────┘
   │       │
   └───┬───┘
       │
┌──────▼────────┐
│  Communities  │
│    Screen     │
└──────┬────────┘
       │
┌──────▼────────┐
│  Community    │
│  Environment  │
│  (5 tabs)     │
└───────────────┘
```

### State Management

```
┌─────────────────────────────────────────┐
│           Zustand AuthStore             │
├─────────────────────────────────────────┤
│  • session: Session | null              │
│  • user: User | null                    │
│  • currentCommunity: Community | null   │
├─────────────────────────────────────────┤
│  Methods:                               │
│  • setSession(session)                  │
│  • setUser(user)                        │
│  • fetchUser()                          │
│  • signOut()                            │
│  • onAuthStateChange(callback)          │
└─────────────────────────────────────────┘
         ▲                │
         │                │
    ┌────┴────┐      ┌────▼────┐
    │  Auth   │      │  Main   │
    │ Screens │      │   App   │
    └─────────┘      └─────────┘
```

### Database Layer (Supabase)

```
┌─────────────────────────────────────────────────────┐
│                  PostgreSQL Database                 │
├──────────────────┬──────────────────┬───────────────┤
│   Core Tables    │  Social Tables   │  Feature Tbls │
├──────────────────┼──────────────────┼───────────────┤
│ • users          │ • posts          │ • points      │
│ • communities    │ • comments       │ • rewards     │
│ • cities         │ • likes          │ • coupons     │
│ • colleges       │ • bookmarks      │ • crushes     │
│ • comm_members   │ • events         │ • vibes       │
│                  │ • stories        │ • polls       │
│                  │ • chats          │ • notifs      │
│                  │ • messages       │ • reports     │
└──────────────────┴──────────────────┴───────────────┘
                          ▲
                          │
         ┌────────────────┼────────────────┐
         │                │                │
    ┌────▼────┐     ┌─────▼─────┐   ┌─────▼─────┐
    │   RLS   │     │ Triggers  │   │  Stored   │
    │ Policies│     │           │   │Procedures │
    └─────────┘     └───────────┘   └───────────┘
```

---

## 🔐 Security Architecture

### Row Level Security (RLS) Policies

**Pattern 1: Community-Based Access**

```sql
-- Posts visible only to community members
CREATE POLICY "view_community_posts" ON posts
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM community_members
    WHERE community_members.community_id = posts.community_id
    AND community_members.user_id = auth.uid()
  )
);
```

**Pattern 2: Owner-Only Modification**

```sql
-- Users can only update their own profile
CREATE POLICY "update_own_profile" ON users
FOR UPDATE USING (auth.uid() = id);
```

**Pattern 3: Premium Feature Gates**

```sql
-- Creating events requires premium
CREATE POLICY "premium_create_event" ON events
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.is_premium = true
  )
);
```

**Pattern 4: Age-Based Restrictions**

```sql
-- School Mode: Hide 18+ events for minors
CREATE POLICY "filter_adult_events" ON events
FOR SELECT USING (
  (is_18_plus = false) OR
  (is_18_plus = true AND EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND date_part('year', age(users.date_of_birth)) >= 18
  ))
);
```

---

## 🎨 UI Component Hierarchy

```
┌───────────────────────────────────────────┐
│        GradientBackground                  │
│  (LinearGradient wrapper)                 │
│  ┌─────────────────────────────────────┐ │
│  │         GlassCard                   │ │
│  │  (BlurView with glassmorphism)      │ │
│  │  ┌───────────────────────────────┐ │ │
│  │  │       Input                   │ │ │
│  │  │  (with icon, label, error)    │ │ │
│  │  └───────────────────────────────┘ │ │
│  │  ┌───────────────────────────────┐ │ │
│  │  │       Button                  │ │ │
│  │  │  (4 variants: primary, etc)   │ │ │
│  │  └───────────────────────────────┘ │ │
│  │  ┌───────────────────────────────┐ │ │
│  │  │       Avatar                  │ │ │
│  │  │  (with premium badge)         │ │ │
│  │  └───────────────────────────────┘ │ │
│  └─────────────────────────────────────┘ │
└───────────────────────────────────────────┘
```

**Component Variants**

- **Button**: `primary`, `secondary`, `outline`, `ghost`
- **Input**: With/without icon, label, error, secure entry
- **Avatar**: Premium badge, anonymous ID support, sizes
- **GlassCard**: Configurable blur intensity, opacity

---

## 🚀 Navigation Architecture

### Expo Router File-Based Navigation

```
app/
├── _layout.tsx (Root)
│   │
│   ├─► (auth)/ (Stack)
│   │   ├── welcome
│   │   ├── login
│   │   └── signup
│   │
│   ├─► onboarding (Modal)
│   │
│   └─► (app)/ (Stack, requires auth)
│       ├── communities
│       │
│       └─► (community)/ (Tabs)
│           ├── home (Feed)
│           ├── search (Search)
│           ├── create (Create)
│           ├── events (Events)
│           └── profile (Profile)
```

**Navigation Guards**

- Root `_layout.tsx`: Listens to auth state, redirects to `(auth)` or `(app)`
- `(app)/_layout.tsx`: Protected by auth, redirects to `(auth)` if not logged in
- `(community)/_layout.tsx`: Requires `currentCommunity` in store

---

## 📊 Data Models

### Core Entities

**User**

```typescript
interface User {
  id: string;
  email: string;
  full_name: string;
  anonymous_id: string;
  profile_pic_url?: string;
  date_of_birth: string;
  gender: "Male" | "Female" | "Other";
  city_id: number;
  college_id: number;
  bio?: string;
  is_premium: boolean;
  premium_expiry?: string;
  school_mode: boolean;
  points: number;
}
```

**Community**

```typescript
interface Community {
  id: number;
  city_id: number;
  college_id: number;
  name: string;
  description?: string;
  member_count: number;
  last_active?: string;
}
```

**Post**

```typescript
interface Post {
  id: number;
  user_id: string;
  community_id: number;
  is_anonymous: boolean;
  text_content?: string;
  media_url?: string;
  media_type: "image" | "video" | "none";
  likes_count: number;
  comments_count: number;
  created_at: string;
}
```

**Event**

```typescript
interface Event {
  id: number;
  community_id: number;
  creator_id: string;
  title: string;
  description?: string;
  event_date: string;
  location?: string;
  is_18_plus: boolean;
  interested_count: number;
  going_count: number;
}
```

---

## ⚡ Performance Optimizations

### Database Level

- ✅ Indexes on all foreign keys
- ✅ Optimized RLS policies with `EXISTS` subqueries
- ✅ Triggers for denormalized counts (likes_count, comments_count, member_count)
- ✅ Stored procedures for complex operations (award_points with premium multiplier)

### App Level

- ✅ Zustand for lightweight state management (no Redux overhead)
- ✅ AsyncStorage for auth persistence (offline support)
- ✅ NativeWind for compile-time Tailwind CSS (no runtime overhead)
- ✅ Expo Image for optimized image loading
- ✅ React Native Reanimated for native animations

### Future Optimizations (TODO)

- 🔨 Infinite scroll with pagination on feeds
- 🔨 Image compression before upload
- 🔨 Lazy loading for tab screens
- 🔨 Memoization of expensive components
- 🔨 Supabase Realtime subscriptions for chat

---

## 🧪 Testing Strategy (TODO)

### Unit Tests

```bash
npm install --save-dev jest @testing-library/react-native
```

- Test utility functions (formatDate, truncateText)
- Test Zustand store actions
- Test component rendering with different props

### Integration Tests

- Test auth flow (signup → onboarding → communities)
- Test post creation → feed display
- Test event response (interested/going)

### E2E Tests

```bash
npm install --save-dev detox
```

- Test complete user journey
- Test offline behavior
- Test deep linking

---

## 📦 Build & Deployment

### Development

```bash
npx expo start
```

### Production Build (Android)

```bash
eas build --platform android --profile production
```

### Production Build (iOS)

```bash
eas build --platform ios --profile production
```

### Web Build

```bash
npx expo export:web
```

---

## 🔧 Configuration Files

### Environment Variables (.env)

```bash
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### EAS Build (eas.json)

- **Development**: Debug builds for testing
- **Preview**: Internal distribution
- **Production**: Store-ready builds

### App Config (app.json)

- App name, slug, version
- iOS/Android icons, splash screens
- Permissions: camera, media library
- Orientation: portrait

---

## 🎯 Feature Implementation Status

| Feature          | Database | API | UI  | Status      |
| ---------------- | -------- | --- | --- | ----------- |
| Authentication   | ✅       | ✅  | ✅  | ✅ Complete |
| Onboarding       | ✅       | ✅  | ✅  | ✅ Complete |
| Communities      | ✅       | ✅  | ✅  | ✅ Complete |
| Posts (Feed)     | ✅       | ✅  | ✅  | ✅ Complete |
| Likes/Comments   | ✅       | ✅  | ✅  | ✅ Complete |
| Events           | ✅       | ✅  | ✅  | ✅ Complete |
| Search           | ✅       | ✅  | ✅  | ✅ Complete |
| Profile          | ✅       | ✅  | ✅  | ✅ Complete |
| Points System    | ✅       | ✅  | ✅  | ✅ Complete |
| Premium Features | ✅       | ✅  | ✅  | ✅ Complete |
| School Mode      | ✅       | ✅  | ✅  | ✅ Complete |
| Stories          | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Anonymous Chat   | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Private Chat     | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Crush Mode       | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Vibes Match      | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Polls            | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Notifications    | ✅       | ❌  | ❌  | 🔨 DB Ready |
| Payments         | ✅       | ❌  | ❌  | 🔨 DB Ready |

---

## 📚 Technology Stack Summary

| Layer          | Technology                | Purpose                     |
| -------------- | ------------------------- | --------------------------- |
| **Language**   | TypeScript 5.3            | Type safety                 |
| **Framework**  | React Native 0.74         | Mobile apps (iOS/Android)   |
| **Build Tool** | Expo SDK 51               | Development & build         |
| **Navigation** | Expo Router v3            | File-based routing          |
| **Styling**    | NativeWind v2             | Tailwind CSS for RN         |
| **State**      | Zustand 4.4               | Global state management     |
| **Backend**    | Supabase 2.39             | PostgreSQL + Auth + Storage |
| **Database**   | PostgreSQL 15             | Relational database         |
| **Auth**       | Supabase Auth             | Email/password auth         |
| **Storage**    | Supabase Storage          | Image/video uploads         |
| **Realtime**   | Supabase Realtime         | Chat subscriptions (TODO)   |
| **Animations** | Reanimated 3.10           | 60fps native animations     |
| **UI Effects** | Expo Blur 13.0            | Glassmorphism               |
| **Gradients**  | Expo Linear Gradient 13.0 | Pastel backgrounds          |
| **Date Utils** | date-fns 3.0              | Date formatting             |

---

## 🚦 Getting Started

1. **Prerequisites**

   ```bash
   node -v  # v18+ required
   npm -v   # v9+ required
   ```

2. **Install Dependencies**

   ```bash
   ./setup.sh  # macOS/Linux
   # OR
   setup.bat   # Windows
   ```

3. **Configure Supabase**

   - Create project at https://supabase.com
   - Copy `.env.example` → `.env`
   - Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - Deploy `supabase/schema.sql` in SQL Editor
   - Create Storage buckets: `profiles`, `posts`, `stories`

4. **Run Development Server**

   ```bash
   npx expo start
   ```

5. **Test on Device**
   - Scan QR code with Expo Go app (iOS/Android)
   - OR press `i` for iOS Simulator
   - OR press `a` for Android Emulator

---

## 📖 Further Reading

- [README.md](./README.md) - Project overview
- [QUICKSTART.md](./QUICKSTART.md) - 5-minute setup guide
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Complete deployment instructions
- [FEATURES_CHECKLIST.md](./FEATURES_CHECKLIST.md) - Implementation status
- [CONTRIBUTING.md](./CONTRIBUTING.md) - Development guidelines
- [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) - Comprehensive delivery document

---

## 🤝 Support

For questions or issues:

1. Check [QUICKSTART.md](./QUICKSTART.md) for common setup issues
2. Review [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment errors
3. Consult [FEATURES_CHECKLIST.md](./FEATURES_CHECKLIST.md) for feature status

---

**Built with ❤️ for college communities**
