import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getEntitlementsSnapshot, getFeatureAccess, startFeatureTrial } from '../../services/planService.js';
import { getGuildSettings, getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

const router = Router();

router.get('/:guildId', authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), async (req, res) => {
  try {
    const { guildId } = req.params;
    const featureKey = String(req.query?.feature || '').trim();

    let settings = await getGuildSettings(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      invalidateGuildSettings(guildId);
    }

    if (featureKey) {
      const access = getFeatureAccess(settings, featureKey);
      return res.json({
        guildId,
        plan: settings.billing?.plan || 'free',
        feature: access,
      });
    }

    const snapshot = getEntitlementsSnapshot(settings);
    res.json({
      guildId,
      ...snapshot,
    });
  } catch (error) {
    console.error('Get entitlements error:', error);
    res.status(500).json({ error: 'Failed to fetch entitlements' });
  }
});

router.post('/:guildId/trial/start', authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), async (req, res) => {
  try {
    const { guildId } = req.params;
    const featureKey = String(req.body?.featureKey || '').trim();

    if (!featureKey) {
      return res.status(400).json({ error: 'featureKey is required' });
    }

    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    const result = startFeatureTrial(settings, featureKey, req.user?.id);
    if (!result.started) {
      if (result.reason === 'TRIAL_ALREADY_USED') {
        return res.status(409).json({ error: 'Trial already used', feature: result });
      }
      return res.status(400).json({ error: 'Trial cannot be started', feature: result });
    }

    await settings.save();
    invalidateGuildSettings(guildId);

    res.json({
      guildId,
      feature: result,
      plan: settings.billing?.plan || 'free',
    });
  } catch (error) {
    console.error('Start trial error:', error);
    res.status(500).json({ error: 'Failed to start trial' });
  }
});

export default router;
