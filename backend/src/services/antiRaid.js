import { PermissionsBitField } from 'discord.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { ModerationLog } from '../models/ModerationLog.js';

// In-memory store for join timestamps: GuildID -> Array of timestamps
const joinHistory = new Map();
// In-memory store for raid state: GuildID -> { active: boolean, expiresAt: number }
const raidState = new Map();

// Helper to clean up old timestamps (older than 1 minute)
const cleanHistory = (guildId) => {
  const history = joinHistory.get(guildId) || [];
  const now = Date.now();
  // Filter objects where .time is recent
  const validHistory = history.filter(entry => now - entry.time < 60000);
  joinHistory.set(guildId, validHistory);
  return validHistory;
};

/**
 * Process a new member join for Raid Detection
 * @param {GuildMember} member - Discord Guild Member
 * @param {Object} settings - Guild Settings
 */
export async function checkRaid(member, settings) {
  if (!settings.antiRaid || !settings.antiRaid.enabled) return false;

  const { joinThreshold, action, accountAgeDays, notifyStaff, lockdownDuration } = settings.antiRaid;
  const guild = member.guild;
  const now = Date.now();

  // --- 0. Active Raid Check (Isolation Mode) ---
  const currentState = raidState.get(guild.id);
  if (currentState && currentState.active && now < currentState.expiresAt) {
    // Raid is currently active! Isolate this new joiner.
    console.log(`[Anti-Raid] Isolating new join during active raid: ${member.user.tag}`);
    
    try {
      if (action === 'kick') await member.kick('Anti-Raid: Active Raid Protocol');
      else if (action === 'ban') await member.ban({ reason: 'Anti-Raid: Active Raid Protocol' });
      else if (action === 'lockdown') {
         // Isolation Mode: Timeout for 24 hours (or duration)
         await member.timeout(24 * 60 * 60 * 1000, 'Anti-Raid: Isolation Mode (New Account during Raid)');
      }
    } catch (e) {
      console.error('[Anti-Raid] Failed to isolate member:', e);
    }
    return true; // Stop processing
  } else if (currentState && now >= currentState.expiresAt) {
    // Raid expired
    if (currentState.active && action === 'lockdown') {
      await disableIsolationMode(guild);
    }
    raidState.delete(guild.id);
  }

  // --- 1. Account Age Check (Individual) ---
  const accountAgeMs = now - member.user.createdTimestamp;
  const accountAgeDaysActual = accountAgeMs / (1000 * 60 * 60 * 24);

  if (accountAgeDays > 0 && accountAgeDaysActual < accountAgeDays) {
    // Suspiciously new account
    console.log(`[Anti-Raid] New account detected: ${member.user.tag} (${accountAgeDaysActual.toFixed(1)} days old)`);
    
    if (action === 'kick' || action === 'ban') {
      try {
        if (action === 'kick') await member.kick('Anti-Raid: Account too new');
        if (action === 'ban') await member.ban({ reason: 'Anti-Raid: Account too new' });
        
        await logRaidAction(guild, member, action, `Account age < ${accountAgeDays} days`);
        return true; 
      } catch (e) {
        console.error('[Anti-Raid] Failed to take action on new account:', e);
      }
    }
  }

  // --- 2. Velocity Check (Join Spam) ---
  cleanHistory(guild.id);
  const history = joinHistory.get(guild.id);
  // Store object instead of just timestamp
  history.push({ id: member.id, time: now });
  joinHistory.set(guild.id, history);

  // If threshold exceeded
  if (history.length > joinThreshold) {
    console.warn(`[Anti-Raid] RAID DETECTED in ${guild.name}! (${history.length} joins/min)`);
    
    // Activate Raid Mode
    const durationMs = (lockdownDuration || 30) * 60000;
    raidState.set(guild.id, { active: true, expiresAt: now + durationMs });

    // Execute Mass Action
    if (action === 'lockdown') {
      // Pass the history so we can timeout the recent joiners too
      await enableIsolationMode(guild, history, lockdownDuration, notifyStaff);
      
      // Auto-lift logic
      setTimeout(async () => {
        const current = raidState.get(guild.id);
        if (current && current.active) {
           await disableIsolationMode(guild);
           raidState.delete(guild.id);
           console.log(`[Anti-Raid] Isolation Mode auto-lifted for ${guild.name}`);
        }
      }, durationMs);

    } else if (action === 'kick' || action === 'ban') {
      // Retroactively kick/ban the recent joiners who triggered this
      for (const entry of history) {
        try {
          const m = await guild.members.fetch(entry.id).catch(() => null);
          if (m) {
             if (action === 'kick') await m.kick('Anti-Raid: Velocity Trigger');
             if (action === 'ban') await m.ban({ reason: 'Anti-Raid: Velocity Trigger' });
          }
        } catch(e) {}
      }
    }
    
    // Log the raid event
    if (notifyStaff) {
      await notifyAdmins(guild, settings, history.length);
    }

    return true; // Raid detected
  }

  return false;
}

