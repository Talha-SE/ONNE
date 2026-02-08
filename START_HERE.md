# 🚀 Onne - Ready to Run!

## ✅ Setup Complete

Your Onne bot is **fully configured** and ready to run! All code is complete, dependencies are installed, and helper scripts are ready.

## ⚠️ What You Saw

When we tried to start the bot, it failed with:
```
❌ MongoDB connection error: connect ECONNREFUSED
```

**This is expected!** The bot tried to start but couldn't connect to MongoDB because it's not running yet.

## 🎯 4 Simple Steps to Run Your Bot

### Step 1: Get Mistral AI API Key (For Smart Moderation)

**🤖 AI-Powered Moderation with Mistral AI**

Onne uses Mistral AI's `mistral-small-latest` model for intelligent content moderation with:
- ✅ Context-aware toxicity detection
- ✅ Spam and harassment identification  
- ✅ AI-powered rewrite suggestions
- ✅ Friendly explanations to users
- ✅ Per-channel moderation styles

**Get Your Free API Key:**
1. Visit: https://console.mistral.ai
2. Sign up for a free account
3. Go to "API Keys" section
4. Create a new API key
5. Copy the key
6. Edit `backend\.env`:
   ```env
   MISTRAL_API_KEY=your_mistral_api_key_here
   MISTRAL_MODEL=mistral-small-latest
   ```

**Note:** Without Mistral AI, the bot will use basic fallback moderation. For best results, get a Mistral API key!

### Step 2: Setup MongoDB (Choose One)

**🌟 EASIEST: MongoDB Atlas (Free Cloud - Recommended)**
1. Visit: https://www.mongodb.com/cloud/atlas
2. Sign up for free account
3. Create a free cluster (takes 3-5 minutes)
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Edit `backend\.env`:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/Onne
   ```



### Step 2: Get Discord Bot Token

1. Visit: https://discord.com/developers/applications
2. Click "New Application" → Name it "Onne"
3. Go to "Bot" section:
   - Click "Add Bot"
   - Click "Reset Token" → **Copy the token**
   - ✅ Enable ALL Privileged Gateway Intents:
     - Presence Intent
     - Server Members Intent
     - Message Content Intent
4. Go to "OAuth2" section:
   - Copy your "Client ID"
5. Edit `backend\.env`:
   ```env
   DISCORD_TOKEN=paste_your_actual_token_here
   DISCORD_CLIENT_ID=paste_your_actual_client_id_here
   ```

### Step 4: Start Everything!

Open **TWO PowerShell terminals**:

**Terminal 1 - Backend:**
```powershell
cd "e:\VS CODE\Onne"
.\start-backend.ps1
```

**Terminal 2 - Dashboard:**
```powershell
cd "e:\VS CODE\Onne"
.\start-frontend.ps1
```

## ✨ Success Looks Like:

**Backend Terminal:**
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

**Frontend Terminal:**
```
ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

## 🎮 Using Your Bot

### 1. Invite Bot to Your Server

Use this URL (replace `YOUR_CLIENT_ID`):
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

### 2. Deploy Commands (First Time Only)

```powershell
cd "e:\VS CODE\Onne"
.\deploy-commands.ps1
```

Wait 1-2 minutes for Discord to register commands.

### 3. Try These Commands in Discord

**Setup Commands:**
- `/help` - See all available commands
- `/setup welcome #channel "Welcome {user}! 🎉"` - Setup welcome messages
- `/setup autorole @role` - Add auto-roles for new members
- `/setup toxicity enabled true #mod-log` - Enable toxicity detection
- `/stats` - View server analytics

**Moderation Commands (NEW with Mistral AI):**
- `/moderation setchannel #channel style:balanced type:general` - Configure per-channel moderation
- `/moderation viewchannel #channel` - View channel moderation settings
- `/moderation toggle #channel enabled:true` - Enable/disable moderation
- `/moderation list` - List all configured channels
- `/appeal "reason text"` - Appeal a moderation action
- `/reviewappeal appealid decision:approved notes:"notes"` - Review an appeal (moderators only)

