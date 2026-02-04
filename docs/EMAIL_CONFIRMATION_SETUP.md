# Email Confirmation Setup Guide

## Overview

This guide explains how to configure Supabase email confirmation to work seamlessly with your app.

## Supabase Dashboard Configuration

### 1. Email Templates

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Email Templates**
3. Select **Confirm signup** template
4. Update the confirmation URL to:
   ```
   {{ .ConfirmationURL }}
   ```
   Or for custom redirect:
   ```
   {{ .SiteURL }}/auth/confirmed?token_hash={{ .TokenHash }}&type=signup
   ```

### 2. URL Configuration

1. Go to **Authentication** → **URL Configuration**
2. Set **Site URL** to one of:
   - For development: `campusverse://`
   - For production: `https://your-domain.com`
3. Add **Redirect URLs**:
   - `campusverse://auth/confirmed`
   - `campusverse://*` (wildcard for all app routes)
   - `https://your-domain.com/auth/confirmed` (if you have a web version)

### 3. Email Auth Settings

1. Go to **Authentication** → **Providers** → **Email**
2. Ensure the following settings:
   - ✅ **Enable Email provider**
   - ✅ **Confirm email** (this requires email verification)
   - ⚠️ **Secure email change** (optional, recommended)
   - ⚠️ **Double confirm email changes** (optional)

## App Configuration

### Deep Link Scheme

Your app is configured with the deep link scheme: `campusverse://`

This is set in:

- `app.json`: `"scheme": "campusverse"`
- Deep link handler in `app/_layout.tsx`

### Email Redirect Flow

1. User signs up → Email sent with verification link
2. User clicks link → Opens: `campusverse://auth/confirmed#access_token=...`
3. App handles deep link → Shows confirmation success screen
4. Auto-redirect to login after 3 seconds

## Testing Email Confirmation

### 1. Local Development

```bash
# Start the app
npm start

# In another terminal, test deep link
npx uri-scheme open "campusverse://auth/confirmed#access_token=test&refresh_token=test" --ios
```

### 2. Production Testing

1. Sign up with a real email
2. Check your inbox for verification email
3. Click the verification link
4. Should open the app and show success screen

## Common Issues & Solutions

### Issue: Link opens in browser instead of app

**Solution:**

- Make sure `scheme` is set in app.json
- Rebuild the app after adding the scheme
- On iOS: `npx expo prebuild --clean` then rebuild
- On Android: The scheme should work automatically

### Issue: 404 error after clicking email link

**Solution:**

- Check that redirect URL in Supabase matches: `campusverse://auth/confirmed`
- Verify URL Configuration in Supabase dashboard
- Clear Supabase cache and try again

### Issue: Email not arriving

**Solution:**

- Check spam folder
- Verify email provider settings in Supabase
- Check Supabase logs for email delivery errors
- For testing, use a real email provider (not temp emails)

### Issue: Token invalid or expired

**Solution:**

- Email links expire after a certain time (default: 1 hour)
- Request a new verification email
- Check Supabase Auth settings for token expiry time

## User Experience Flow

### Before Fix:

1. User signs up ❌
2. Email sent ✅
3. Clicks link → 404 error ❌
4. Returns to app → Still on signup page ❌
5. No indication of success ❌
6. User confused 😕

### After Fix:

1. User signs up ✅
2. Shows "Check Your Email" screen ✅
3. Receives email ✅
4. Clicks link → Opens app ✅
5. Shows "Email Verified!" screen ✅
6. Auto-redirects to login ✅
7. User can login successfully ✅

## Additional Notes

- The signup form now clears password fields after successful registration for security
- Users see clear instructions on what to do next
- "Didn't receive email?" option allows retrying
- Confirmation success page has auto-redirect with manual option
- All states are clearly communicated to the user

## Support

If issues persist:

1. Check Supabase dashboard logs
2. Enable debug logging in the app
3. Verify all URLs match exactly
4. Test with different email providers
