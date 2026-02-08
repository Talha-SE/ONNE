# Discord OAuth Setup Guide

## Current Configuration
- **Client ID**: 1469661728190234736
- **Redirect URI (Development)**: http://localhost:3000/login
- **Scopes**: identify, guilds

## Setup Steps

### 1. Configure Discord Developer Portal

1. Visit: https://discord.com/developers/applications/1469661728190234736/oauth2/general
2. Under **Redirects** section, add:
   ```
   http://localhost:3000/login
   ```
3. Click **Save Changes**

### 2. Test OAuth Flow

1. Make sure backend is running: `http://localhost:3001`
2. Make sure frontend is running: `http://localhost:3000`
3. Visit: `http://localhost:3000/login`
4. Click "Sign in with Discord"
5. Authorize the application
6. You should be redirected back to dashboard

## Production Deployment

When deploying to production, you'll need to:

### Frontend (Vercel)
1. Add redirect URI in Discord Portal: `https://your-domain.vercel.app/login`
2. Update environment variables in Vercel:
   - `NEXT_PUBLIC_API_URL=https://your-backend-url.com`

### Backend (Oracle)
1. Update `.env` file:
   ```
   FRONTEND_URL=https://your-domain.vercel.app
   API_URL=https://your-backend-url.com
   ```
2. Add production redirect URI in code

### Update Auth Configuration

Edit `backend/src/api/routes/auth.js` line 30:
```javascript
redirect_uri: process.env.FRONTEND_URL + '/login',
```

Edit `frontend/src/pages/login.tsx` line 50:
```javascript
const redirectUri = encodeURIComponent(process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000/login');
```

## Troubleshooting

### "Invalid OAuth2 redirect_uri" Error
- ✓ Verify redirect URI is exactly: `http://localhost:3000/login` (no trailing slash)
- ✓ Check you clicked "Save Changes" in Discord Portal
- ✓ Clear browser cache and try again

### "Failed to get access token" Error
- ✓ Verify CLIENT_SECRET in `.env` is correct
- ✓ Check backend console for detailed error messages

### Login redirects but no user data
- ✓ Check browser console for errors
- ✓ Verify JWT_SECRET is set in backend `.env`
- ✓ Check backend is accessible at `http://localhost:3001`
