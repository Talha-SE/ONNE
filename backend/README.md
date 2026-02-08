# Onne Backend

Discord bot backend with management features and API endpoints.

## Features

- 🎯 Welcome messages & auto-roles
- 🛡️ Toxicity detection with explanations
- 📊 Active users & dead channel tracking
- 🔌 REST API for dashboard

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your Discord bot token and MongoDB URI
```

3. Start the bot:
```bash
npm run dev  # Development mode
npm start    # Production mode
```

## Environment Variables

See `.env.example` for required configuration.

## Deployment

This backend is designed to be deployed on Oracle Cloud or any VPS:

1. Clone repository
2. Install dependencies
3. Set environment variables
4. Run with PM2 or systemd
5. Use nginx as reverse proxy for API endpoints

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/guilds/:guildId/stats` - Server statistics
- `GET /api/guilds/:guildId/channels` - Channel activity
- `POST /api/guilds/:guildId/settings` - Update server settings
