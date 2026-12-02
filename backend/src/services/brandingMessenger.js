import { PermissionsBitField } from 'discord.js';
import { GuildSettings } from '../models/GuildSettings.js';

const BRANDING_CACHE_TTL_MS = 30 * 1000;
const WEBHOOK_CACHE_TTL_MS = 5 * 60 * 1000;
const BRANDING_CACHE_MAX_ENTRIES = 250;
const WEBHOOK_CACHE_MAX_ENTRIES = 250;
const BRAND_WEBHOOK_NAME = 'Saya Branding';
const DEFAULT_Saya_COLOR = 0x5865f2;
const WEBHOOK_MAX_AVATAR_URL_LENGTH = 2048;
const WEBHOOK_MAX_USERNAME_LENGTH = 80;

const brandingCache = new Map();
const webhookCache = new Map();

function pruneCache(cache, ttlMs, maxEntries) {
  const now = Date.now();
  for (const [key, value] of cache) {
    if (!value?.ts || (now - value.ts) >= ttlMs) {
      cache.delete(key);
    }
  }

  if (cache.size <= maxEntries) return;
  const overBy = cache.size - maxEntries;
  let removed = 0;
  for (const key of cache.keys()) {
    cache.delete(key);
    removed += 1;
    if (removed >= overBy) break;
  }
}

function isHexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '').trim());
}

function hexToColorInt(value) {
  if (!isHexColor(value)) return null;
  return parseInt(String(value).slice(1), 16);
}

function isValidHttpUrl(value) {
  const str = String(value || '').trim();
  if (!str || str.length > WEBHOOK_MAX_AVATAR_URL_LENGTH) return false;
  return /^https?:\/\/\S+$/i.test(str);
}

function sanitizeWebhookUsername(value) {
  const text = String(value || '').trim();
  if (!text) return undefined;
  return text.slice(0, WEBHOOK_MAX_USERNAME_LENGTH);
}

function normalizeBranding(input = {}) {
  const brand = input?.branding && typeof input.branding === 'object' ? input.branding : input;
  return {
    enabled: Boolean(brand?.enabled),
    botDisplayName: String(brand?.botDisplayName || '').trim(),
    botAvatarUrl: String(brand?.botAvatarUrl || '').trim(),
    accentColor: isHexColor(brand?.accentColor) ? String(brand.accentColor).trim() : '',
    footerText: String(brand?.footerText || '').trim(),
  };
}

export function invalidateBrandingCache(guildId) {
  if (guildId) {
    brandingCache.delete(String(guildId));
  }
}

export async function getGuildBranding(guildId, settings = null) {
  const key = String(guildId || '');
  if (!key) return normalizeBranding({});

  if (settings) {
    return normalizeBranding(settings);
  }

  const cached = brandingCache.get(key);
  if (cached && (Date.now() - cached.ts) < BRANDING_CACHE_TTL_MS) {
    return cached.data;
  }

  const doc = await GuildSettings.findOne({ guildId: key }, 'branding').lean().catch(() => null);
  const data = normalizeBranding(doc?.branding || {});
  pruneCache(brandingCache, BRANDING_CACHE_TTL_MS, BRANDING_CACHE_MAX_ENTRIES);
  brandingCache.set(key, { ts: Date.now(), data });
  return data;
}

function toApiEmbed(embed) {
  if (!embed) return null;
  if (typeof embed.toJSON === 'function') return embed.toJSON();
  if (typeof embed === 'object') return { ...embed };
  return null;
}

function applyBrandingToEmbed(embed, branding) {
  const data = toApiEmbed(embed);
  if (!data || !branding?.enabled) return data || embed;

  const out = { ...data };

  const currentColor = typeof out.color === 'string'
    ? hexToColorInt(out.color)
    : (Number.isFinite(Number(out.color)) ? Number(out.color) : null);
  const colorIsUnset = out.color === undefined || out.color === null;
  const colorIsDefaultSaya = currentColor === DEFAULT_Saya_COLOR;
  if ((colorIsUnset || colorIsDefaultSaya) && branding.accentColor) {
    const colorInt = hexToColorInt(branding.accentColor);
    if (Number.isFinite(colorInt)) out.color = colorInt;
  }

  const footerText = out.footer?.text || '';
  const isDefaultFooter = /^powered by Saya/i.test(String(footerText).trim());
  if ((!footerText || isDefaultFooter) && branding.footerText) {
    out.footer = {
      ...(out.footer || {}),
      text: branding.footerText,
    };
  }

  const authorName = out.author?.name || '';
  const isDefaultAuthor = /^Saya\b/i.test(String(authorName).trim());
  if ((!authorName || isDefaultAuthor) && (branding.botDisplayName || branding.botAvatarUrl)) {
    const safeAuthorIcon = isValidHttpUrl(branding.botAvatarUrl)
      ? branding.botAvatarUrl
      : (isValidHttpUrl(out.author?.icon_url) ? out.author.icon_url : undefined);
    out.author = {
      ...(out.author || {}),
      name: branding.botDisplayName || authorName || 'Saya',
      ...(safeAuthorIcon ? { icon_url: safeAuthorIcon } : {}),
    };
  }

  return out;
}

