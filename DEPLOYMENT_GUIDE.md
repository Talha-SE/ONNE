# Full Deployment Guide: Oracle Cloud & Vercel

This guide covers everything from renaming your server to deploying the full stack.

---

## 🛑 PART 1: PRE-DEPLOYMENT (Server Renaming)

**User Question:** *"Can I change `ubuntu@air-translator` to `@brevios`? Will it affect my files?"*

**Answer:** Yes, you can safely change the hostname. **It will NOT delete or affect any of your files.** It only changes the system's name label.

### 📝 Steps to Rename Server to `brevios`

Run these commands one by one on your Oracle server:

1.  **Set the new hostname:**
    ```bash
    sudo hostnamectl set-hostname brevios
    ```

2.  **Update the hosts file:**
    Open the hosts file:
    ```bash
    sudo nano /etc/hosts
    ```
    Find the line that says `127.0.0.1 localhost` or similar. Add `brevios` to the end of that line, or replace the old name (`air-translator`) with `brevios`.
    *Example:* `127.0.0.1 localhost brevios`
    *Press `Ctrl+O` then `Enter` to save, and `Ctrl+X` to exit.*

3.  **Apply changes:**
    Reboot the server to see the change fully apply (optional but recommended):
    ```bash
    sudo reboot
    ```
    *After logging back in, your prompt should look like: `ubuntu@brevios:~$`*

---

## ☁️ PART 2: BACKEND DEPLOYMENT (Oracle Cloud)

### 1. Essentials Installation
Update system and install Node.js, PM2, and Git.

```bash
# Update System
sudo apt update && sudo apt upgrade -y

# Install Node.js 20 (LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 (Process Manager)
sudo npm install -g pm2

# Install Nginx (Web Server)
sudo apt install nginx -y

# Install Git
sudo apt install git -y
```

### 2. Database Setup (MongoDB)
*If you are using MongoDB Atlas (Cloud), skip this step. If you want a local database:*

```bash
# Import public key
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | \
   sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg \
   --dearmor

# Create list file
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Install MongoDB
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 3. Clone & Setup Backend
Assuming your code is on GitHub.

```bash
# Clone repository (replace with your actual repo URL)
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME/backend

# Install dependencies
npm install --production

# Configure Environment Variables
# Create a .env file
nano .env
```

**Paste your environment variables into the nano editor:**
```env
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_client_id
DISCORD_CLIENT_SECRET=your_client_secret
MONGODB_URI=mongodb://localhost:27017/onne
PORT=3001
FRONTEND_URL=https://your-frontend-domain.vercel.app
JWT_SECRET=super_secret_key
ADMIN_EMAIL=admin@onne.com
ADMIN_PASSWORD=your_secure_password
TOPGG_TOKEN=your_topgg_token
```
*Press `Ctrl+O` -> `Enter` -> `Ctrl+X` to save and exit.*

### 4. Start Backend with PM2
```bash
# Register slash commands first
node src/utils/deploy-commands.js

# Start the app
pm2 start src/index.js --name "onne-backend"

# Save list so it restarts on reboot
pm2 save
pm2 startup
```

### 5. Configure Nginx (Reverse Proxy)
Make your API accessible via HTTP/HTTPS.

```bash
# Create config file
sudo nano /etc/nginx/sites-available/onne-api
```

**Paste this configuration:**
```nginx
server {
    listen 80;
    server_name api.yourdomain.com; # 👈 REPLACE with your actual domain/IP

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Activate & Restart Nginx:**
```bash
sudo ln -s /etc/nginx/sites-available/onne-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 🚀 PART 3: FRONTEND DEPLOYMENT (Vercel)

Vercel is the easiest way to host Next.js apps.

### 1. Import Project
1.  Go to [Vercel Dashboard](https://vercel.com/dashboard).
2.  Click **"Add New..."** -> **"Project"**.
3.  Connect your GitHub account.
4.  Select your repository (`SERVERIQ` or `onne`).

### 2. Configure Project Settings
Vercel will detect it's a Next.js app, but we need to tell it where the frontend is.

*   **Framework Preset:** Next.js
*   **Root Directory:** Click "Edit" and select `frontend` (since your repo has both backend/frontend folders).

### 3. Environment Variables
Click **"Environment Variables"** and add these:

| Key | Value |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://YOUR_ORACLE_IP` or `https://api.yourdomain.com` |
| `NEXT_PUBLIC_APP_NAME` | `ONNE` |
| `NEXT_PUBLIC_APP_URL` | `https://your-vercel-project.vercel.app` (You get this after deploy) |

### 4. Deploy
Click **"Deploy"**. Vercel will build your site and give you a URL.

---

## 🔄 PART 4: UPDATING CODE

### Updating Backend (Oracle)
When you push changes to GitHub:
```bash
cd ~/YOUR_REPO_NAME/backend
git pull
npm install # Only if you added new packages
pm2 restart onne-backend
```

### Updating Frontend (Vercel)
Vercel automatically redeploys when you push to GitHub! No action needed.
