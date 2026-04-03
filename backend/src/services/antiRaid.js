import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { ModerationLog } from '../models/ModerationLog.js';
import { LocalizationService } from './LocalizationService.js';
import { generateCode } from './verification.js';
import { sendBrandedMessage } from './brandingMessenger.js';

// In-memory store for join timestamps
// GuildID -> Array<{ id, time, usernameBase, accountAgeDays }>
const joinHistory = new Map();

// In-memory raid state
// GuildID -> { active: boolean, expiresAt: number, lastRisk: number, mode: string }
const raidState = new Map();

const JOIN_WINDOW_MS = 60 * 1000;
const BURST_WINDOW_MS = 10 * 1000;

const cleanHistory = (guildId) => {
  const history = joinHistory.get(guildId) || [];
  const now = Date.now();
  const validHistory = history.filter((entry) => now - entry.time < JOIN_WINDOW_MS);
  joinHistory.set(guildId, validHistory);
  return validHistory;
};

const normalizeUsername = (username = '') =>
  String(username)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/[0-9]/g, '')
    .slice(0, 32);

function areNamesSimilar(a = '', b = '') {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  const short = a.length < b.length ? a : b;
  const long = a.length < b.length ? b : a;
  return short.length >= 5 && long.includes(short);
}

function getRiskThreshold(settings) {
  const configured = Number(settings?.antiRaid?.riskThreshold);
  if (Number.isFinite(configured) && configured >= 0 && configured <= 100) {
    return configured;
  }

  const joinThreshold = Number(settings?.antiRaid?.joinThreshold || 10);
  if (joinThreshold <= 8) return 55;
  if (joinThreshold <= 15) return 60;
  return 65;
}

function calculateRisk({ history, now, joinThreshold, accountAgeDays, accountAgeDaysActual, usernameBase }) {
  const safeJoinThreshold = Math.max(3, Number(joinThreshold || 10));
  const safeAccountAge = Math.max(0, Number(accountAgeDays || 0));

  const joinCount = history.length;
  const velocityRatio = joinCount / safeJoinThreshold;
  const velocityScore = Math.min(40, Math.max(0, velocityRatio * 28));

  const burstCount = history.filter((entry) => now - entry.time <= BURST_WINDOW_MS).length;
  const burstBaseline = Math.max(2, Math.round(safeJoinThreshold * 0.4));
  const burstRatio = burstCount / burstBaseline;
  const burstPatternScore = Math.min(20, Math.max(0, burstRatio * 14));

  let accountAgeScore = 0;
  if (safeAccountAge > 0 && accountAgeDaysActual < safeAccountAge) {
    const ageGapRatio = (safeAccountAge - accountAgeDaysActual) / safeAccountAge;
    accountAgeScore = Math.min(25, Math.max(0, ageGapRatio * 25));
  }

  const similarNameCount = history.filter((entry) => areNamesSimilar(entry.usernameBase, usernameBase)).length;
  let repeatedNameScore = 0;
  if (similarNameCount >= 6) repeatedNameScore = 15;
  else if (similarNameCount >= 4) repeatedNameScore = 11;
  else if (similarNameCount >= 3) repeatedNameScore = 7;

  const totalRisk = Math.min(
    100,
    Math.round(velocityScore + burstPatternScore + accountAgeScore + repeatedNameScore)
  );

  return {
    totalRisk,
    breakdown: {
      velocityScore: Math.round(velocityScore),
      accountAgeScore: Math.round(accountAgeScore),
      burstPatternScore: Math.round(burstPatternScore),
      repeatedNameScore: Math.round(repeatedNameScore),
      joinCount,
      burstCount,
      similarNameCount,
      accountAgeDaysActual: Number(accountAgeDaysActual.toFixed(2)),
    },
  };
}

async function sendVerificationChallenge(member, settings, reason) {
  const guild = member.guild;
  const lang = settings?.language || 'en';
  const code = generateCode(member.id);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`verify_captcha_btn_${guild.id}`)
      .setLabel(LocalizationService.get('captcha_verify_btn', lang))
      .setStyle(ButtonStyle.Success)
  );

  const message = [
    '**Anti-Raid Verification Required**',
    `Your join in **${guild.name}** was flagged by anti-raid security.`,
    `Reason: ${reason}`,
    '',
    `Use this code: **${code}**`,
    'Click the button below and enter the code to unlock access.',
  ].join('\n');

  try {
    await member.send({ content: message, components: [row] });
    return true;
  } catch (error) {
    console.error('[Anti-Raid] Failed to DM verification challenge:', error);
    return false;
  }
}

async function applyActionToMember(member, settings, reason) {
  const action = settings?.antiRaid?.action || 'lockdown';
  const durationMinutes = Math.max(5, Number(settings?.antiRaid?.lockdownDuration || 30));
  const timeoutMs = Math.min(24 * 60, durationMinutes) * 60 * 1000;

  try {
    if (action === 'kick') {
      await member.kick(reason);
      return true;
    }
    if (action === 'ban') {
      await member.ban({ reason });
      return true;
    }
    if (action === 'verify') {
      if (member.moderatable) {
        await member.timeout(timeoutMs, `Anti-Raid: ${reason}`);
      }
      const sent = await sendVerificationChallenge(member, settings, reason);
      if (!sent) {
        // Fallback to timeout-only if DM is closed.
        return member.moderatable;
      }
      return true;
    }

    // Default action: lockdown isolation via timeout.
    if (member.moderatable) {
      await member.timeout(timeoutMs, `Anti-Raid: ${reason}`);
      return true;
    }
  } catch (error) {
    console.error('[Anti-Raid] Failed member action:', error);
  }

  return false;
}

