import crypto from 'crypto';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import { config } from '../config/config.js';
import {
  VOTE_POINTS_PER_WEIGHT,
  VOTE_REDEMPTION_OPTIONS,
  VOTE_REMINDER_INTERVAL_OPTIONS,
  calculateVotePoints,
  getRedemptionOptionById,
  resolveReminderIntervalHours,
} from '../config/voteRewards.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { TopggVote } from '../models/TopggVote.js';
import { VoteMemberProgress } from '../models/VoteMemberProgress.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_VOTERS_LIMIT = 10;
const RECENT_VOTES_LIMIT = 10;
const MAX_REDEMPTION_HISTORY = 50;
const LEGACY_DEDUPE_WINDOW_MS = 11 * 60 * 60 * 1000;
const DEFAULT_REMINDER_BATCH_LIMIT = 10;

const FIXED_CARD_COPY = {
  title: 'Vote Saya and unlock premium for your whole server',
  body: [
    `Each confirmed Top.gg vote gives this server **${VOTE_POINTS_PER_WEIGHT} points**.`,
    'Points are pooled and can be redeemed for free Starter premium time.',
    'Every member can vote every 12 hours, so small consistent voting wins long-term.',
  ],
  ctaLabel: 'Vote Saya on Top.gg',
  footer: 'Voting is tracked by webhook confirmation only.',
};

function createHttpError(status, message, code = null) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

function safeDate(value) {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? date : null;
}

function toDiscordSnowflake(value) {
  const text = String(value || '').trim();
  return /^\d{16,20}$/.test(text) ? text : null;
}

export function buildVoteUrl(guildId) {
  const botId = config.discord.clientId;
  if (!botId) return 'https://top.gg/';

  const params = new URLSearchParams({
    guildId,
    source: 'Saya_vote_card',
  });

  return `https://top.gg/bot/${botId}/vote?${params.toString()}`;
}

function getVoteBoostSnapshot(settings, now = new Date()) {
  const expiresAt = safeDate(settings?.billing?.voteBoost?.expiresAt);
  const active = !!expiresAt && expiresAt.getTime() > now.getTime();
  const remainingMs = active ? expiresAt.getTime() - now.getTime() : 0;

  return {
    active,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    remainingHours: active ? Math.ceil(remainingMs / (60 * 60 * 1000)) : 0,
    totalDaysGranted: Number(settings?.billing?.voteBoost?.totalDaysGranted || 0),
  };
}

function extractGuildIdFromQuery(queryRaw) {
  if (!queryRaw) return null;
  const cleaned = String(queryRaw).trim().replace(/^\?/, '');
  const params = new URLSearchParams(cleaned);
  return toDiscordSnowflake(
    params.get('guildId')
      || params.get('guild')
      || params.get('server')
      || params.get('g')
  );
}

function normalizeWebhookPayload(payload = {}) {
  if (payload && typeof payload === 'object' && payload.type === 'vote.create' && payload.data) {
    return {
      type: payload.type,
      userId: toDiscordSnowflake(payload.data?.user?.platform_id || payload.data?.user?.id),
      voteId: String(payload.data?.id || '').trim() || null,
      query: payload.data?.query || null,
      isWeekend: Number(payload.data?.weight) >= 2,
      weight: Number(payload.data?.weight) || 1,
      votedAt: safeDate(payload.data?.created_at) || new Date(),
      expiresAt: safeDate(payload.data?.expires_at),
      source: 'topgg_v2',
    };
  }

  return {
    type: String(payload?.type || 'upvote'),
    userId: toDiscordSnowflake(payload?.user),
    voteId: null,
    query: payload?.query || null,
    isWeekend: !!payload?.isWeekend,
    weight: payload?.isWeekend ? 2 : 1,
    votedAt: new Date(),
    expiresAt: null,
    source: 'topgg_legacy',
  };
}

function computeNextReminderAt(intervalHours, fromDate = new Date()) {
  const hours = resolveReminderIntervalHours(intervalHours);
  return new Date(fromDate.getTime() + (hours * 60 * 60 * 1000));
}

