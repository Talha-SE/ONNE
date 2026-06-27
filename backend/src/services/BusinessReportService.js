import { EmbedBuilder } from 'discord.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { SponsorLead } from '../models/SponsorLead.js';
import { SponsorCampaign } from '../models/SponsorCampaign.js';
import { CampaignDeliverable } from '../models/CampaignDeliverable.js';
import { BusinessLink } from '../models/BusinessLink.js';
import { BusinessReportSnapshot } from '../models/BusinessReportSnapshot.js';
import creatorBusinessAccessService, { createHttpError } from './CreatorBusinessAccessService.js';
import LinkAttributionService from './LinkAttributionService.js';
import PayoutLedgerService from './PayoutLedgerService.js';

const DEFAULT_BUSINESS_ENGINE_SETTINGS = {
  weeklyReportEnabled: true,
  weeklyReportDmUserId: null,
  weeklyReportDayOfWeek: 1, // Monday UTC
  weeklyReportHourUtc: 15,
  lastWeeklyReportSentAt: null,
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function safePercent(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return (numerator / denominator) * 100;
}

function ensureBusinessEngineShape(settings) {
  if (!settings.businessEngine) {
    settings.businessEngine = { ...DEFAULT_BUSINESS_ENGINE_SETTINGS };
    return settings.businessEngine;
  }

  const engine = settings.businessEngine;
  if (engine.weeklyReportEnabled === undefined) engine.weeklyReportEnabled = DEFAULT_BUSINESS_ENGINE_SETTINGS.weeklyReportEnabled;
  if (engine.weeklyReportDmUserId === undefined) engine.weeklyReportDmUserId = DEFAULT_BUSINESS_ENGINE_SETTINGS.weeklyReportDmUserId;
  if (!Number.isFinite(engine.weeklyReportDayOfWeek)) engine.weeklyReportDayOfWeek = DEFAULT_BUSINESS_ENGINE_SETTINGS.weeklyReportDayOfWeek;
  if (!Number.isFinite(engine.weeklyReportHourUtc)) engine.weeklyReportHourUtc = DEFAULT_BUSINESS_ENGINE_SETTINGS.weeklyReportHourUtc;
  if (engine.lastWeeklyReportSentAt === undefined) engine.lastWeeklyReportSentAt = DEFAULT_BUSINESS_ENGINE_SETTINGS.lastWeeklyReportSentAt;
  return engine;
}

function buildRecommendations(overview) {
  const tips = [];
  if (overview.kpis.renewalRiskCount > 0) {
    tips.push('Renewal risk detected. Send performance recap and lock next-month deliverables early.');
  }
  if (overview.kpis.overdueDeliverables > 0) {
    tips.push('Overdue deliverables found. Reassign owners and set due-date reminders today.');
  }
  if (overview.kpis.linkConversionRatePct < 5 && overview.kpis.totalClicks > 20) {
    tips.push('Low conversion rate. Test stronger CTA copy and campaign-specific landing links.');
  }
  if (overview.kpis.pipelineValueEstimate < 100) {
    tips.push('Pipeline value is low. Add outbound prospecting and referral intake this week.');
  }
  if (overview.kpis.dealsClosingThisWeek === 0) {
    tips.push('No deals closing soon. Push follow-ups for leads with next action overdue.');
  }
  if (tips.length === 0) {
    tips.push('Business engine looks healthy. Keep weekly reporting and deliverable proof discipline.');
  }
  return tips.slice(0, 5);
}

class BusinessReportService {
  async getSettingsForGuild(guildId) {
    let settings = await GuildSettings.findOne({ guildId });
    if (!settings) settings = new GuildSettings({ guildId });
    const businessEngine = ensureBusinessEngineShape(settings);
    settings.markModified('businessEngine');
    await settings.save();
    return { settings, businessEngine };
  }

  async updateReportSettings(guildId, updates = {}) {
    const { settings, businessEngine } = await this.getSettingsForGuild(guildId);

    if (updates.weeklyReportEnabled !== undefined) {
      businessEngine.weeklyReportEnabled = Boolean(updates.weeklyReportEnabled);
    }

    if (updates.weeklyReportDmUserId !== undefined) {
      const next = String(updates.weeklyReportDmUserId || '').trim();
      businessEngine.weeklyReportDmUserId = next || null;
    }

    if (updates.weeklyReportDayOfWeek !== undefined) {
      const parsed = Number(updates.weeklyReportDayOfWeek);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 6) {
        throw createHttpError(400, 'weeklyReportDayOfWeek must be between 0 and 6', 'INVALID_REPORT_DAY');
      }
      businessEngine.weeklyReportDayOfWeek = Math.floor(parsed);
    }

    if (updates.weeklyReportHourUtc !== undefined) {
      const parsed = Number(updates.weeklyReportHourUtc);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 23) {
        throw createHttpError(400, 'weeklyReportHourUtc must be between 0 and 23', 'INVALID_REPORT_HOUR');
      }
      businessEngine.weeklyReportHourUtc = Math.floor(parsed);
    }

    settings.markModified('businessEngine');
    await settings.save();
    return businessEngine;
  }

  async buildOverview(guildId, accessContext, now = new Date()) {
    const nextWeek = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));

    const [
      pipelineValueRaw,
      dealsClosingThisWeek,
      activeCampaigns,
      renewalRiskCount,
      dueDeliverables,
      overdueDeliverables,
      linksAggRaw,
      leadsUsedThisMonth,
      linksUsed,
      topLinks,
      payoutSummary,
      reportHistory,
    ] = await Promise.all([
      SponsorLead.aggregate([
        { $match: { guildId, stage: { $in: ['negotiating', 'active', 'renewal'] } } },
        { $group: { _id: null, total: { $sum: '$dealValueEstimate' } } },
      ]),
      SponsorLead.countDocuments({
        guildId,
        stage: { $in: ['contacted', 'negotiating', 'renewal'] },
        nextActionAt: { $gte: now, $lte: nextWeek },
      }),
      SponsorCampaign.countDocuments({ guildId, status: { $in: ['planning', 'active'] } }),
      SponsorCampaign.countDocuments({ guildId, status: { $in: ['planning', 'active'] }, renewalProbability: { $lt: 40 } }),
      CampaignDeliverable.countDocuments({
        guildId,
        status: { $in: ['pending', 'in_progress'] },
        dueAt: { $gte: now, $lte: nextWeek },
      }),
      CampaignDeliverable.countDocuments({
        guildId,
        status: { $in: ['pending', 'in_progress'] },
        dueAt: { $lt: now },
      }),
      BusinessLink.aggregate([
        { $match: { guildId } },
        {
          $group: {
            _id: null,
            clicksTotal: { $sum: '$clicksTotal' },
            manualConversions: { $sum: '$manualConversions' },
            estimatedRevenue: { $sum: '$estimatedRevenue' },
          },
        },
      ]),
      SponsorLead.countDocuments({ guildId, createdAt: { $gte: monthStart, $lte: now } }),
      BusinessLink.countDocuments({ guildId, isActive: true }),
      LinkAttributionService.getTopLinks(guildId, 5),
      PayoutLedgerService.getSummary(guildId),
      BusinessReportSnapshot.find({ guildId }).sort({ generatedAt: -1 }).limit(12).lean(),
    ]);

    const linksAgg = linksAggRaw?.[0] || {};
    const totalClicks = Number(linksAgg.clicksTotal || 0);
    const totalConversions = Number(linksAgg.manualConversions || 0);
    const conversionRate = safePercent(totalConversions, totalClicks);

    return {
      kpis: {
        pipelineValueEstimate: Number(pipelineValueRaw?.[0]?.total || 0),
        dealsClosingThisWeek: Number(dealsClosingThisWeek || 0),
        activeCampaigns: Number(activeCampaigns || 0),
        renewalRiskCount: Number(renewalRiskCount || 0),
        deliverablesDue: Number(dueDeliverables || 0),
        overdueDeliverables: Number(overdueDeliverables || 0),
        totalClicks,
        totalConversions,
        linkConversionRatePct: Number(conversionRate.toFixed(1)),
        estimatedRevenue: Number(linksAgg.estimatedRevenue || 0),
      },
      topLinks: topLinks.map((row) => ({
        id: row._id,
        code: row.code,
        ctaLabel: row.ctaLabel,
        clicksTotal: Number(row.clicksTotal || 0),
        manualConversions: Number(row.manualConversions || 0),
        estimatedRevenue: Number(row.estimatedRevenue || 0),
      })),
      payoutSummary,
      usage: {
        leadsUsedThisMonth,
        linksUsed,
        activeCampaignsUsed: Number(activeCampaigns || 0),
        limits: {
          leadsPerMonth: accessContext?.limits?.leadsPerMonth ?? null,
          links: accessContext?.limits?.links ?? null,
          activeCampaigns: accessContext?.limits?.activeCampaigns ?? null,
        },
      },
      reportHistory: reportHistory.map((row) => ({
        id: row._id,
        cadence: row.cadence,
        generatedAt: row.generatedAt,
        periodStart: row.periodStart,
        periodEnd: row.periodEnd,
        sentToUserId: row.sentToUserId,
        metrics: row.metrics || {},
      })),
    };
  }

  async generateReport(guildId, accessContext, now = new Date()) {
    const cadenceDays = Math.max(1, Number(accessContext?.limits?.reportCadenceDays || 7));
    const periodStart = new Date(now.getTime() - (cadenceDays * 24 * 60 * 60 * 1000));
    const periodEnd = now;

    const overview = await this.buildOverview(guildId, accessContext, now);
    const recommendations = buildRecommendations(overview);

    return {
      generatedAt: now.toISOString(),
      cadenceDays,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      kpis: overview.kpis,
      topLinks: overview.topLinks,
      payoutSummary: overview.payoutSummary,
      recommendations,
    };
  }

  buildReportEmbed(guild, report, tier) {
    const cadenceLabel = report.cadenceDays >= 30 ? 'Monthly' : 'Weekly';
    const renewalLabel = report.kpis.renewalRiskCount > 0 ? `${report.kpis.renewalRiskCount} at risk` : 'Healthy';

    return new EmbedBuilder()
      .setColor(report.kpis.overdueDeliverables > 0 ? 0xf59e0b : 0x10b981)
      .setTitle(`${cadenceLabel} Creator Business Report - ${guild.name}`)
      .setDescription(`Tier: **${String(tier || 'starter').toUpperCase()}**`)
      .addFields(
        {
          name: 'Revenue Ops',
          value: `Pipeline Value: **$${report.kpis.pipelineValueEstimate.toFixed(2)}**\nEstimated Revenue: **$${report.kpis.estimatedRevenue.toFixed(2)}**\nDeals Closing This Week: **${report.kpis.dealsClosingThisWeek}**`,
          inline: false,
        },
        {
          name: 'Campaign Delivery',
          value: `Active Campaigns: **${report.kpis.activeCampaigns}**\nDeliverables Due: **${report.kpis.deliverablesDue}**\nOverdue: **${report.kpis.overdueDeliverables}**`,
          inline: true,
        },
        {
          name: 'Attribution',
          value: `Clicks: **${report.kpis.totalClicks}**\nConversions: **${report.kpis.totalConversions}**\nConversion Rate: **${report.kpis.linkConversionRatePct}%**`,
          inline: true,
        },
        {
          name: 'Renewal Health',
          value: renewalLabel,
          inline: false,
        },
        {
          name: 'Suggested Actions',
          value: report.recommendations.map((line, index) => `${index + 1}. ${line}`).join('\n').slice(0, 1024),
          inline: false,
        }
      )
      .setFooter({ text: `Generated ${new Date(report.generatedAt).toUTCString()}` });
  }

  getCadenceMs(accessContext) {
    const days = Number(accessContext?.limits?.reportCadenceDays || 7);
    return Math.max(1, days) * 24 * 60 * 60 * 1000;
  }

  isDueThisHour(engineSettings, accessContext, now = new Date()) {
    if (!engineSettings.weeklyReportEnabled) return false;
    if (Number(now.getUTCDay()) !== Number(engineSettings.weeklyReportDayOfWeek)) return false;
    if (Number(now.getUTCHours()) !== Number(engineSettings.weeklyReportHourUtc)) return false;

    const cadenceMs = this.getCadenceMs(accessContext);
    const lastSent = engineSettings.lastWeeklyReportSentAt ? new Date(engineSettings.lastWeeklyReportSentAt) : null;
    if (!lastSent || !Number.isFinite(lastSent.getTime())) return true;
    return (now.getTime() - lastSent.getTime()) >= cadenceMs;
  }

  async ensureCadenceAllowed(engineSettings, accessContext, now = new Date()) {
    const lastSent = engineSettings.lastWeeklyReportSentAt ? new Date(engineSettings.lastWeeklyReportSentAt) : null;
    if (!lastSent || !Number.isFinite(lastSent.getTime())) return;

    const cadenceMs = this.getCadenceMs(accessContext);
    const elapsed = now.getTime() - lastSent.getTime();
    if (elapsed >= cadenceMs) return;

    const nextAllowedAt = new Date(lastSent.getTime() + cadenceMs);
    throw createHttpError(
      429,
      `Report cadence limit reached for ${accessContext.tier} plan.`,
      'REPORT_CADENCE_LIMIT',
      { nextAllowedAt: nextAllowedAt.toISOString() }
    );
  }

  async sendBusinessReportDM(client, guildId, options = {}) {
    if (!client) throw createHttpError(503, 'Discord client unavailable', 'CLIENT_UNAVAILABLE');

    const accessContext = await creatorBusinessAccessService.getGuildAccess(guildId);
    creatorBusinessAccessService.enforceReportAccess(accessContext);

    const { settings, businessEngine } = await this.getSettingsForGuild(guildId);
    if (!options.ignoreCadence) {
      await this.ensureCadenceAllowed(businessEngine, accessContext);
    }

    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) throw createHttpError(404, 'Guild not found', 'GUILD_NOT_FOUND');

    const report = await this.generateReport(guildId, accessContext);
    const embed = this.buildReportEmbed(guild, report, accessContext.tier);

    const preferredRecipientId = businessEngine.weeklyReportDmUserId || guild.ownerId || null;
    const fallbackRecipientId = options.requestedByUserId ? String(options.requestedByUserId) : null;
    const attempts = [preferredRecipientId, fallbackRecipientId].filter(Boolean);

    let deliveredUserId = null;
    let lastError = null;
    for (const userId of attempts) {
      try {
        const user = await client.users.fetch(userId);
        await user.send({ embeds: [embed] });
        deliveredUserId = userId;
        break;
      } catch (error) {
        lastError = error;
      }
    }

    if (!deliveredUserId) {
      throw createHttpError(500, lastError?.message || 'Could not deliver report DM', 'REPORT_DM_FAILED');
    }

    businessEngine.lastWeeklyReportSentAt = new Date();
    settings.markModified('businessEngine');
    await settings.save();

    const cadence = accessContext.limits.reportCadenceDays >= 30 ? 'monthly' : 'weekly';
    await BusinessReportSnapshot.create({
      guildId,
      cadence,
      periodStart: new Date(report.periodStart),
      periodEnd: new Date(report.periodEnd),
      generatedAt: new Date(report.generatedAt),
      sentToUserId: deliveredUserId,
      metrics: report.kpis,
      topLinks: report.topLinks,
      recommendations: report.recommendations,
    });

    return {
      sent: true,
      deliveredUserId,
      report,
      cadence,
      settings: {
        weeklyReportEnabled: businessEngine.weeklyReportEnabled,
        weeklyReportDmUserId: businessEngine.weeklyReportDmUserId,
        weeklyReportDayOfWeek: businessEngine.weeklyReportDayOfWeek,
        weeklyReportHourUtc: businessEngine.weeklyReportHourUtc,
        lastWeeklyReportSentAt: businessEngine.lastWeeklyReportSentAt,
      },
    };
  }

  async processDueReports(client) {
    if (!client) return;
    const now = new Date();

    const docs = await GuildSettings.find({
      $or: [
        { 'businessEngine.weeklyReportEnabled': { $exists: false } },
        { 'businessEngine.weeklyReportEnabled': true },
      ],
    }).select('guildId businessEngine billing usage premium');

    for (const doc of docs) {
      try {
        const businessEngine = ensureBusinessEngineShape(doc);
        doc.markModified('businessEngine');
        await doc.save();

        const accessContext = await creatorBusinessAccessService.getGuildAccess(doc.guildId);
        if (!accessContext.limits.allowReports) continue;
        if (!this.isDueThisHour(businessEngine, accessContext, now)) continue;

        await this.sendBusinessReportDM(client, doc.guildId, {
          ignoreCadence: false,
        });
      } catch (error) {
        console.error(`Business report scheduler failed for guild ${doc.guildId}:`, error?.message || error);
      }
    }
  }
}

export default new BusinessReportService();