export function applyBrandingToPayload(payload = {}, branding = {}) {
  const out = { ...payload };
  if (!Array.isArray(out.embeds) || out.embeds.length === 0) return out;

  out.embeds = out.embeds
    .map((embed) => applyBrandingToEmbed(embed, branding))
    .filter(Boolean);

  return out;
}

async function getWebhookForChannel(channel) {
  const baseChannel = channel?.isThread?.() ? channel.parent : channel;
  if (!baseChannel || !baseChannel.isTextBased?.() || typeof baseChannel.fetchWebhooks !== 'function') return null;

  const cacheKey = `${baseChannel.guild?.id || 'noguild'}:${baseChannel.id}`;
  const cached = webhookCache.get(cacheKey);
  if (cached && (Date.now() - cached.ts) < WEBHOOK_CACHE_TTL_MS) {
    return cached.webhook;
  }

  const me = baseChannel.guild?.members?.me || await baseChannel.guild?.members?.fetchMe?.().catch(() => null);
  const perms = baseChannel.permissionsFor?.(me || baseChannel.client?.user);
  if (!perms?.has(PermissionsBitField.Flags.ManageWebhooks)) return null;

  let webhook = null;
  const hooks = await baseChannel.fetchWebhooks().catch(() => null);
  if (hooks) {
    webhook = hooks.find((w) => w.owner?.id === baseChannel.client?.user?.id && w.name === BRAND_WEBHOOK_NAME)
      || hooks.find((w) => w.owner?.id === baseChannel.client?.user?.id);
  }

  if (!webhook) {
    webhook = await baseChannel.createWebhook({
      name: BRAND_WEBHOOK_NAME,
      reason: 'Saya per-guild branding output',
    }).catch(() => null);
  }

  if (webhook) {
    pruneCache(webhookCache, WEBHOOK_CACHE_TTL_MS, WEBHOOK_CACHE_MAX_ENTRIES);
    webhookCache.set(cacheKey, { ts: Date.now(), webhook });
  }

  return webhook;
}

export async function sendBrandedMessage(channel, payload = {}, options = {}) {
  if (!channel || !channel.isTextBased?.()) {
    throw new Error('Invalid text channel for branded message');
  }

  const guildId = options.guildId || channel.guildId || channel.guild?.id;
  const branding = await getGuildBranding(guildId, options.settings || null);
  const brandedPayload = applyBrandingToPayload(payload, branding);
  const hasComponents = Array.isArray(brandedPayload.components) && brandedPayload.components.length > 0;
  const allowWebhookWithComponents = options.allowWebhookWithComponents === true;
  const shouldTryWebhook = options.useWebhook !== false
    && branding.enabled
    && (branding.botDisplayName || branding.botAvatarUrl)
    && (!hasComponents || allowWebhookWithComponents);

  if (shouldTryWebhook) {
    const webhook = await getWebhookForChannel(channel);
    if (webhook) {
      const webhookPayload = {
        ...brandedPayload,
        username: sanitizeWebhookUsername(branding.botDisplayName) || 'Saya',
      };

      if (isValidHttpUrl(branding.botAvatarUrl)) {
        webhookPayload.avatarURL = branding.botAvatarUrl;
      }

      // Incoming webhooks are unreliable with bot-style message replies.
      if (webhookPayload.reply) {
        delete webhookPayload.reply;
      }

      if (channel.isThread?.()) {
        webhookPayload.threadId = channel.id;
      }

      try {
        return await webhook.send(webhookPayload);
      } catch (error) {
        console.warn('[Branding] Webhook send failed, falling back to channel.send:', error?.message || error);
      }
    }
  }

  return channel.send(brandedPayload);
}
