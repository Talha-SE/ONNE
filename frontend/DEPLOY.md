# Deployment Guide for Vercel

## Prerequisites
- GitHub account
- Vercel account (free tier is sufficient)
- Backend API deployed and accessible

## Steps

### 1. Push to GitHub
```bash
cd frontend
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/Onne-frontend.git
git push -u origin main
```

### 2. Import to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New Project"
3. Import your GitHub repository
4. Configure project:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend` (if monorepo) or `.` (if separate repo)
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`

### 3. Set Environment Variables

In Vercel project settings, add:

```
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_APP_NAME=Onne
NEXT_PUBLIC_APP_URL=https://Onne.vercel.app
```

### 4. Deploy

Click "Deploy" and wait for the build to complete.

### 5. Setup Custom Domain (Optional)

1. Go to Project Settings > Domains
2. Add your custom domain
3. Configure DNS according to Vercel's instructions

## Automatic Deployments

Vercel automatically deploys:
- **Production:** Commits to `main` branch
- **Preview:** Pull requests and other branches

## Environment Variables per Branch

You can set different environment variables for:
- Production
- Preview
- Development

## Monitoring

- View deployment logs in Vercel dashboard
- Check analytics and performance metrics
- Set up error tracking (optional: integrate Sentry)

## Troubleshooting

### Build Fails
- Check build logs in Vercel dashboard
- Verify all dependencies are in package.json
- Ensure environment variables are set

### API Connection Issues
- Verify NEXT_PUBLIC_API_URL is correct
- Check CORS settings in backend
- Ensure backend is running and accessible

### Hydration Errors
- Check for client-side only code in components
- Use dynamic imports for browser-only components
- Verify data fetching logic

## Performance Optimization

- Images are automatically optimized by Vercel
- Use Next.js Image component for best results
- Enable ISR (Incremental Static Regeneration) for dynamic pages
- Configure caching headers appropriately

## Security

- Never commit .env files
- Use Vercel environment variables
- Enable security headers in next.config.js
- Use Vercel's DDoS protection

## Useful Commands

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy from command line
vercel

# Deploy to production
vercel --prod

# View logs
vercel logs

# View environment variables
vercel env ls
```

