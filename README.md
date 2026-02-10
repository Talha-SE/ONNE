# Onne Discord Bot

<div align="center">
  <h1>🤖 Onne</h1>
  <p><strong>Smart Discord Bot with AI-Powered Moderation & Analytics</strong></p>
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
  [![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
  [![Discord.js](https://img.shields.io/badge/discord.js-v14-blue)](https://discord.js.org/)
</div>

---

## ✨ Features

### 🎯 Core Features (MVP)
- **Welcome System** - Customizable welcome messages and automatic role assignment
- **Toxicity Detection** - AI-powered content moderation with detailed explanations
- **Server Analytics** - Track active users, message trends, and channel health
- **Backup & Recovery** - Secure server snapshots with Supabase cloud storage
- **Modern Dashboard** - Beautiful web interface for bot management

### 🛡️ Moderation
- Automatic toxic message detection and removal
- Detailed explanations sent to users
- Moderator notifications with context
- Configurable sensitivity levels

### 📊 Analytics
- Real-time server statistics
- Active user rankings
- Channel activity tracking
- Dead channel detection
- Message trend visualization

### 💾 Backup & Recovery
- Secure server snapshots
- Cloud storage via Supabase (PostgreSQL)
- Role, Channel, and Permission backups
- Emergency rollback system
- One-click restore capability

### 🌐 Web Dashboard
- Modern, responsive design
- Dark mode support
- Real-time data updates
- Easy configuration interface
- Mobile-friendly

## 🏗️ Project Structure

```
Onne/
├── backend/                 # Discord bot & API server
│   ├── src/
│   │   ├── api/            # REST API endpoints
│   │   ├── bot/            # Discord bot logic
│   │   │   ├── commands/   # Slash commands
│   │   │   ├── events/     # Event handlers
│   │   │   └── handlers/   # Command & event loaders
│   │   ├── config/         # Configuration
│   │   ├── models/         # MongoDB models
│   │   ├── services/       # Business logic
│   │   └── utils/          # Utilities
│   └── package.json
│
└── frontend/               # Next.js dashboard
    ├── src/
    │   ├── components/     # React components
    │   ├── pages/          # Next.js pages
    │   ├── styles/         # Global styles
    │   └── utils/          # API client & helpers
    └── package.json
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Discord Bot Token ([Create one here](https://discord.com/developers/applications))

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your credentials:
   ```env
   DISCORD_TOKEN=your_discord_bot_token
   DISCORD_CLIENT_ID=your_client_id
   MONGODB_URI=mongodb://localhost:27017/Onne
   SUPABASE_DB_URL=postgresql://postgres:[YOUR-PASSWORD]@db.project.supabase.co:5432/postgres
   PORT=3001
   ```

4. **Deploy slash commands:**
   ```bash
   node src/utils/deploy-commands.js
   ```

5. **Start the bot:**
   ```bash
   npm run dev      # Development
   npm start        # Production
   ```

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Edit `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3001
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```

5. **Open browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📦 Deployment

### Backend (Oracle Cloud / VPS)

1. **Install PM2:**
   ```bash
   npm install -g pm2
   ```

2. **Deploy and start:**
   ```bash
   cd backend
   npm install --production
   pm2 start src/index.js --name Onne
   pm2 save
   pm2 startup
   ```

3. **Setup Nginx reverse proxy:**
   ```nginx
   server {
       listen 80;
       server_name api.yourdomain.com;
       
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

### Frontend (Vercel)

1. **Push to GitHub**

2. **Import to Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Import your repository
   - Set root directory to `frontend`
   - Add environment variables
   - Deploy!

3. **Configure environment:**
   ```
   NEXT_PUBLIC_API_URL=https://api.yourdomain.com
   ```

## 🎮 Bot Commands

### `/setup` - Configure Bot Features
- `/setup welcome` - Configure welcome messages
- `/setup autorole` - Add automatic roles
- `/setup toxicity` - Configure toxicity detection

### `/stats` - View Server Statistics
View detailed analytics about your server

### `/help` - Get Help
Display all available commands and features

## 🛠️ Tech Stack

### Backend
- **Discord.js** - Discord API wrapper
- **Express** - REST API framework
- **MongoDB** - Primary Database (Metadata)
- **Supabase (PostgreSQL)** - Backup Storage
- **Mongoose** - ODM
- **Natural** - NLP processing
- **Sentiment** - Sentiment analysis
- **Bad-words** - Profanity filter

### Frontend
- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **TailwindCSS** - Styling
- **Framer Motion** - Animations
- **Recharts** - Data visualization
- **Lucide React** - Icons

## 📊 Dashboard Features

### Overview
- Real-time server statistics
- Message activity trends
- Top active users
- Channel health monitoring

### Settings
- Welcome message configuration
- Auto-role management
- Toxicity detection controls
- Sensitivity adjustment

### Backup Management
- Create manual snapshots
- View backup history
- Restore specific components
- Manage storage usage

### Analytics (Coming Soon)
- Detailed user analytics
- Message heatmaps
- Growth trends
- Export capabilities

## 🔒 Security

- Rate limiting on API endpoints
- Input validation and sanitization
- MongoDB injection prevention
- CORS configuration
- Helmet.js security headers

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 💖 Support

If you find this project helpful, please consider:
- ⭐ Starring the repository
- 🐛 Reporting bugs
- 💡 Suggesting new features
- 📖 Improving documentation

## 🔗 Links

- [Documentation](https://github.com/yourusername/Onne/wiki)
- [Discord Server](https://discord.gg/yourinvite)
- [Report Bug](https://github.com/yourusername/Onne/issues)
- [Request Feature](https://github.com/yourusername/Onne/issues)

---

<div align="center">
  Made with ❤️ for Discord communities
  <br>
  <sub>Onne © 2026</sub>
</div>

