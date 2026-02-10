export const config = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/onne',
  },
  api: {
    port: process.env.PORT || 3001,
    frontendUrl: process.env.FRONTEND_URL || 'https://onne.brevios.com,http://localhost:3000',
  },
  bot: {
    toxicityThreshold: parseFloat(process.env.TOXICITY_THRESHOLD) || 0.7,
    deadChannelDays: parseInt(process.env.DEAD_CHANNEL_DAYS) || 30,
  },
  mistral: {
    apiKey: process.env.MISTRAL_API_KEY,
    model: process.env.MISTRAL_MODEL || 'mistral-small-latest',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@onne.com',
    password: process.env.ADMIN_PASSWORD || 'admin',
  },
  topgg: {
    token: process.env.TOPGG_TOKEN,
    webhookAuth: process.env.TOPGG_WEBHOOK_AUTH,
  },
  supabase: {
    connectionString: process.env.SUPABASE_DB_URL,
  }
};
