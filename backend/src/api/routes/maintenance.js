import { Router } from 'express';
import { getClient } from '../../bot/index.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { getGuildSettings, getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

// Get maintenance settings
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await getGuildSettings(guildId);
    
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      invalidateGuildSettings(guildId);
    }

    res.json(settings.maintenance || {
      autoScan: false,
      scanInterval: 24,
      autoArchive: false,
      autoDeleteRoles: false
    });
  } catch (error) {
    console.error('Error fetching maintenance settings:', error);
    res.status(500).json({ error: 'Failed to fetch maintenance settings' });
  }
});

// Update maintenance settings
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = req.body;

    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    settings.maintenance = {
      ...settings.maintenance,
      ...updates
    };

    await settings.save();
    invalidateGuildSettings(guildId);
    res.json(settings.maintenance);
  } catch (error) {
    console.error('Error updating maintenance settings:', error);
    res.status(500).json({ error: 'Failed to update maintenance settings' });
  }
});

// Get maintenance scan results
router.get('/:guildId/scan', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    // 1. Inactive Threads
    const inactiveThreads = [];
    const threads = await guild.channels.fetchActiveThreads();
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

    threads.threads.forEach(thread => {
      // Check if last message was older than 30 days (if available) or thread creation
      // Note: lastMessageId timestamp extraction is an approximation if message not cached
      const lastActivity = thread.lastMessageId 
        ? Number((BigInt(thread.lastMessageId) >> 22n) + 1420070400000n)
        : thread.createdTimestamp;

      if (lastActivity && lastActivity < thirtyDaysAgo) {
        inactiveThreads.push({
          id: thread.id,
          name: thread.name,
          parentId: thread.parentId,
          lastActivity: new Date(lastActivity),
          messageCount: thread.messageCount
        });
      }
    });

    // 2. Unused Roles
    const unusedRoles = [];
    guild.roles.cache.forEach(role => {
      if (role.members.size === 0 && !role.managed && role.name !== '@everyone') {
        unusedRoles.push({
          id: role.id,
          name: role.name,
          color: role.hexColor,
          createdTimestamp: role.createdTimestamp
        });
      }
    });

    // 3. Potential Spam Bots (Simple heuristic: Bots with no roles other than @everyone or integration roles)
    // Actually better: List all bots for review
    const bots = [];
    guild.members.cache.forEach(member => {
      if (member.user.bot) {
        bots.push({
          id: member.id,
          username: member.user.username,
          joinedAt: member.joinedAt,
          roles: member.roles.cache.size - 1 // Exclude @everyone
        });
      }
    });

    res.json({
      inactiveThreads,
      unusedRoles,
      bots,
      scannedAt: new Date()
    });

  } catch (error) {
    console.error('Maintenance scan error:', error);
    res.status(500).json({ error: 'Failed to scan server' });
  }
});

// Execute maintenance action
router.post('/:guildId/execute', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { action, targets } = req.body; // targets = array of IDs
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const results = {
      success: [],
      failed: []
    };

    if (action === 'archive_threads') {
      for (const threadId of targets) {
        try {
          const thread = await guild.channels.fetch(threadId);
          if (thread && thread.isThread()) {
            await thread.setArchived(true, 'Maintenance: Auto-archive inactive thread');
            results.success.push(threadId);
          }
        } catch (err) {
          results.failed.push({ id: threadId, error: err.message });
        }
      }
    } else if (action === 'delete_roles') {
      for (const roleId of targets) {
        try {
          const role = guild.roles.cache.get(roleId);
          if (role) {
            await role.delete('Maintenance: Clean unused roles');
            results.success.push(roleId);
          }
        } catch (err) {
          results.failed.push({ id: roleId, error: err.message });
        }
      }
    }

    res.json({ results });

  } catch (error) {
    console.error('Maintenance execution error:', error);
    res.status(500).json({ error: 'Failed to execute maintenance' });
  }
});

export default router;
