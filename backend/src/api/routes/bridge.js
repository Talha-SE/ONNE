import express from 'express';
import { PermissionFlagsBits } from 'discord.js';
import bridgeService, { BridgeServiceError } from '../../services/BridgeService.js';
import SchedulerService from '../../services/SchedulerService.js';
import { authenticateToken } from '../middleware/auth.js';
import { getClient } from '../../bot/index.js';
import { BRIDGE_AUDIENCE_SIZES, BRIDGE_CATEGORIES, BRIDGE_EVENT_LIMITS } from '../../config/bridge.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getFeatureAccess } from '../../services/planService.js';

const router = express.Router();

async function ensureGuildManagerAccess(req, guildId) {
  const normalizedGuildId = String(guildId || '').trim();

  if (!normalizedGuildId) {
    throw new BridgeServiceError('Guild ID is required.', 400, 'GUILD_ID_REQUIRED');
  }

  const userGuilds = req.user?.guilds || [];
  if (!userGuilds.includes(normalizedGuildId)) {
    throw new BridgeServiceError('You do not have access to this guild.', 403, 'GUILD_ACCESS_DENIED');
  }

  const client = getClient();
  if (!client) {
    throw new BridgeServiceError('Bot is not ready yet.', 503, 'BOT_NOT_READY');
  }

  const guild = client.guilds.cache.get(normalizedGuildId)
    || await client.guilds.fetch(normalizedGuildId).catch(() => null);
  if (!guild) {
    throw new BridgeServiceError('Bot is not in this server. Invite Saya first.', 400, 'BOT_NOT_IN_GUILD');
  }

  const member = await guild.members.fetch(req.user.id).catch(() => null);
  if (!member) {
    throw new BridgeServiceError('You are not a member of this server.', 403, 'MEMBER_NOT_FOUND');
  }

  const hasManage = member.permissions.has(PermissionFlagsBits.ManageGuild)
    || member.permissions.has(PermissionFlagsBits.Administrator);

  if (!hasManage) {
    throw new BridgeServiceError('You need Manage Server or Administrator permission.', 403, 'MANAGE_GUILD_REQUIRED');
  }

  return guild;
}

async function ensureBridgeFeatureAccess(guildId) {
  let settings = await GuildSettings.findOne({ guildId }).lean();
  if (!settings) {
    settings = new GuildSettings({ guildId });
    await settings.save();
  }

  const access = getFeatureAccess(settings, 'bridge');
  if (!access.allowed) {
    throw new BridgeServiceError('Cross-Server Bridge is locked for your current plan.', 403, 'FEATURE_LOCKED');
  }
}

function handleBridgeError(res, error) {
  if (error instanceof BridgeServiceError) {
    return res.status(error.status).json({
      error: error.message,
      code: error.code,
    });
  }

  console.error('Bridge API Error:', error);
  return res.status(500).json({
    error: 'Bridge request failed.',
    code: 'BRIDGE_INTERNAL_ERROR',
  });
}

router.get('/options', authenticateToken, async (req, res) => {
  res.json({
    categories: BRIDGE_CATEGORIES,
    audienceSizes: BRIDGE_AUDIENCE_SIZES,
    limits: BRIDGE_EVENT_LIMITS,
  });
});

router.get('/profile/:guildId', authenticateToken, async (req, res) => {
  try {
    const { guildId } = req.params;
    const guild = await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const profile = await bridgeService.getProfile(guildId);
    res.json({
      optedIn: !!profile,
      guild: {
        id: guild.id,
        name: guild.name,
      },
      profile,
    });
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.get('/state/:guildId', authenticateToken, async (req, res) => {
  try {
    const { guildId } = req.params;
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const state = await bridgeService.getGuildBridgeState(guildId);
    res.json(state);
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.get('/reputation/:guildId', authenticateToken, async (req, res) => {
  try {
    const { guildId } = req.params;
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const reputation = await bridgeService.getReputationReport(guildId);
    res.json(reputation);
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.post('/opt-in', authenticateToken, async (req, res) => {
  try {
    const { guildId, category, audienceSize, safetySettings, timezone, tags } = req.body || {};
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const profile = await bridgeService.optIn(guildId, {
      category,
      audienceSize,
      safetySettings,
      timezone,
      tags,
    });
    res.json(profile);
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.post('/events', authenticateToken, async (req, res) => {
  try {
    const { guildId, ...eventData } = req.body || {};
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const event = await bridgeService.createEvent(guildId, eventData);
    res.json(event);
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.post('/events/:eventId/join', authenticateToken, async (req, res) => {
  try {
    const { eventId } = req.params;
    const { guildId } = req.body || {};
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const event = await bridgeService.joinEvent(guildId, eventId);

    if (event.status === 'active') {
      const client = getClient();
      if (client) {
        const setup = await SchedulerService.activateGuildForLiveEvent(client, event, guildId);
        if (!setup.ok) {
          return res.status(200).json({
            event,
            warning: setup.error || 'Joined but bridge channel setup failed.',
          });
        }
      }
    }

    res.json({ event });
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.get('/events', authenticateToken, async (req, res) => {
  try {
    const { guildId, category } = req.query;
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const events = await bridgeService.getEvents(guildId, { category });
    res.json(events);
  } catch (error) {
    handleBridgeError(res, error);
  }
});

router.get('/matches', authenticateToken, async (req, res) => {
  try {
    const { guildId, category } = req.query;
    await ensureGuildManagerAccess(req, guildId);
    await ensureBridgeFeatureAccess(guildId);
    const matches = await bridgeService.findMatches(guildId, category);
    res.json(matches);
  } catch (error) {
    handleBridgeError(res, error);
  }
});

export default router;
