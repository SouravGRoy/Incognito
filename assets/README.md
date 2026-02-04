# 📦 Assets Placeholder

## Required Assets

The following image assets are referenced in the app configuration but need to be created:

### App Icons

- **icon.png** (1024x1024) - Main app icon
- **adaptive-icon.png** (1024x1024) - Android adaptive icon
- **splash.png** (1284x2778) - Splash screen
- **favicon.png** (48x48) - Web favicon

### How to Generate Assets

#### Option 1: Use Expo's Asset Generator

```bash
# Install asset generator
npm install -g @expo/generate-assets

# Generate from single image
npx expo-generate-assets icon.png
```

#### Option 2: Manual Creation

1. Create 1024x1024 PNG with:

   - CampusVerse logo
   - Pastel gradient background
   - Centered icon (book/graduation cap emoji)

2. Use online tools:
   - https://easyappicon.com
   - https://appicon.co
   - https://makeappicon.com

#### Option 3: Use Canva

1. Go to Canva.com
2. Create 1024x1024 design
3. Add gradient background (pink → lavender)
4. Add 🎓 emoji or custom logo
5. Export as PNG

### Temporary Solution

For development, the app will work without custom icons. Expo provides default placeholders.

### File Locations

Place generated files here:

```
assets/
  ├── icon.png
  ├── adaptive-icon.png
  ├── splash.png
  └── favicon.png
```

### Design Guidelines

- **Primary Color**: #C3B1E1 (Pastel Lavender)
- **Secondary Color**: #FFB3D9 (Pastel Pink)
- **Style**: Soft, rounded, friendly
- **Icon**: Simple, recognizable at small sizes
- **No text**: Icon should work without text

### Splash Screen Design

- Gradient background (pink → lavender → blue)
- Centered logo
- "CampusVerse" text below (optional)
- Loading indicator at bottom

---

For now, create a simple 1024x1024 PNG with:

1. Gradient background
2. White 🎓 emoji
3. "CV" text

Save as `assets/icon.png` and the app will work!
