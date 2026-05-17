import { Router } from 'express';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getPlanMeta } from '../../services/planService.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { getGuildSettings, getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

// Get translation settings
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await getGuildSettings(guildId);
    
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      invalidateGuildSettings(guildId);
    }

    const translationSettings = settings.moderation?.translation || {
      enabled: false,
      targetLanguages: ['English'],
      model: 'small',
      channels: [],
      scope: 'selected'
    };

    const planMeta = getPlanMeta(settings);
    res.json({
      ...translationSettings,
      _meta: {
        plan: planMeta.plan,
        usage: planMeta.usage,
        limits: planMeta.limits,
        pricingPath: '/pricing',
      }
    });
  } catch (error) {
    console.error('Error fetching translation settings:', error);
    res.status(500).json({ error: 'Failed to fetch translation settings' });
  }
});

// Update translation settings
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = req.body;

    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    // Ensure moderation object exists
    if (!settings.moderation) {
      settings.moderation = {};
    }

    // Helper to ensure unique array items
    const uniqueArray = (arr) => [...new Set(arr)];

    // Update translation fields
    settings.moderation.translation = {
      enabled: updates.enabled ?? settings.moderation.translation?.enabled ?? false,
      targetLanguages: uniqueArray(updates.targetLanguages ?? (updates.targetLanguage ? [updates.targetLanguage] : settings.moderation.translation?.targetLanguages) ?? ['English']),
      model: updates.model ?? settings.moderation.translation?.model ?? 'small',
      channels: uniqueArray(updates.channels ?? settings.moderation.translation?.channels ?? []),
      scope: updates.scope ?? settings.moderation.translation?.scope ?? 'selected'
    };

    await settings.save();
    invalidateGuildSettings(guildId);
    res.json(settings.moderation.translation);
  } catch (error) {
    console.error('Error updating translation settings:', error);
    res.status(500).json({ error: 'Failed to update translation settings' });
  }
});

export default router;