function buildVoteCardPayload(guildId) {
  const voteUrl = buildVoteUrl(guildId);
  const embed = new EmbedBuilder()
    .setColor(0x22c55e)
    .setTitle(FIXED_CARD_COPY.title)
    .setDescription(FIXED_CARD_COPY.body.join('\n\n'))
    .addFields(
      {
        name: 'Reward packs',
        value: VOTE_REDEMPTION_OPTIONS.map((option) => `â€¢ **${option.pointsCost} pts** â†’ ${option.durationDays} days Starter`).join('\n'),
      },
      {
        name: 'Reminder',
        value: 'Use this button whenever your Top.gg cooldown resets.',
      }
    )
    .setFooter({ text: FIXED_CARD_COPY.footer });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setLabel(FIXED_CARD_COPY.ctaLabel)
      .setURL(voteUrl)
  );

  return {
    content: 'Community voting is live. One click helps unlock premium time for everyone here.',
    embeds: [embed],
    components: [row],
    allowedMentions: { parse: [] },
  };
}

async function sendVoteCardToChannel(client, guildId, channelId) {
  const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
  if (!guild) {
    throw createHttpError(404, 'Guild not found', 'GUILD_NOT_FOUND');
  }

  const channel = guild.channels.cache.get(channelId) || await guild.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isTextBased()) {
    throw createHttpError(400, 'Selected channel is not a text channel', 'CHANNEL_NOT_TEXT');
  }

  const permissions = channel.permissionsFor(guild.members.me);
  if (!permissions?.has(PermissionFlagsBits.SendMessages)) {
    throw createHttpError(403, 'Bot is missing Send Messages permission in the selected channel', 'MISSING_SEND_MESSAGES');
  }
  if (!permissions?.has(PermissionFlagsBits.EmbedLinks)) {
    throw createHttpError(403, 'Bot is missing Embed Links permission in the selected channel', 'MISSING_EMBED_LINKS');
  }

  const payload = buildVoteCardPayload(guildId);
  const message = await channel.send(payload);

  return {
    messageId: message.id,
    channelId: channel.id,
    sentAt: new Date(),
  };
}

async function resolveDiscordUsers(client, guildId, userIds) {
  if (!client || !Array.isArray(userIds) || userIds.length === 0) return new Map();
  const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
  if (!guild) return new Map();

  const map = new Map();
  await Promise.all(userIds.map(async (userId) => {
    const cachedMember = guild.members.cache.get(userId);
    if (cachedMember) {
      map.set(userId, {
        username: cachedMember.user.username,
        displayName: cachedMember.displayName,
        avatar: cachedMember.displayAvatarURL(),
      });
      return;
    }

    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member) return;
    map.set(userId, {
      username: member.user.username,
      displayName: member.displayName,
      avatar: member.displayAvatarURL(),
    });
  }));

  return map;
}

async function ensureGuildSettings(guildId) {
  let settings = await GuildSettings.findOne({ guildId });
  if (!settings) {
    settings = new GuildSettings({ guildId });
    await settings.save();
  }
  return settings;
}

