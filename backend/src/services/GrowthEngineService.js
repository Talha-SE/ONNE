import { EmbedBuilder } from 'discord.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { MessageLog } from '../models/MessageLog.js';

const DEFAULT_GROWTH_ENGINE_SETTINGS = {
  weeklyHealthReportEnabled: false,
  weeklyReportDmUserId: null,
  weeklyReportDayOfWeek: 1, // Monday (UTC)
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

function percentChange(current, previous) {
  if (!previous || previous <= 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

function toIso(value) {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString();
}

function ensureGrowthEngineShape(settings) {
  if (!settings.growthEngine) {
    settings.growthEngine = { ...DEFAULT_GROWTH_ENGINE_SETTINGS };
    return settings.growthEngine;
  }

  const next = settings.growthEngine;
  if (next.weeklyHealthReportEnabled === undefined) next.weeklyHealthReportEnabled = DEFAULT_GROWTH_ENGINE_SETTINGS.weeklyHealthReportEnabled;
  if (next.weeklyReportDmUserId === undefined) next.weeklyReportDmUserId = DEFAULT_GROWTH_ENGINE_SETTINGS.weeklyReportDmUserId;
  if (!Number.isFinite(next.weeklyReportDayOfWeek)) next.weeklyReportDayOfWeek = DEFAULT_GROWTH_ENGINE_SETTINGS.weeklyReportDayOfWeek;
  if (!Number.isFinite(next.weeklyReportHourUtc)) next.weeklyReportHourUtc = DEFAULT_GROWTH_ENGINE_SETTINGS.weeklyReportHourUtc;
  if (next.lastWeeklyReportSentAt === undefined) next.lastWeeklyReportSentAt = DEFAULT_GROWTH_ENGINE_SETTINGS.lastWeeklyReportSentAt;
  return next;
}

function buildRecommendations({
  churnRiskLevel,
  activeTrendPct,
  messageTrendPct,
  engagementRate,
  deadChannelCount,
  deadChannelRatio,
  topContributorShare,
}) {
  const suggestions = [];

  if (churnRiskLevel === 'high') {
    suggestions.push('Run a re-engagement campaign this week: a community event, Q&A, or challenge.');
  }

  if (activeTrendPct < -10) {
    suggestions.push('Active members dropped week-over-week. Send a targeted announcement and revive 1-2 key channels.');
  }

  if (messageTrendPct < -15) {
    suggestions.push('Message volume is declining. Use polls or daily prompts to restart conversations.');
  }

  if (engagementRate < 25) {
    suggestions.push('Low engagement rate detected. Improve onboarding and auto-role journeys for new members.');
  }

  if (deadChannelCount >= 3 || deadChannelRatio > 35) {
    suggestions.push('Archive or merge inactive channels to reduce clutter and increase channel focus.');
  }

  if (topContributorShare > 45) {
    suggestions.push('Conversation is concentrated among few members. Add contributor programs to distribute activity.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Community health is stable. Keep momentum with a weekly spotlight post and consistent events.');
  }

  return suggestions.slice(0, 5);
}

function computeChurnRisk({
  activeTrendPct,
  messageTrendPct,
  engagementRate,
  deadChannelRatio,
  topContributorShare,
}) {
  let score = 0;
  const drivers = [];

  if (activeTrendPct < -20) {
    score += 35;
    drivers.push('Sharp weekly drop in active members');
  } else if (activeTrendPct < -10) {
    score += 22;
    drivers.push('Active members trending down');
  } else if (activeTrendPct < -5) {
    score += 10;
  }

  if (messageTrendPct < -20) {
    score += 20;
    drivers.push('Message activity dropped significantly');
  } else if (messageTrendPct < -10) {
    score += 10;
  }

  if (engagementRate < 20) {
    score += 22;
    drivers.push('Low engagement rate');
  } else if (engagementRate < 35) {
    score += 12;
  }

  if (deadChannelRatio > 45) {
    score += 20;
    drivers.push('Large share of channels inactive');
  } else if (deadChannelRatio > 30) {
    score += 12;
  } else if (deadChannelRatio > 20) {
    score += 6;
  }

  if (topContributorShare > 45) {
    score += 10;
    drivers.push('Conversation concentration risk');
  }

  const normalized = clamp(Math.round(score), 0, 100);
  const level = normalized >= 70 ? 'high' : normalized >= 40 ? 'medium' : 'low';
  return {
    score: normalized,
    level,
    drivers: drivers.slice(0, 4),
  };
}

async function resolveTopContributorMeta(guild, rows) {
  return Promise.all(rows.map(async (row) => {
    const userId = row._id;
    let username = 'Unknown User';
    let avatar = null;

    try {
      const member = guild.members.cache.get(userId) || await guild.members.fetch(userId).catch(() => null);
      if (member) {
        username = member.user.username;
        avatar = member.user.displayAvatarURL();
      }
    } catch {
      // Keep fallback username.
    }

    return {
      userId,
      username,
      avatar,
      messages: row.messages,
    };
  }));
}

class GrowthEngineService {
  async getSettingsForGuild(guildId) {
    let settings = await GuildSettings.findOne({ guildId });
    if (!settings) settings = new GuildSettings({ guildId });
    const growth = ensureGrowthEngineShape(settings);
    settings.markModified('growthEngine');
    await settings.save();
    return { settings, growth };
  }

  async updateHealthReportSettings(guildId, updates = {}) {
    const { settings, growth } = await this.getSettingsForGuild(guildId);

    if (updates.weeklyHealthReportEnabled !== undefined) {
      growth.weeklyHealthReportEnabled = Boolean(updates.weeklyHealthReportEnabled);
    }

    if (updates.weeklyReportDmUserId !== undefined) {
      const nextId = String(updates.weeklyReportDmUserId || '').trim();
      growth.weeklyReportDmUserId = nextId || null;
    }

    if (updates.weeklyReportDayOfWeek !== undefined) {
      const parsed = Number(updates.weeklyReportDayOfWeek);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 6) {
        throw new Error('weeklyReportDayOfWeek must be between 0 and 6');
      }
      growth.weeklyReportDayOfWeek = Math.floor(parsed);
    }

    if (updates.weeklyReportHourUtc !== undefined) {
      const parsed = Number(updates.weeklyReportHourUtc);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 23) {
        throw new Error('weeklyReportHourUtc must be between 0 and 23');
      }
      growth.weeklyReportHourUtc = Math.floor(parsed);
    }

    settings.markModified('growthEngine');
    await settings.save();

    return {
      weeklyHealthReportEnabled: growth.weeklyHealthReportEnabled,
      weeklyReportDmUserId: growth.weeklyReportDmUserId,
      weeklyReportDayOfWeek: growth.weeklyReportDayOfWeek,
      weeklyReportHourUtc: growth.weeklyReportHourUtc,
      lastWeeklyReportSentAt: growth.lastWeeklyReportSentAt,
    };
  }

  async generateGuildHealthReport(guild, options = {}) {
    const guildId = guild.id;
    const now = options.now ? new Date(options.now) : new Date();
    const days = clamp(Math.floor(Number(options.days) || 7), 3, 30);
    const currentStart = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
    const previousStart = new Date(currentStart.getTime() - (days * 24 * 60 * 60 * 1000));
    const deadWindowStart = new Date(now.getTime() - (14 * 24 * 60 * 60 * 1000));

    const [messagesCurrent, messagesPrevious, activeCurrentUsers, activePreviousUsers, topContributorsRaw, channelActivityRaw] = await Promise.all([
      MessageLog.countDocuments({ guildId, timestamp: { $gte: currentStart, $lte: now } }),
      MessageLog.countDocuments({ guildId, timestamp: { $gte: previousStart, $lt: currentStart } }),
      MessageLog.distinct('userId', { guildId, timestamp: { $gte: currentStart, $lte: now } }),
      MessageLog.distinct('userId', { guildId, timestamp: { $gte: previousStart, $lt: currentStart } }),
      MessageLog.aggregate([
        { $match: { guildId, timestamp: { $gte: currentStart, $lte: now } } },
        { $group: { _id: '$userId', messages: { $sum: 1 } } },
        { $sort: { messages: -1 } },
        { $limit: 5 },
      ]),
      MessageLog.aggregate([
        { $match: { guildId, timestamp: { $gte: deadWindowStart, $lte: now } } },
        {
          $group: {
            _id: '$channelId',
            messageCount: { $sum: 1 },
            lastMessageAt: { $max: '$timestamp' },
          },
        },
      ]),
    ]);

    const topContributors = await resolveTopContributorMeta(guild, topContributorsRaw);
    const totalTopContributorMessages = topContributors.reduce((sum, item) => sum + item.messages, 0);
    const dominantContributorMessages = topContributors[0]?.messages || 0;
    const topContributorShare = safePercent(dominantContributorMessages, totalTopContributorMessages || messagesCurrent || 1);

    const textChannels = guild.channels.cache.filter((channel) => channel?.isTextBased?.() && channel.type !== 4);
    const channelMetrics = new Map(channelActivityRaw.map((item) => [String(item._id), item]));

    const deadChannels = [];
    textChannels.forEach((channel) => {
      const metric = channelMetrics.get(channel.id);
      const messageCount = Number(metric?.messageCount || 0);
      const lastMessageAt = metric?.lastMessageAt ? new Date(metric.lastMessageAt) : null;
      const inactiveDays = lastMessageAt
        ? Math.floor((now.getTime() - lastMessageAt.getTime()) / (24 * 60 * 60 * 1000))
        : 14;

      if (messageCount <= 2 || inactiveDays >= 10) {
        deadChannels.push({
          channelId: channel.id,
          channelName: channel.name,
          messageCount,
          inactiveDays,
          lastMessageAt: toIso(lastMessageAt),
        });
      }
    });

    deadChannels.sort((a, b) => {
      if (b.inactiveDays !== a.inactiveDays) return b.inactiveDays - a.inactiveDays;
      return a.messageCount - b.messageCount;
    });

    const totalMembers = guild.memberCount || 0;
    const activeCurrent = activeCurrentUsers.length;
    const activePrevious = activePreviousUsers.length;
    const engagementRate = safePercent(activeCurrent, totalMembers);
    const deadChannelRatio = safePercent(deadChannels.length, Math.max(textChannels.size, 1));
    const activeTrendPct = percentChange(activeCurrent, activePrevious);
    const messageTrendPct = percentChange(messagesCurrent, messagesPrevious);

    const churnRisk = computeChurnRisk({
      activeTrendPct,
      messageTrendPct,
      engagementRate,
      deadChannelRatio,
      topContributorShare,
    });

    const suggestions = buildRecommendations({
      churnRiskLevel: churnRisk.level,
      activeTrendPct,
      messageTrendPct,
      engagementRate,
      deadChannelCount: deadChannels.length,
      deadChannelRatio,
      topContributorShare,
    });

    return {
      generatedAt: now.toISOString(),
      periodDays: days,
      period: {
        currentStart: currentStart.toISOString(),
        currentEnd: now.toISOString(),
        previousStart: previousStart.toISOString(),
        previousEnd: currentStart.toISOString(),
      },
      metrics: {
        totalMembers,
        activeMembersCurrent: activeCurrent,
        activeMembersPrevious: activePrevious,
        activeMembersTrendPct: Number(activeTrendPct.toFixed(1)),
        messagesCurrent,
        messagesPrevious,
        messagesTrendPct: Number(messageTrendPct.toFixed(1)),
        engagementRatePct: Number(engagementRate.toFixed(1)),
        deadChannelsCount: deadChannels.length,
        deadChannelRatioPct: Number(deadChannelRatio.toFixed(1)),
        topContributorSharePct: Number(topContributorShare.toFixed(1)),
      },
      churnRisk,
      deadChannels: deadChannels.slice(0, 8),
      topContributors,
      suggestions,
    };
  }

  buildWeeklyHealthReportEmbed(guild, report) {
    const riskEmoji = report.churnRisk.level === 'high' ? 'HIGH' : report.churnRisk.level === 'medium' ? 'MEDIUM' : 'LOW';
    const suggestionLines = report.suggestions.map((item, index) => `${index + 1}. ${item}`).join('\n');
    const topContributorsText = report.topContributors.length > 0
      ? report.topContributors.map((user, index) => `${index + 1}. ${user.username} - ${user.messages} msgs`).join('\n')
      : 'No contributors detected for this period.';

    const deadChannelsText = report.deadChannels.length > 0
      ? report.deadChannels.slice(0, 5).map((channel) => `#${channel.channelName} - ${channel.inactiveDays}d inactive`).join('\n')
      : 'No dead channels detected.';

    return new EmbedBuilder()
      .setColor(report.churnRisk.level === 'high' ? 0xef4444 : report.churnRisk.level === 'medium' ? 0xf59e0b : 0x10b981)
      .setTitle(`Weekly Server Health Report - ${guild.name}`)
      .setDescription(`Churn Risk: **${riskEmoji} (${report.churnRisk.score}/100)**`)
      .addFields(
        {
          name: 'Engagement Snapshot',
          value: `Active Members: **${report.metrics.activeMembersCurrent}** (${report.metrics.activeMembersTrendPct}% WoW)\nMessages: **${report.metrics.messagesCurrent}** (${report.metrics.messagesTrendPct}% WoW)\nEngagement Rate: **${report.metrics.engagementRatePct}%**`,
          inline: false,
        },
        {
          name: 'Top Contributors',
          value: topContributorsText.slice(0, 1024),
          inline: true,
        },
        {
          name: 'Dead Channels',
          value: deadChannelsText.slice(0, 1024),
          inline: true,
        },
        {
          name: 'Suggested Actions',
          value: suggestionLines.slice(0, 1024),
          inline: false,
        },
      )
      .setFooter({ text: `Generated ${new Date(report.generatedAt).toUTCString()}` });
  }

  async sendHealthReportDM(client, guildId, options = {}) {
    if (!client) {
      throw new Error('Discord client is unavailable');
    }

    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) {
      throw new Error('Guild not found in bot cache');
    }

    const { settings, growth } = await this.getSettingsForGuild(guildId);
    if (!options.force && !growth.weeklyHealthReportEnabled) {
      return { sent: false, skipped: true };
    }
    const report = await this.generateGuildHealthReport(guild, { days: options.days || 7 });

    const preferredRecipientId = growth.weeklyReportDmUserId || guild.ownerId || null;
    const fallbackRecipientId = options.requestedByUserId ? String(options.requestedByUserId) : null;
    const attempts = [preferredRecipientId, fallbackRecipientId].filter(Boolean);

    let deliveredUserId = null;
    let lastError = null;
    const embed = this.buildWeeklyHealthReportEmbed(guild, report);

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
      throw new Error(lastError?.message || 'Could not deliver report DM');
    }

    growth.lastWeeklyReportSentAt = new Date();
    settings.markModified('growthEngine');
    await settings.save();

    return {
      sent: true,
      deliveredUserId,
      report,
      settings: {
        weeklyHealthReportEnabled: growth.weeklyHealthReportEnabled,
        weeklyReportDmUserId: growth.weeklyReportDmUserId,
        weeklyReportDayOfWeek: growth.weeklyReportDayOfWeek,
        weeklyReportHourUtc: growth.weeklyReportHourUtc,
        lastWeeklyReportSentAt: growth.lastWeeklyReportSentAt,
      },
    };
  }

  isDueThisHour(growthSettings, now = new Date()) {
    if (!growthSettings.weeklyHealthReportEnabled) return false;
    if (Number(now.getUTCDay()) !== Number(growthSettings.weeklyReportDayOfWeek)) return false;
    if (Number(now.getUTCHours()) !== Number(growthSettings.weeklyReportHourUtc)) return false;

    const lastSentAt = growthSettings.lastWeeklyReportSentAt ? new Date(growthSettings.lastWeeklyReportSentAt) : null;
    if (!lastSentAt || !Number.isFinite(lastSentAt.getTime())) return true;

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return (now.getTime() - lastSentAt.getTime()) >= sevenDaysMs;
  }

  async processDueWeeklyReports(client) {
    if (!client) return;

    const now = new Date();
    const currentDay = now.getUTCDay();
    const currentHour = now.getUTCHours();

    // Stream only guilds with Weekly Auto DM explicitly enabled for this exact UTC day & hour
    // so 10,000+ guilds use virtually zero RAM.
    const cursor = GuildSettings.find({
      'growthEngine.weeklyHealthReportEnabled': true,
      'growthEngine.weeklyReportDayOfWeek': currentDay,
      'growthEngine.weeklyReportHourUtc': currentHour,
    })
      .select('guildId growthEngine')
      .lean()
      .cursor();

    for await (const doc of cursor) {
      try {
        const growth = ensureGrowthEngineShape(doc);
        if (!this.isDueThisHour(growth, now)) continue;
        await this.sendHealthReportDM(client, doc.guildId, { force: false });
      } catch (error) {
        console.error(`GrowthEngine weekly report failed for guild ${doc.guildId}:`, error?.message || error);
      }
    }
  }
}

export default new GrowthEngineService();
