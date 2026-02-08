# 🚀 Quick Start Guide

Your Onne bot is ready! Follow these steps:

## ✅ Completed
- ✅ Backend dependencies installed
- ✅ Frontend dependencies installed  
- ✅ Project structure created
- ✅ Configuration files ready

## 📋 Next Steps

### 1. Create Discord Bot (5 minutes)

1. Visit https://discord.com/developers/applications
2. Click "New Application" → Name it "Onne"
3. Go to "Bot" section → Click "Add Bot"
4. Click "Reset Token" → Copy the token
5. Enable Privileged Gateway Intents:
   - ✅ Presence Intent
   - ✅ Server Members Intent
   - ✅ Message Content Intent
6. Go to "OAuth2" → Copy your "Client ID"

### 2. Configure Backend

Edit `backend\.env`:
```env
DISCORD_TOKEN=paste_your_token_here
DISCORD_CLIENT_ID=paste_your_client_id_here
```

### 3. Setup MongoDB

**Option A - MongoDB Atlas (Easiest):**
1. Visit https://www.mongodb.com/cloud/atlas
2. Create free account → Create cluster
3. Get connection string
4. Update `MONGODB_URI` in `backend\.env`

**Option B - Local MongoDB:**
```powershell
# Install via Chocolatey
choco install mongodb

# Start MongoDB
mongod
```

### 4. Deploy Slash Commands

```powershell
cd backend
node src/utils/deploy-commands.js
```

### 5. Start the Bot!

**Terminal 1 - Backend:**
```powershell
cd backend
npm run dev
```

You should see:
```
🚀 Starting Onne...
✅ Database connected
✅ Discord bot started
🤖 Logged in as Onne#1234
📊 Serving 0 servers
✅ API server started
🌐 API server listening on port 3001
🎉 Onne is fully operational!
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

Visit: http://localhost:3000

### 6. Invite Bot to Your Server

Use this link (replace YOUR_CLIENT_ID):
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

## 🎮 Using the Bot

Once invited, try these commands in your Discord server:

- `/help` - See all commands
- `/setup welcome` - Configure welcome messages
- `/setup autorole` - Add auto-roles
- `/setup toxicity` - Enable toxicity detection
- `/stats` - View server analytics

## 📊 Dashboard

Visit http://localhost:3000 to access:
- Real-time server statistics
- Active user rankings
- Channel activity monitoring
- Bot configuration interface

## 🐛 Troubleshooting

### "Used disallowed intents" Error
→ Enable all Privileged Gateway Intents in Discord Developer Portal

### "Invalid Token" Error
→ Double-check token in `.env`, ensure no extra spaces

### "Cannot connect to MongoDB"
→ Make sure MongoDB is running or check Atlas connection string

### Commands not appearing
→ Run `node src/utils/deploy-commands.js` again
→ Wait 1-2 minutes for Discord to update

## 📚 Need Help?

- Check `SETUP.md` for detailed instructions
- Review `README.md` for full documentation
- Check backend logs for error messages

## 🎉 You're All Set!

Once configured, your bot will:
- 👋 Welcome new members automatically
- 🛡️ Detect and moderate toxic content
- 📊 Track server analytics
- 🎯 Provide a beautiful dashboard

Enjoy your Onne bot! 🚀