**Moderation Styles:**
- **Lenient** - More relaxed, focuses on severe issues only
- **Balanced** - Standard moderation (default)
- **Strict** - Stricter enforcement, lower tolerance

**Channel Types:**
- General, Casual, Professional, Gaming, Support

### 4. Access Dashboard

Open: http://localhost:3000

The dashboard shows:
- 📊 Real-time server statistics
- 👥 Most active users
- 📈 Message activity charts
- ⚙️ Bot configuration
- 💀 Dead channel detection

## 🔧 Troubleshooting

### "Invalid Token" Error
- Double-check your token in `backend\.env`
- Make sure there are NO spaces or quotes around it
- Try resetting the token in Discord Developer Portal

### "Used disallowed intents" Error
- Go to Discord Developer Portal
- Bot section → Enable ALL Privileged Gateway Intents
- Save changes and restart bot

### Commands Not Showing
- Run `.\deploy-commands.ps1`
- Wait 1-2 minutes
- Try `/` in Discord
- If still not working, kick and re-invite the bot

### MongoDB Connection Failed
- **Using Atlas?** Check your connection string and password
- **Using Local?** Make sure `mongod` is running
- Check `MONGODB_URI` in `.env` has no typos

### Port Already in Use
- Close any other apps using port 3000 or 3001
- Or change `PORT=3001` in `backend\.env` to another port

## 📚 Full Features

Once running, Onne provides:

✅ **Welcome System**
- Custom welcome messages with variables
- Automatic role assignment
- New member tracking

✅ **Smart Auto-Moderation** (Powered by Mistral AI)
- Context-aware AI analysis of messages
- Human-friendly explanations of why content was flagged
- 3 AI-generated rewrite suggestions per flagged message
- Per-channel moderation styles (lenient/balanced/strict)
- Channel-type awareness (general/casual/professional/gaming/support)
- Appeals system for users to contest decisions
- Moderator review workflow for appeals
- Comprehensive logging with 90-day retention
- Dashboard analytics for moderation effectiveness
- Graceful fallback to basic detection if AI unavailable

✅ **Analytics**
- Active user rankings
- Message trends & charts
- Channel activity monitoring
- Dead channel detection
- Engagement metrics

✅ **Modern Dashboard**
- Real-time statistics
- Interactive charts
- Easy configuration
- Dark mode support
- Mobile-friendly

## 🎯 Quick Reference

**Helper Scripts:**
- `.\start-backend.ps1` - Start Discord bot
- `.\start-frontend.ps1` - Start dashboard
- `.\deploy-commands.ps1` - Register slash commands
- `.\install.ps1` - Reinstall dependencies

**URLs:**
- Dashboard: http://localhost:3000
- API: http://localhost:3001
- Health Check: http://localhost:3001/api/health

**Documentation:**
- `README.md` - Complete documentation
- `QUICKSTART.md` - This file
- `SETUP.md` - Detailed setup guide
- `backend\DEPLOY.md` - Production deployment
- `frontend\DEPLOY.md` - Vercel deployment

## 🚀 Next Steps

1. ✅ Get Mistral AI API key from https://console.mistral.ai
2. ✅ Install/configure MongoDB
3. ✅ Get Discord bot token
4. ✅ Update `backend\.env` with all keys
5. ✅ Run `.\start-backend.ps1`
6. ✅ Run `.\start-frontend.ps1`
7. ✅ Run `.\deploy-commands.ps1`
8. ✅ Invite bot to your server
9. ✅ Try commands and visit dashboard!

## 💡 Tips

- Keep both terminals open while using the bot
- Check backend terminal for errors and logs
- Visit dashboard to configure settings visually
- Use `/stats` to see your server's activity
- Check `backend\.env` if something isn't working

## 🎉 You're All Set!

Your Onne bot is complete and ready to run. Just set up MongoDB, add your Discord token, and start it up!

Need help? Check the other documentation files or the error messages in the terminal - they're usually very descriptive!

---

**Made with ❤️ | Onne © 2026**

