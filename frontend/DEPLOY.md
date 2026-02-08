# Deployment Guide for Vercel

## Prerequisites
- GitHub account
- Vercel account (free tier is sufficient)
- Backend API deployed and accessible (e.g., Oracle Cloud)

## ⚠️ CRITICAL: Mixed Content Warning (HTTPS vs HTTP)
**Vercel deploys your frontend to HTTPS (secure).**
If your backend is **HTTP (insecure)** (e.g., `http://onne-server.duckdns.org:3001`), your browser will **BLOCK** requests to the backend with a "Mixed Content" error.

### ✅ The Solution: Use Certbot + Nginx
Since you are using Nginx, you can use **Certbot** (Let's Encrypt) to automatically enable HTTPS.

**You do NOT need to change your Node.js code to use HTTPS.** Your backend continues to listen on port 3001 (HTTP). Nginx handles the SSL and forwards traffic to your app.

---

## Prerequisite: Install Certbot on Backend Server
**Run these commands on your Oracle Cloud / VPS:**

### 0. ⚠️ CRITICAL: Verify Your IP Address
Your DuckDNS domain **MUST** point to your current Oracle Cloud IP.
1. Run this on your server: `curl -4 ifconfig.me`
2. Go to [DuckDNS.org](https://www.duckdns.org).
3. Ensure the IP for `onne-server` matches the output from Step 1.
   - **Current Reality:** Your Domain points to `103.169.64.229`.
   - **Your Server:** `140.238.64.40`.
   - **Fix:** Update DuckDNS to `140.238.64.40`.

### 1. ⚠️ CRITICAL: Open Firewall Ports (Oracle Cloud)
Oracle Cloud blocks ports 80 and 443 by default in **two places**. You must fix both.

**A. In Oracle Cloud Console (Website):**
1. Go to **Networking** -> **Virtual Cloud Networks**.
2. Click your VCN -> **Security Lists** -> **Default Security List**.
3. Click **Add Ingress Rules**.
4. Add:
   - Source: `0.0.0.0/0`
   - Protocol: `TCP`
   - Destination Port Range: `80, 443`
5. Click **Add Ingress Rules**.

**B. On the Server (Terminal):**
Run these exact commands to open the server's internal firewall:
```bash
# 1. Install persistent firewall tool (Fixes "command not found")
sudo apt install -y iptables-persistent

# 2. Open Ports (Force to TOP of list)
sudo iptables -I INPUT 1 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 1 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

### 2. Verify Nginx is Listening
Before running Certbot, make sure Nginx is actually running.
```bash
# Restart Nginx to be sure
sudo systemctl restart nginx

# Test locally
curl -I http://localhost
```
**If `curl` works:** Nginx is good.
**If Certbot still fails:** It is 100% the **Oracle Cloud Website Firewall** (Step 1A).

### 4. Troubleshooting "Connection Refused" (Critical)
If Certbot still says `Connection refused`, the issue is **not** your server software. It is one of three things. Run these checks:

**Check 1: Is your IP Address correct?**
Run this command on your server:
```bash
curl -4 ifconfig.me
```
- Compare the output with the IP in the Certbot error (`103.169.64.229`).
- **If they are different:** Your DuckDNS is wrong. Update DuckDNS to point to your **current** server IP.

**Check 2: Is Nginx listening to the outside world?**
Run this command:
```bash
sudo ss -tulpn | grep :80
```
- You should see `0.0.0.0:80` or `*:80`.
- **If you see `127.0.0.1:80`:** Nginx is only listening locally. Edit `/etc/nginx/sites-available/default` and change `listen 127.0.0.1:80;` to `listen 80;`.

**Check 3: The Oracle Cloud Website Firewall (Most Likely)**
If Checks 1 & 2 are pass, **you absolutely have not opened the ports on the Oracle Cloud Website.**
- The terminal commands (`iptables`) **cannot** fix this.
- Go to **Oracle Cloud Console** > **Virtual Cloud Networks** > **Security Lists**.
- You **MUST** see an Ingress Rule for Port 80 and 443.

---

## Steps for Frontend Deployment
    ```bash
    sudo apt update
    sudo apt install certbot python3-certbot-nginx
    ```

2.  **Obtain and Install SSL Certificate:**
    Run this command and follow the interactive prompts:
    ```bash
    sudo certbot --nginx -d onne-server.duckdns.org
    ```
    - Enter your email when asked.
    - Agree to terms (A).
    - **Crucial:** If asked to redirect HTTP traffic to HTTPS, choose **2 (Redirect)**. This ensures all traffic is secure.

3.  **Verify:**
    Visit `https://onne-server.duckdns.org` in your browser. You should see your API (or a response). The lock icon 🔒 should appear.

---

## Steps for Frontend Deployment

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

In Vercel project settings, add the following.
**NOTE:** Replace `:3001` with your actual backend port if different.

```
NEXT_PUBLIC_API_URL=http://onne-server.duckdns.org:3001
NEXT_PUBLIC_APP_NAME=Onne
NEXT_PUBLIC_APP_URL=https://your-vercel-project.vercel.app
```

**If you have SSL set up (Recommended):**
```
NEXT_PUBLIC_API_URL=https://onne-server.duckdns.org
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

## Troubleshooting

### API Connection Fails (Mixed Content)
- Open Browser Console (F12) -> Console.
- If you see `Blocked loading mixed active content "http://..."`, your frontend is HTTPS but backend is HTTP.
- **Fix:** Secure your backend with SSL/HTTPS.

### Build Fails
- Check build logs in Vercel dashboard
- Verify all dependencies are in package.json
- Ensure environment variables are set

### Hydration Errors
- Check for client-side only code in components
- Use dynamic imports for browser-only components
- Verify data fetching logic

## Performance Optimization

- Images are automatically optimized by Vercel
- Use Next.js Image component for best results
- Enable ISR (Incremental Static Regeneration) for dynamic pages
- Configure caching headers appropriately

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

### Nginx Management (Backend)

```bash
# Edit your specific config
sudo nano /etc/nginx/sites-available/onne-api

# Test configuration for errors
sudo nginx -t

# Restart Nginx to apply changes
sudo systemctl restart nginx
```
