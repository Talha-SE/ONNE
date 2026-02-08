# Onne Setup Instructions

## Important: Before Running

⚠️ **You must configure your Discord bot token before running!**

### Step 1: Create a Discord Bot

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name (e.g., "Onne")
3. Go to the "Bot" section
4. Click "Add Bot"
5. Under "Token", click "Reset Token" and copy it
6. Enable these Privileged Gateway Intents:
   - ✅ Presence Intent
   - ✅ Server Members Intent
   - ✅ Message Content Intent

### Step 2: Get Bot Credentials

1. **Bot Token**: From the Bot section (step 1.5 above)
2. **Client ID**: Go to "OAuth2" > "General" and copy "Client ID"

### Step 3: Configure Environment Variables

Edit `backend/.env` and add your credentials:

```env
DISCORD_TOKEN=your_actual_bot_token_here
DISCORD_CLIENT_ID=your_actual_client_id_here
```

### Step 4: Install MongoDB

**Option A: MongoDB Atlas (Recommended for beginners)**
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Get your connection string
4. Update `MONGODB_URI` in `.env`

**Option B: Local MongoDB**
```powershell
# Using Chocolatey
choco install mongodb

# Or download from mongodb.com
# Then start MongoDB:
mongod
```

### Step 5: Install Dependencies

```powershell
# Backend
cd backend
npm install

# Frontend (in new terminal)
cd frontend
npm install
```

### Step 6: Deploy Slash Commands

```powershell
cd backend
node src/utils/deploy-commands.js
```

### Step 7: Run the Bot

```powershell
# Backend terminal
cd backend
npm run dev

# Frontend terminal
cd frontend
npm run dev
```

### Step 8: Invite Bot to Your Server

Create an invite link:
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

Replace `YOUR_CLIENT_ID` with your actual client ID.

## 🎉 You're Done!

- Bot will start and connect to Discord
- Dashboard will be available at http://localhost:3000
- API will be running at http://localhost:3001

## Troubleshooting

### "Invalid Token" Error
- Double-check your token in `.env`
- Make sure there are no extra spaces
- Reset token in Discord Developer Portal if needed

### "Cannot connect to MongoDB"
- Ensure MongoDB is running
- Check your `MONGODB_URI` in `.env`

### Commands Not Showing Up
- Run `node src/utils/deploy-commands.js`
- Wait a few minutes for Discord to update
- Try kicking and re-inviting the bot

## Next Steps

1. Configure welcome messages: `/setup welcome`
2. Add auto-roles: `/setup autorole`
3. Enable toxicity detection: `/setup toxicity`
4. View statistics: `/stats`