async function applyMassAction(guild, entries, settings, reasonPrefix) {
  let affected = 0;

  for (const entry of entries) {
    try {
      const member = await guild.members.fetch(entry.id).catch(() => null);
      if (!member) continue;
      const ok = await applyActionToMember(member, settings, `${reasonPrefix} (${entry.usernameBase || member.user.username})`);
      if (ok) affected += 1;
    } catch (error) {
      console.error('[Anti-Raid] Failed mass action for member:', entry.id, error);
    }
  }

  return affected;
}

async function notifyAdmins(guild, settings, risk, triggerThreshold) {
  if (!settings.modLogChannelId) return;
  const channel = guild.channels.cache.get(settings.modLogChannelId);
  if (!channel || !channel.isTextBased()) return;

  const fields = [
    { name: 'Action Taken', value: String(settings.antiRaid.action || 'lockdown').toUpperCase(), inline: true },
    { name: 'Risk Score', value: `${risk.totalRisk}/100`, inline: true },
    { name: 'Trigger', value: `>= ${triggerThreshold}`, inline: true },
    { name: 'Join Velocity', value: `${risk.breakdown.joinCount}/min`, inline: true },
    { name: 'Burst (10s)', value: String(risk.breakdown.burstCount), inline: true },
    { name: 'Name Pattern', value: String(risk.breakdown.similarNameCount), inline: true },
  ];

  await sendBrandedMessage(
    channel,
    {
      embeds: [
        {
          title: 'Anti-Raid Triggered',
          description: 'High-risk join pattern detected and defense mode activated.',
          fields,
          color: 0xff0000,
          timestamp: new Date(),
        },
      ],
    },
    {
      guildId: guild.id,
      settings,
      useWebhook: true,
    }
  ).catch(() => null);
}

async function logRaidAction(guild, member, action, reason, risk = null) {
  await ModerationLog.create({
    guildId: guild.id,
    userId: member.id,
    action: 'raid_defense',
    content: action,
    reason,
    analysis: risk ? { score: Number((risk.totalRisk / 100).toFixed(2)), categories: ['raid'] } : undefined,
    timestamp: new Date(),
  }).catch(() => null);
}

async function disableIsolationMode(guild) {
  const systemChannel = guild.systemChannel || guild.channels.cache.find((c) => c.isTextBased());
  if (!systemChannel) return;

  await sendBrandedMessage(
    systemChannel,
    {
      embeds: [
        {
          title: 'Isolation Mode Lifted',
          description: 'Raid threat has subsided. New members can now join normally.',
          color: 0x00ff00,
          timestamp: new Date(),
        },
      ],
    },
    {
      guildId: guild.id,
      useWebhook: true,
    }
  ).catch(() => null);
}

export async function checkRaid(member, settings) {
  if (!settings?.antiRaid?.enabled) return false;

  const guild = member.guild;
  const now = Date.now();
  const antiRaid = settings.antiRaid || {};
  const action = antiRaid.action || 'lockdown';
  const joinThreshold = Number(antiRaid.joinThreshold || 10);
  const accountAgeDays = Number(antiRaid.accountAgeDays || 0);
  const lockdownDuration = Number(antiRaid.lockdownDuration || 30);
  const notifyStaff = antiRaid.notifyStaff !== false;
  const triggerThreshold = getRiskThreshold(settings);

  // 1) Apply active raid mode immediately to fresh joiners.
  const state = raidState.get(guild.id);
  if (state && state.active && now < state.expiresAt) {
    const activeReason = 'active raid protocol';
    const acted = await applyActionToMember(member, settings, activeReason);
    if (acted) {
      await logRaidAction(guild, member, action, `Anti-Raid: ${activeReason}`);
      return true;
    }
  } else if (state && now >= state.expiresAt) {
    if (state.mode === 'lockdown') {
      await disableIsolationMode(guild);
    }
    raidState.delete(guild.id);
  }

  // 2) Build history and evaluate risk.
  const history = cleanHistory(guild.id);
  const accountAgeMs = now - member.user.createdTimestamp;
  const accountAgeDaysActual = accountAgeMs / (1000 * 60 * 60 * 24);
  const usernameBase = normalizeUsername(member.user.username || member.user.tag || member.id);

  history.push({
    id: member.id,
    time: now,
    usernameBase,
    accountAgeDays: accountAgeDaysActual,
  });
  joinHistory.set(guild.id, history);

  const risk = calculateRisk({
    history,
    now,
    joinThreshold,
    accountAgeDays,
    accountAgeDaysActual,
    usernameBase,
  });

  if (risk.totalRisk < triggerThreshold) {
    return false;
  }

  // 3) Trigger raid mode and apply configured defense action.
  const durationMs = Math.max(5, lockdownDuration) * 60 * 1000;
  const expiresAt = now + durationMs;
  raidState.set(guild.id, {
    active: true,
    expiresAt,
    lastRisk: risk.totalRisk,
    mode: action,
  });

  const recentWindow = Math.max(8, Math.round(joinThreshold * 1.5));
  const recentJoiners = history.slice(-recentWindow);
  const affected = await applyMassAction(guild, recentJoiners, settings, 'velocity/risk trigger');

  setTimeout(async () => {
    const current = raidState.get(guild.id);
    if (!current || !current.active || current.expiresAt !== expiresAt) return;
    if (current.mode === 'lockdown') {
      await disableIsolationMode(guild);
    }
    raidState.delete(guild.id);
  }, durationMs);

  if (notifyStaff) {
    await notifyAdmins(guild, settings, risk, triggerThreshold);
  }

  await logRaidAction(
    guild,
    member,
    action,
    `Risk ${risk.totalRisk}/100 triggered at ${triggerThreshold}; affected=${affected}`,
    risk
  );

  return true;
}