export const VoteRewardsService = {
  async getDashboardData(client, guildId) {
    const settings = await ensureGuildSettings(guildId);

    const voting = settings.voting || {};
    const topVotersRaw = await VoteMemberProgress.find({ guildId })
      .sort({ totalPoints: -1, totalVotes: -1, updatedAt: -1 })
      .limit(TOP_VOTERS_LIMIT)
      .lean();

    const recentVotesRaw = await TopggVote.find({ guildId })
      .sort({ votedAt: -1, createdAt: -1 })
      .limit(RECENT_VOTES_LIMIT)
      .lean();

    const userIds = Array.from(new Set([
      ...topVotersRaw.map((entry) => entry.userId),
      ...recentVotesRaw.map((entry) => entry.userId),
    ]));
    const userMeta = await resolveDiscordUsers(client, guildId, userIds);

    const pointBalance = Number(voting.pointBalance || 0);
    const redemptionOptions = VOTE_REDEMPTION_OPTIONS.map((option) => ({
      ...option,
      affordable: pointBalance >= option.pointsCost,
    }));

    return {
      campaign: {
        enabled: !!voting.enabled,
        channelId: voting.channelId || null,
        reminderIntervalHours: resolveReminderIntervalHours(voting.reminderIntervalHours),
        nextReminderAt: voting.nextReminderAt || null,
        lastReminderAt: voting.lastReminderAt || null,
        lastCardMessageId: voting.lastCardMessageId || null,
        voteUrl: buildVoteUrl(guildId),
      },
      fixedCardCopy: FIXED_CARD_COPY,
      strategy: {
        pointsPerVote: VOTE_POINTS_PER_WEIGHT,
        reminderOptionsHours: VOTE_REMINDER_INTERVAL_OPTIONS,
      },
      stats: {
        pointBalance,
        lifetimePoints: Number(voting.lifetimePoints || 0),
        pointsRedeemed: Number(voting.pointsRedeemed || 0),
        lifetimeVotes: Number(voting.lifetimeVotes || 0),
        lastVoteAt: voting.lastVoteAt || null,
      },
      voteBoost: getVoteBoostSnapshot(settings),
      redemptions: Array.isArray(voting.redemptions)
        ? voting.redemptions.slice(-10).reverse()
        : [],
      redemptionOptions,
      topVoters: topVotersRaw.map((entry) => {
        const user = userMeta.get(entry.userId);
        return {
          userId: entry.userId,
          username: user?.username || null,
          displayName: user?.displayName || null,
          avatar: user?.avatar || null,
          totalVotes: entry.totalVotes,
          totalPoints: entry.totalPoints,
          lastVoteAt: entry.lastVoteAt,
        };
      }),
      recentVotes: recentVotesRaw.map((entry) => {
        const user = userMeta.get(entry.userId);
        return {
          id: entry._id,
          userId: entry.userId,
          username: user?.username || null,
          displayName: user?.displayName || null,
          avatar: user?.avatar || null,
          pointsAwarded: entry.pointsAwarded,
          weight: entry.weight,
          voteType: entry.voteType,
          votedAt: entry.votedAt,
        };
      }),
    };
  },

  async saveCampaign({ client, guildId, channelId, reminderIntervalHours, enabled = true, sendNow = true, userId = null }) {
    const settings = await ensureGuildSettings(guildId);
    if (!settings.voting) settings.voting = {};

    if (!enabled) {
      settings.voting.enabled = false;
      settings.voting.nextReminderAt = null;
      await settings.save();

      return {
        campaign: {
          enabled: false,
          channelId: settings.voting.channelId || null,
          reminderIntervalHours: resolveReminderIntervalHours(settings.voting.reminderIntervalHours),
          nextReminderAt: null,
          lastReminderAt: settings.voting.lastReminderAt || null,
          lastCardMessageId: settings.voting.lastCardMessageId || null,
        },
        delivery: null,
      };
    }

    const normalizedChannelId = toDiscordSnowflake(channelId);
    if (!normalizedChannelId) {
      throw createHttpError(400, 'channelId is required', 'CHANNEL_REQUIRED');
    }

    const intervalHours = resolveReminderIntervalHours(reminderIntervalHours);
    settings.voting.enabled = true;
    settings.voting.channelId = normalizedChannelId;
    settings.voting.reminderIntervalHours = intervalHours;
    settings.voting.nextReminderAt = computeNextReminderAt(intervalHours);

    let delivery = null;
    if (sendNow) {
      delivery = await sendVoteCardToChannel(client, guildId, normalizedChannelId);
      settings.voting.lastReminderAt = delivery.sentAt;
      settings.voting.lastCardMessageId = delivery.messageId;
      settings.voting.nextReminderAt = computeNextReminderAt(intervalHours, delivery.sentAt);
    }

    await settings.save();

    return {
      campaign: {
        enabled: true,
        channelId: settings.voting.channelId,
        reminderIntervalHours: settings.voting.reminderIntervalHours,
        nextReminderAt: settings.voting.nextReminderAt,
        lastReminderAt: settings.voting.lastReminderAt || null,
        lastCardMessageId: settings.voting.lastCardMessageId || null,
      },
      delivery,
      updatedBy: userId,
    };
  },

  async sendCardNow({ client, guildId }) {
    const settings = await ensureGuildSettings(guildId);
    const channelId = settings?.voting?.channelId;

    if (!channelId) {
      throw createHttpError(400, 'Set a vote channel before sending a card', 'CHANNEL_REQUIRED');
    }

    const delivery = await sendVoteCardToChannel(client, guildId, channelId);
    const intervalHours = resolveReminderIntervalHours(settings?.voting?.reminderIntervalHours);

    settings.voting.enabled = true;
    settings.voting.lastReminderAt = delivery.sentAt;
    settings.voting.lastCardMessageId = delivery.messageId;
    settings.voting.nextReminderAt = computeNextReminderAt(intervalHours, delivery.sentAt);
    await settings.save();

    return {
      delivery,
      campaign: {
        enabled: true,
        channelId: settings.voting.channelId,
        reminderIntervalHours: settings.voting.reminderIntervalHours,
        nextReminderAt: settings.voting.nextReminderAt,
        lastReminderAt: settings.voting.lastReminderAt,
        lastCardMessageId: settings.voting.lastCardMessageId,
      },
    };
  },

  async processDueReminders(client, limit = DEFAULT_REMINDER_BATCH_LIMIT) {
    const now = new Date();
    const due = await GuildSettings.find({
      'voting.enabled': true,
      'voting.channelId': { $ne: null },
      $or: [
        { 'voting.nextReminderAt': { $lte: now } },
        { 'voting.nextReminderAt': null },
      ],
    }).limit(limit);

    if (!due.length) return { processed: 0, sent: 0, failed: 0 };

    let sent = 0;
    let failed = 0;
    for (const settings of due) {
      const guildId = settings.guildId;
      const channelId = settings?.voting?.channelId;
      const intervalHours = resolveReminderIntervalHours(settings?.voting?.reminderIntervalHours);

      try {
        const delivery = await sendVoteCardToChannel(client, guildId, channelId);
        settings.voting.lastReminderAt = delivery.sentAt;
        settings.voting.lastCardMessageId = delivery.messageId;
        settings.voting.nextReminderAt = computeNextReminderAt(intervalHours, delivery.sentAt);
        sent += 1;
      } catch (error) {
        settings.voting.nextReminderAt = computeNextReminderAt(1, now);
        failed += 1;
        console.error(`[Voting] Reminder send failed for guild ${guildId}:`, error.message);
      }

      await settings.save();
    }

    return {
      processed: due.length,
      sent,
      failed,
    };
  },

  async handleTopggWebhookVote(votePayload, client) {
    const payload = normalizeWebhookPayload(votePayload);
    if (!payload.userId) {
      return { awarded: false, reason: 'missing_user' };
    }

    if (String(payload.type).toLowerCase() === 'test' || String(payload.type).toLowerCase() === 'webhook.test') {
      return {
        awarded: false,
        reason: 'test_vote',
      };
    }

    const targetGuildId = extractGuildIdFromQuery(payload.query);
    if (!targetGuildId) {
      return {
        awarded: false,
        reason: 'missing_guild_context',
      };
    }

    const guild = client.guilds.cache.get(targetGuildId) || await client.guilds.fetch(targetGuildId).catch(() => null);
    if (!guild) {
      return {
        awarded: false,
        reason: 'guild_not_found',
        guildId: targetGuildId,
      };
    }

    const member = await guild.members.fetch(payload.userId).catch(() => null);
    if (!member) {
      return {
        awarded: false,
        reason: 'user_not_in_guild',
        guildId: targetGuildId,
      };
    }

    const settings = await GuildSettings.findOne({ guildId: targetGuildId });
    if (!settings?.voting?.enabled) {
      return {
        awarded: false,
        reason: 'campaign_not_enabled',
        guildId: targetGuildId,
      };
    }

    const points = calculateVotePoints({
      type: payload.type,
      weight: payload.weight,
      isWeekend: payload.isWeekend,
    });
    if (points <= 0) {
      return {
        awarded: false,
        reason: 'zero_points_vote',
        guildId: targetGuildId,
      };
    }

    if (!payload.voteId) {
      const recentThreshold = new Date(Date.now() - LEGACY_DEDUPE_WINDOW_MS);
      const recentVote = await TopggVote.findOne({
        guildId: targetGuildId,
        userId: payload.userId,
        votedAt: { $gte: recentThreshold },
      }).sort({ votedAt: -1 }).lean();

      if (recentVote) {
        return {
          awarded: false,
          reason: 'duplicate_vote_window',
          guildId: targetGuildId,
        };
      }
    }

    const fallbackVoteId = payload.voteId || crypto
      .createHash('sha1')
      .update(`${payload.userId}|${targetGuildId}|${payload.query || ''}|${payload.votedAt.toISOString()}|${points}`)
      .digest('hex');
    const voteKey = `${targetGuildId}:${fallbackVoteId}`;

    try {
      await TopggVote.create({
        voteKey,
        voteId: payload.voteId,
        guildId: targetGuildId,
        userId: payload.userId,
        voteType: payload.type,
        query: payload.query || null,
        weight: payload.weight || 1,
        pointsAwarded: points,
        votedAt: payload.votedAt || new Date(),
        expiresAt: payload.expiresAt || null,
        source: payload.source,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return {
          awarded: false,
          reason: 'duplicate_vote',
          guildId: targetGuildId,
        };
      }
      throw error;
    }

    const votedAt = payload.votedAt || new Date();
    await GuildSettings.updateOne(
      { guildId: targetGuildId },
      {
        $inc: {
          'voting.pointBalance': points,
          'voting.lifetimePoints': points,
          'voting.lifetimeVotes': 1,
        },
        $set: {
          'voting.lastVoteAt': votedAt,
        },
      }
    );

    await VoteMemberProgress.updateOne(
      { guildId: targetGuildId, userId: payload.userId },
      {
        $inc: {
          totalVotes: 1,
          totalPoints: points,
        },
        $set: {
          lastVoteAt: votedAt,
        },
      },
      { upsert: true }
    );

    return {
      awarded: true,
      guildId: targetGuildId,
      userId: payload.userId,
      points,
      voteType: payload.type,
    };
  },

  async redeem({ client, guildId, optionId, userId }) {
    const option = getRedemptionOptionById(optionId);
    if (!option) {
      throw createHttpError(400, 'Invalid redemption option', 'INVALID_REDEMPTION_OPTION');
    }

    const settings = await ensureGuildSettings(guildId);
    if (!settings.voting) settings.voting = {};

    const pointBalance = Number(settings.voting.pointBalance || 0);
    if (pointBalance < option.pointsCost) {
      throw createHttpError(400, 'Not enough points to redeem this option', 'INSUFFICIENT_POINTS');
    }

    const now = new Date();
    const currentBoostExpiry = safeDate(settings?.billing?.voteBoost?.expiresAt);
    const baselineStart = currentBoostExpiry && currentBoostExpiry.getTime() > now.getTime()
      ? currentBoostExpiry
      : now;
    const grantedUntil = new Date(baselineStart.getTime() + (option.durationDays * DAY_MS));

    if (!settings.billing) settings.billing = {};
    if (!settings.billing.voteBoost) settings.billing.voteBoost = {};

    settings.billing.voteBoost.startedAt = settings.billing.voteBoost.startedAt || now;
    settings.billing.voteBoost.expiresAt = grantedUntil;
    settings.billing.voteBoost.lastRedeemedAt = now;
    settings.billing.voteBoost.totalDaysGranted = Number(settings.billing.voteBoost.totalDaysGranted || 0) + option.durationDays;

    settings.voting.pointBalance = pointBalance - option.pointsCost;
    settings.voting.pointsRedeemed = Number(settings.voting.pointsRedeemed || 0) + option.pointsCost;
    const nextRedemptions = Array.isArray(settings.voting.redemptions) ? settings.voting.redemptions : [];
    nextRedemptions.push({
      optionId: option.id,
      pointsSpent: option.pointsCost,
      durationDays: option.durationDays,
      redeemedBy: userId || null,
      redeemedAt: now,
      grantedUntil,
    });
    settings.voting.redemptions = nextRedemptions.slice(-MAX_REDEMPTION_HISTORY);
    await settings.save();

    const channelId = settings?.voting?.channelId;
    if (client && channelId) {
      const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
      const channel = guild
        ? (guild.channels.cache.get(channelId) || await guild.channels.fetch(channelId).catch(() => null))
        : null;

      if (channel?.isTextBased()) {
        await channel.send({
          content: `Community points redeemed: **${option.durationDays} days** of Starter premium unlocked until **${grantedUntil.toUTCString()}**.`,
          allowedMentions: { parse: [] },
        }).catch(() => {});
      }
    }

    return {
      option,
      pointBalance: settings.voting.pointBalance,
      voteBoost: getVoteBoostSnapshot(settings),
      grantedUntil,
    };
  },
};

export { getVoteBoostSnapshot };
