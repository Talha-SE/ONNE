import { Router } from 'express';
import { Backup } from '../../models/Backup.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { BackupService } from '../../services/BackupService.js';
import { BackupSchedulerService } from '../../services/BackupSchedulerService.js';
import { getClient } from '../../bot/index.js';
import { canConsumeBackup, consumeBackup, getPlanMeta } from '../../services/planService.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { getGuildSettings, getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

// Get all backups for a guild
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    // Use service method which handles Supabase/MongoDB switch
    const backups = await BackupService.getBackups(guildId);
    res.json(backups);
  } catch (error) {
    console.error('Error fetching backups:', error);
    res.status(500).json({ error: 'Failed to fetch backups' });
  }
});

// Get backup usage/plan limits for a guild
router.get('/:guildId/limits', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await getGuildSettings(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      invalidateGuildSettings(guildId);
    }

    const planMeta = getPlanMeta(settings);

    res.json({
      plan: planMeta.plan,
      usage: planMeta.usage,
      limits: planMeta.limits,
      pricingPath: '/pricing'
    });
  } catch (error) {
    console.error('Error fetching backup limits:', error);
    res.status(500).json({ error: 'Failed to fetch backup limits' });
  }
});

// Create a new backup
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { name, userId } = req.body; // userId passed from frontend (or decoded from token)
    
    // In a real app, get userId from req.user
    const finalUserId = userId || 'system';

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    let settings = await getGuildSettingsFull(guildId);
    if (!settings) settings = new GuildSettings({ guildId });

    const backupQuota = canConsumeBackup(settings, 1);
    if (!backupQuota.allowed) {
      return res.status(403).json({
        error: 'Backup limit reached for your current plan',
        code: 'BACKUP_LIMIT_REACHED',
        plan: backupQuota.plan,
        used: backupQuota.used,
        limit: backupQuota.limit,
        upgradePath: '/pricing'
      });
    }

    if (!guild) {
      return res.status(404).json({ error: 'Guild not found in bot cache' });
    }

    const backup = await BackupService.createBackup(guild, finalUserId, name);
    consumeBackup(settings, 1);
    await settings.save();
    invalidateGuildSettings(guildId);
    res.json(backup);
  } catch (error) {
    console.error('Error creating backup:', error);
    res.status(500).json({ error: 'Failed to create backup', details: error.message, stack: process.env.NODE_ENV === 'development' ? error.stack : undefined });
  }
});

// Get specific backup details (with data)
router.get('/:guildId/:backupId', ...gate, async (req, res) => {
  try {
    const { backupId } = req.params;
    const backup = await Backup.findById(backupId).select('+data').lean();
    if (!backup) return res.status(404).json({ error: 'Backup not found' });
    res.json(backup);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch backup details' });
  }
});

// Delete a backup
router.delete('/:guildId/:backupId', ...gate, async (req, res) => {
  try {
    const { backupId } = req.params;
    await BackupService.deleteBackup(backupId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete backup' });
  }
});

// Restore
router.post('/:guildId/restore/:backupId', ...gate, async (req, res) => {
    try {
        const { guildId, backupId } = req.params;
        const options = req.body; // { mode: 'full', clear: false, ... }

        const client = getClient();
        const guild = client.guilds.cache.get(guildId);

        if (!guild) {
            return res.status(404).json({ error: 'Guild not found in bot cache' });
        }

        const result = await BackupService.restoreBackup(guild, backupId, options);
        res.json(result);
    } catch (error) {
        console.error('Restore failed:', error);
        res.status(500).json({ error: 'Failed to restore backup: ' + error.message });
    }
});

// Schedule Routes
router.get('/:guildId/schedule', ...gate, async (req, res) => {
    try {
        const { guildId } = req.params;
        const schedule = await BackupSchedulerService.getSchedule(guildId);
        res.json(schedule);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch schedule' });
    }
});

router.post('/:guildId/schedule', ...gate, async (req, res) => {
    try {
        const { guildId } = req.params;
        const settings = req.body; // { enabled, frequency, autoOnBotUpdate }
        const schedule = await BackupSchedulerService.updateSchedule(guildId, settings);
        res.json(schedule);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update schedule' });
    }
});

export default router;
