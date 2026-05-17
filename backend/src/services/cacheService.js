import Redis from 'ioredis';
import { GuildSettings } from '../models/GuildSettings.js';

const REDIS_URL = process.env.REDIS_URL || '';
const GUILD_SETTINGS_TTL = 30;
const GUILD_SETTINGS_PREFIX = 'guildSettings:';

let redis = null;
if (REDIS_URL) {
  redis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      return Math.min(times * 200, 3000);
    },
    lazyConnect: true,
  });
  redis.connect().catch(() => {
    redis = null;
  });
}

function isReady() {
  return redis && redis.status === 'ready';
}

export async function getGuildSettings(guildId) {
  if (!isReady()) {
    return GuildSettings.findOne({ guildId }).lean();
  }

  const cacheKey = GUILD_SETTINGS_PREFIX + guildId;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {}

  let settings = await GuildSettings.findOne({ guildId }).lean();
  if (settings) {
    redis.setex(cacheKey, GUILD_SETTINGS_TTL, JSON.stringify(settings)).catch(() => {});
  }
  return settings;
}

export async function setGuildSettings(guildId, settings) {
  if (!isReady()) return;
  const cacheKey = GUILD_SETTINGS_PREFIX + guildId;
  redis.setex(cacheKey, GUILD_SETTINGS_TTL, JSON.stringify(settings)).catch(() => {});
}

export async function invalidateGuildSettings(guildId) {
  if (!isReady()) return;
  const cacheKey = GUILD_SETTINGS_PREFIX + guildId;
  redis.del(cacheKey).catch(() => {});
}

export async function getGuildSettingsFull(guildId) {
  if (!isReady()) {
    return GuildSettings.findOne({ guildId });
  }

  const cacheKey = GUILD_SETTINGS_PREFIX + guildId;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      const plain = JSON.parse(cached);
      const doc = new GuildSettings(plain);
      doc._id = plain._id;
      return doc;
    }
  } catch {}

  const doc = await GuildSettings.findOne({ guildId });
  if (doc) {
    redis.setex(cacheKey, GUILD_SETTINGS_TTL, JSON.stringify(doc.toObject())).catch(() => {});
  }
  return doc;
}

export function getRedis() {
  return redis;
}