/**
 * Enable Isolation Mode (Targeted Lockdown)
 * Timeouts recent joiners and announces "Isolation Mode"
 * Does NOT restrict @everyone permissions anymore.
 */
async function enableIsolationMode(guild, recentJoiners, durationMinutes, notify) {
  try {
    console.log(`[Anti-Raid] Enabling Isolation Mode in ${guild.name}`);

    // 1. Timeout the recent joiners (the trigger group)
    let isolatedCount = 0;
    for (const entry of recentJoiners) {
      try {
        const member = await guild.members.fetch(entry.id).catch(() => null);
        if (member && member.manageable) {
          // Timeout for 24 hours (default isolation)
          await member.timeout(24 * 60 * 60 * 1000, 'Anti-Raid: Detected in Raid Wave');
          isolatedCount++;
        }
      } catch (e) {
        console.error(`Failed to timeout member ${entry.id}`, e);
      }
    }

    // 2. Notify
    if (notify) {
      const systemChannel = guild.systemChannel || guild.channels.cache.find(c => c.isTextBased() && c.permissionsFor(guild.members.me).has('SendMessages'));
      if (systemChannel) {
        await systemChannel.send({
          embeds: [{
            title: '🚨 ISOLATION MODE ACTIVATED',
            description: `**Raid Detected!**\nSystem has isolated ${isolatedCount} recent joiners.\nAny new accounts joining in the next ${durationMinutes} minutes will be automatically timed out.\n**Existing members are unaffected.**`,
            color: 0xffa500, // Orange
            timestamp: new Date()
          }]
        }).catch(() => null);
      }
    }
    
  } catch (error) {
    console.error('[Anti-Raid] Isolation Mode failed:', error);
  }
}

/**
 * Disable Isolation Mode
 * Just notifies that the coast is clear. 
 * We do NOT untimeout people automatically (safety precaution).
 */
async function disableIsolationMode(guild) {
  try {
    const systemChannel = guild.systemChannel || guild.channels.cache.find(c => c.isTextBased());
    if (systemChannel) {
      await systemChannel.send({
        embeds: [{
          title: '🛡️ Isolation Mode Lifted',
          description: 'Raid threat has subsided. New members can now join normally.',
          color: 0x00ff00, // Green
          timestamp: new Date()
        }]
      }).catch(() => null);
    }
  } catch (error) {
    console.error('[Anti-Raid] Lift Isolation failed:', error);
  }
}

async function notifyAdmins(guild, settings, joinCount) {
  if (settings.modLogChannelId) {
    const channel = guild.channels.cache.get(settings.modLogChannelId);
    if (channel) {
      await channel.send({
        embeds: [{
          title: '🛡️ Anti-Raid Triggered',
          description: `**High Join Velocity Detected!**\n${joinCount} users joined in the last minute.`,
          fields: [
            { name: 'Action Taken', value: settings.antiRaid.action.toUpperCase(), inline: true },
            { name: 'Threshold', value: `${settings.antiRaid.joinThreshold}/min`, inline: true }
          ],
          color: 0xff0000,
          timestamp: new Date()
        }]
      });
    }
  }
}

async function logRaidAction(guild, member, action, reason) {
  await ModerationLog.create({
    guildId: guild.id,
    userId: member.id,
    action: 'raid_defense',
    content: action,
    reason: reason,
    timestamp: new Date()
  });
}
