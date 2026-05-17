export const config = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
    enablePresences: process.env.DISCORD_ENABLE_PRESENCES === 'true',
    memberCacheLimit: parseInt(process.env.DISCORD_MEMBER_CACHE_LIMIT, 10) || 25,
    messageCacheMaxSize: parseInt(process.env.DISCORD_MESSAGE_CACHE_MAX_SIZE, 10) || 10,
    messageCacheLifetimeSeconds: parseInt(process.env.DISCORD_MESSAGE_CACHE_LIFETIME_SECONDS, 10) || 120,
    memberFetchThreshold: parseInt(process.env.DISCORD_MEMBER_FETCH_THRESHOLD, 10) || 1000,
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/onne',
  },
  api: {
    port: process.env.PORT || 3001,
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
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
    baseServerCount: parseInt(process.env.TOPGG_BASE_SERVER_COUNT, 10) || 19000,
    postIntervalMs: parseInt(process.env.TOPGG_POST_INTERVAL_MS, 10) || (30 * 60 * 1000),
  },
  supabase: {
    connectionString: process.env.SUPABASE_DB_URL,
  },
  search: {
    serperApiKey: process.env.SERPER_API_KEY,
  },
  redis: {
    url: process.env.REDIS_URL || '',
  },
};
