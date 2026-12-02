export const config = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
    enablePresences: process.env.DISCORD_ENABLE_PRESENCES === 'true',
    enableMembersIntent: process.env.DISCORD_ENABLE_MEMBERS_INTENT === 'true',
    enableMessageContentIntent: process.env.DISCORD_ENABLE_MESSAGE_CONTENT_INTENT === 'true',
    memberCacheLimit: parseInt(process.env.DISCORD_MEMBER_CACHE_LIMIT, 10) || 25,
    messageCacheMaxSize: parseInt(process.env.DISCORD_MESSAGE_CACHE_MAX_SIZE, 10) || 10,
    messageCacheLifetimeSeconds: parseInt(process.env.DISCORD_MESSAGE_CACHE_LIFETIME_SECONDS, 10) || 120,
    memberFetchThreshold: parseInt(process.env.DISCORD_MEMBER_FETCH_THRESHOLD, 10) || 1000,
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/saya',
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
    model: process.env.MISTRAL_MODEL || 'mistral-small-2506',
  },
  jwt: {
    secret: process.env.JWT_SECRET || undefined,
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@Saya.com',
  },
  topgg: {
    token: process.env.TOPGG_TOKEN,
    webhookAuth: process.env.TOPGG_WEBHOOK_AUTH,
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

// ─── SECURITY: Validate required env vars at startup ────────────
const REQUIRED_IN_PROD = [
  { key: 'JWT_SECRET', value: config.jwt?.secret },
  { key: 'DISCORD_TOKEN', value: config.discord?.token },
  { key: 'MONGODB_URI', value: config.database?.uri || process.env.MONGODB_URI },
];

if (process.env.NODE_ENV === 'production') {
  for (const { key, value } of REQUIRED_IN_PROD) {
    if (!value || value === 'your-secret-key-change-in-production' || value === 'admin' || value === 'onne_jwt_secret_change_in_production') {
      throw new Error(`[SECURITY] Missing or default value for ${key}. Set it in .env before starting in production.`);
    }
  }
  console.log('✅ All required secrets validated');
}
