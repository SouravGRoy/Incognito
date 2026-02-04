# Contributing to CampusVerse

Thank you for your interest in contributing! This guide will help you get started.

## 🚀 Getting Started

1. Fork the repository
2. Clone your fork
3. Create a branch: `git checkout -b feature/amazing-feature`
4. Make your changes
5. Test thoroughly
6. Commit: `git commit -m 'Add amazing feature'`
7. Push: `git push origin feature/amazing-feature`
8. Open a Pull Request

## 📋 Development Guidelines

### Code Style

- Use TypeScript for type safety
- Follow existing naming conventions
- Use functional components with hooks
- Keep components under 300 lines
- Extract reusable logic to custom hooks

### File Structure

- Components in `src/components/`
- Screens in `app/`
- Business logic in `src/lib/` or `src/utils/`
- Types in `src/types/`
- Constants in `src/constants/`

### Commit Messages

- Use present tense: "Add feature" not "Added feature"
- Be descriptive: "Add anonymous chat expiry timer"
- Reference issues: "Fix #123: Login error"

### Testing

Before submitting PR:

- [ ] App builds without errors
- [ ] No TypeScript errors
- [ ] Feature works on iOS and Android
- [ ] No console warnings
- [ ] Follows existing UI patterns

## 🎯 Areas to Contribute

### High Priority

- [ ] Anonymous group chat implementation
- [ ] Private 1:1 chat with 24h timer
- [ ] Stories upload and viewing
- [ ] Dating-lite features (Crush Mode, Vibes Match)
- [ ] Push notifications
- [ ] Payment integration

### Medium Priority

- [ ] Edit profile functionality
- [ ] Event creation form
- [ ] Comment threads UI
- [ ] Share post functionality
- [ ] Poll creation and voting
- [ ] User search improvements

### Low Priority

- [ ] Dark mode
- [ ] Accessibility improvements
- [ ] Performance optimizations
- [ ] Offline support
- [ ] Animation enhancements
- [ ] Localization (i18n)

## 🐛 Bug Reports

### Before Reporting

- Search existing issues
- Test on latest version
- Verify it's not a Supabase/Expo issue

### Report Format

```
**Bug Description**
Clear description of the bug

**Steps to Reproduce**
1. Go to...
2. Click on...
3. See error

**Expected Behavior**
What should happen

**Actual Behavior**
What actually happens

**Environment**
- Device: iPhone 14 / Pixel 7
- OS: iOS 17 / Android 13
- App Version: 1.0.0
```

## 💡 Feature Requests

### Request Format

```
**Feature Description**
What feature you want

**Use Case**
Why it's needed

**Proposed Solution**
How it could work

**Alternatives**
Other approaches considered
```

## 🔧 Development Setup

### Prerequisites

- Node.js 18+
- Expo CLI
- Supabase account
- iOS Simulator or Android Emulator

### Local Setup

```bash
# Clone
git clone https://github.com/yourusername/campusverse.git

# Install
npm install

# Configure
cp .env.example .env
# Add your Supabase credentials

# Run
npx expo start
```

## 📝 Pull Request Process

1. **Update Documentation**: Update README if needed
2. **Test Thoroughly**: Test on both platforms
3. **Check TypeScript**: No type errors
4. **Format Code**: Consistent with project style
5. **Describe Changes**: Clear PR description
6. **Link Issues**: Reference related issues

### PR Template

```
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Tested on iOS
- [ ] Tested on Android
- [ ] Tested on Web
- [ ] No TypeScript errors

## Screenshots
(if UI changes)

## Related Issues
Closes #123
```

## 🎨 UI/UX Guidelines

### Design System

- Use existing components from `src/components/`
- Follow pastel color scheme
- Maintain glassmorphism style
- Use consistent spacing (SPACING constants)
- Round all corners (BORDER_RADIUS constants)

### Animations

- Keep animations subtle (200-300ms)
- Use `react-native-reanimated` for complex animations
- Test performance on lower-end devices

## 🔐 Security

### Never Commit

- API keys or secrets
- Supabase credentials
- Private keys or certificates
- User data or test accounts

### RLS Policies

When adding new tables:

1. Enable RLS: `ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;`
2. Add policies for SELECT, INSERT, UPDATE, DELETE
3. Test with authenticated and anonymous users

## 📚 Resources

- [Expo Documentation](https://docs.expo.dev)
- [Supabase Documentation](https://supabase.com/docs)
- [React Native Documentation](https://reactnative.dev)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)

## 🤝 Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Give constructive feedback
- Focus on the code, not the person
- Report inappropriate behavior

## 📧 Contact

- Issues: GitHub Issues
- Discussions: GitHub Discussions
- Email: support@campusverse.app (if applicable)

---

Thank you for contributing to CampusVerse! 🎓✨
