import { GuildSettings } from '../models/GuildSettings.js';
import { SponsorLead } from '../models/SponsorLead.js';
import { SponsorCampaign } from '../models/SponsorCampaign.js';
import { BusinessLink } from '../models/BusinessLink.js';
import { getFeatureAccess, getPlanMeta } from './planService.js';

export const BUSINESS_LIMITS = {
  free: {
    leadsPerMonth: 1,
    activeCampaigns: 0,
    links: 1,
    reportCadenceDays: null,
    allowReports: false,
    allowPayouts: false,
  },
  starter: {
    leadsPerMonth: 10,
    activeCampaigns: 3,
    links: 20,
    reportCadenceDays: 30,
    allowReports: true,
    allowPayouts: false,
  },
  growth: {
    leadsPerMonth: 100,
    activeCampaigns: 20,
    links: 200,
    reportCadenceDays: 7,
    allowReports: true,
    allowPayouts: true,
  },
  pro: {
    leadsPerMonth: null,
    activeCampaigns: null,
    links: null,
    reportCadenceDays: 7,
    allowReports: true,
    allowPayouts: true,
  },
};

function createHttpError(status, message, code = null, details = null) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.details = details;
  return error;
}

function resolveTier(plan, featureAccess) {
  if (!featureAccess?.allowed) return 'free';
  if (plan === 'free') return 'starter';
  if (plan === 'starter' || plan === 'growth' || plan === 'pro') return plan;
  return 'free';
}

function monthStartUtc(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
}

class CreatorBusinessAccessService {
  async getGuildAccess(guildId) {
    let settings = await GuildSettings.findOne({ guildId });
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
    }

    const planMeta = getPlanMeta(settings);
    const featureAccess = getFeatureAccess(settings, 'creator_business');
    const tier = resolveTier(planMeta.plan, featureAccess);
    const limits = BUSINESS_LIMITS[tier] || BUSINESS_LIMITS.free;

    return {
      settings,
      planMeta,
      featureAccess,
      tier,
      limits,
      isTrialActive: featureAccess.trialStatus === 'active',
      hasFullModuleAccess: featureAccess.allowed,
    };
  }

  async enforceLeadQuota(guildId, accessContext, now = new Date()) {
    const limit = accessContext?.limits?.leadsPerMonth;
    if (limit == null) return;

    const count = await SponsorLead.countDocuments({
      guildId,
      createdAt: { $gte: monthStartUtc(now), $lte: now },
    });

    if (count >= limit) {
      throw createHttpError(
        403,
        `Lead quota reached for ${accessContext.tier} plan.`,
        'LEAD_LIMIT_REACHED',
        { limit, used: count }
      );
    }
  }

  async enforceCampaignQuota(guildId, accessContext) {
    const limit = accessContext?.limits?.activeCampaigns;
    if (limit == null) return;

    const activeCount = await SponsorCampaign.countDocuments({
      guildId,
      status: { $in: ['planning', 'active'] },
    });

    if (activeCount >= limit) {
      throw createHttpError(
        403,
        `Active campaign quota reached for ${accessContext.tier} plan.`,
        'CAMPAIGN_LIMIT_REACHED',
        { limit, used: activeCount }
      );
    }
  }

  async enforceLinkQuota(guildId, accessContext) {
    const limit = accessContext?.limits?.links;
    if (limit == null) return;

    const activeLinks = await BusinessLink.countDocuments({
      guildId,
      isActive: true,
    });

    if (activeLinks >= limit) {
      throw createHttpError(
        403,
        `Active link quota reached for ${accessContext.tier} plan.`,
        'LINK_LIMIT_REACHED',
        { limit, used: activeLinks }
      );
    }
  }

  enforcePayoutAccess(accessContext) {
    if (accessContext?.limits?.allowPayouts) return;
    throw createHttpError(
      403,
      'Payout ledger is available on Growth and Pro plans.',
      'PAYOUTS_LOCKED',
      {
        tier: accessContext?.tier || 'free',
      }
    );
  }

  enforceReportAccess(accessContext) {
    if (accessContext?.limits?.allowReports) return;
    throw createHttpError(
      403,
      'Business reports are available on Starter and above.',
      'REPORTS_LOCKED',
      {
        tier: accessContext?.tier || 'free',
      }
    );
  }
}

export default new CreatorBusinessAccessService();
export { createHttpError };
