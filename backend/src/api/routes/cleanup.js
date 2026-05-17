import { Router } from 'express';
import { PermissionFlagsBits } from 'discord.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getClient } from '../../bot/index.js';
import { authenticateToken } from '../middleware/auth.js';
import { getGuildSettings, getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

const router = Router();

const DEFAULT_SETTINGS = {
  enabled: false,
  scope: 'selected',
  channels: [],
  targets: {
    userMessages: true,
    botMessages: false,
  },
  contentTypes: {
    text: true,
    images: true,
    polls: true,
    other: true,
  },
  excludedRoleIds: [],
  age: {
    value: 15,
    unit: 'minutes',
  },
  lastRunAt: null,
  lastDeletedCount: 0,
  lastError: null,
};

const checkGuildPermission = async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const member = await guild.members.fetch(req.user.id).catch(() => null);
    if (!member) {
      return res.status(403).json({ error: 'Missing permissions' });
    }

    const allowed =
      member.permissions.has(PermissionFlagsBits.ManageGuild) ||
      member.permissions.has(PermissionFlagsBits.Administrator);

    if (!allowed) {
      return res.status(403).json({ error: 'Missing permissions' });
    }

    req.guild = guild;
    next();
  } catch (error) {
    console.error('Cleanup permission check error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const sanitizeSettings = (input = {}, guild) => {
  const scope = input.scope === 'all' ? 'all' : 'selected';
  const channels = Array.isArray(input.channels) ? [...new Set(input.channels.map(String))] : [];

  const userMessages = input?.targets?.userMessages !== false;
  const botMessages = Boolean(input?.targets?.botMessages);

  if (!userMessages && !botMessages) {
    throw new Error('At least one message target must be enabled.');
  }

  const contentTypes = {
    text: input?.contentTypes?.text !== false,
    images: input?.contentTypes?.images !== false,
    polls: input?.contentTypes?.polls !== false,
    other: input?.contentTypes?.other !== false,
  };

  if (!contentTypes.text && !contentTypes.images && !contentTypes.polls && !contentTypes.other) {
    throw new Error('At least one content type must be enabled.');
  }

  const guildRoleIds = new Set(guild.roles.cache.map((role) => role.id));
  const excludedRoleIds = Array.isArray(input?.excludedRoleIds)
    ? [...new Set(input.excludedRoleIds.map(String))].filter((roleId) => guildRoleIds.has(roleId))
    : [];

  const unit = ['minutes', 'hours', 'days'].includes(input?.age?.unit) ? input.age.unit : 'minutes';
  const rawValue = Number(input?.age?.value);
  const value = Number.isFinite(rawValue) ? Math.floor(rawValue) : 15;

  const ageInMinutes = unit === 'minutes' ? value : unit === 'hours' ? value * 60 : value * 24 * 60;
  if (ageInMinutes < 15) {
    throw new Error('Minimum cleanup age is 15 minutes.');
  }

  return {
    enabled: Boolean(input.enabled),
    scope,
    channels: scope === 'all' ? [] : channels,
    targets: {
      userMessages,
      botMessages,
    },
    contentTypes,
    excludedRoleIds,
    age: {
      value,
      unit,
    },
  };
};

router.get('/:guildId', authenticateToken, checkGuildPermission, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await getGuildSettings(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      invalidateGuildSettings(guildId);
    }

    res.json(settings.cleanup || DEFAULT_SETTINGS);
  } catch (error) {
    console.error('Error fetching cleanup settings:', error);
    res.status(500).json({ error: 'Failed to fetch cleanup settings' });
  }
});

router.post('/:guildId', authenticateToken, checkGuildPermission, async (req, res) => {
  try {
    const { guildId } = req.params;
    const nextSettings = sanitizeSettings(req.body || {}, req.guild);

    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    settings.cleanup = {
      ...DEFAULT_SETTINGS,
      ...settings.cleanup,
      ...nextSettings,
      targets: {
        ...DEFAULT_SETTINGS.targets,
        ...(settings.cleanup?.targets || {}),
        ...nextSettings.targets,
      },
      contentTypes: {
        ...DEFAULT_SETTINGS.contentTypes,
        ...(settings.cleanup?.contentTypes || {}),
        ...(nextSettings.contentTypes || {}),
      },
      age: {
        ...DEFAULT_SETTINGS.age,
        ...(settings.cleanup?.age || {}),
        ...nextSettings.age,
      },
    };

    await settings.save();
    invalidateGuildSettings(guildId);
    res.json(settings.cleanup);
  } catch (error) {
    console.error('Error updating cleanup settings:', error);
    res.status(400).json({ error: error.message || 'Failed to update cleanup settings' });
  }
});

export default router;
