import { GuildSettings } from '../../models/GuildSettings.js';
import { getFeatureAccess } from '../../services/planService.js';
import { getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

function resolveGuildId(req, source = 'params', key = 'guildId') {
  if (source === 'body') return req.body?.[key];
  if (source === 'query') return req.query?.[key];
  return req.params?.[key];
}

export function requireFeature(featureKey, options = {}) {
  const { source = 'params', key = 'guildId' } = options;

  return async (req, res, next) => {
    try {
      const guildId = String(resolveGuildId(req, source, key) || '').trim();
      if (!guildId) {
        return res.status(400).json({ error: 'Guild ID is required' });
      }

      let settings = await getGuildSettingsFull(guildId);
      if (!settings) {
        settings = new GuildSettings({ guildId });
        await settings.save();
        invalidateGuildSettings(guildId);
      }

      const access = getFeatureAccess(settings, featureKey);
      if (!access.allowed) {
        return res.status(403).json({
          code: 'FEATURE_LOCKED',
          error: 'Feature locked for current plan',
          featureKey,
          requiredPlan: access.requiredPlan,
          allowedPlans: access.allowedPlans,
          trialStatus: access.trialStatus,
          trialExpiresAt: access.trialExpiresAt,
          pricingPath: '/pricing',
        });
      }

      req.guildSettings = settings;
      req.featureAccess = access;
      next();
    } catch (error) {
      console.error('Feature access middleware error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}
