import { PermissionFlagsBits } from 'discord.js';
import { getClient } from '../../bot/index.js';

function resolveGuildId(req, source = 'params', key = 'guildId') {
  if (source === 'body') return req.body?.[key];
  if (source === 'query') return req.query?.[key];
  return req.params?.[key];
}

export function ensureGuildManagerAccess(options = {}) {
  const { source = 'params', key = 'guildId' } = options;

  return async (req, res, next) => {
    try {
      const guildId = String(resolveGuildId(req, source, key) || '').trim();
      if (!guildId) {
        return res.status(400).json({ error: 'Guild ID is required' });
      }

      const client = getClient();
      const guild = client?.guilds?.cache?.get(guildId) || await client?.guilds?.fetch(guildId).catch(() => null);

      if (!guild) {
        return res.status(404).json({ error: 'Guild not found' });
      }

      const member = await guild.members.fetch(req.user.id).catch(() => null);
      if (!member) {
        return res.status(403).json({ error: 'Missing permissions' });
      }

      const hasManagePermission =
        member.permissions.has(PermissionFlagsBits.ManageGuild) ||
        member.permissions.has(PermissionFlagsBits.Administrator);

      if (!hasManagePermission) {
        return res.status(403).json({ error: 'Missing permissions' });
      }

      req.guildId = guildId;
      req.guild = guild;
      next();
    } catch (error) {
      console.error('Guild access middleware error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}
