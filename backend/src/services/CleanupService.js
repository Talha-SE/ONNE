import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { GuildSettings } from '../models/GuildSettings.js';

const RUN_INTERVAL_MS = 5 * 60 * 1000;
const MAX_CHANNELS_PER_GUILD = 20;
const MAX_MESSAGES_PER_CHANNEL_SCAN = 500;

class CleanupService {
  constructor() {
    this.client = null;
    this.timer = null;
    this.running = false;
  }

  start(client) {
    if (this.timer) return;
    this.client = client;

    this.timer = setInterval(() => {
      this.runSweep().catch((error) => {
        console.error('Cleanup sweep error:', error);
      });
    }, RUN_INTERVAL_MS);

    // Run once shortly after startup
    setTimeout(() => {
      this.runSweep().catch((error) => {
        console.error('Initial cleanup sweep error:', error);
      });
    }, 15000);

    console.log(`[Cleanup] Service started. Interval: ${Math.round(RUN_INTERVAL_MS / 60000)} minutes`);
  }

  stop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  ageToMs(age = {}) {
    const value = Number(age.value) || 15;
    const unit = age.unit || 'minutes';

    if (unit === 'hours') return value * 60 * 60 * 1000;
    if (unit === 'days') return value * 24 * 60 * 60 * 1000;
    return value * 60 * 1000;
  }

  messageMatchesContentTypes(message, contentTypes) {
    const selected = {
      text: Boolean(contentTypes?.text),
      images: Boolean(contentTypes?.images),
      polls: Boolean(contentTypes?.polls),
      other: Boolean(contentTypes?.other),
    };

    const hasText = typeof message.content === 'string' && message.content.trim().length > 0;
    const hasImageAttachment = message.attachments?.some(
      (attachment) =>
        (typeof attachment.contentType === 'string' && attachment.contentType.startsWith('image/')) ||
        attachment.height != null
    );
    const hasNonImageAttachment = message.attachments?.some(
      (attachment) =>
        !(
          (typeof attachment.contentType === 'string' && attachment.contentType.startsWith('image/')) ||
          attachment.height != null
        )
    );
    const hasPoll = Boolean(message.poll);
    const hasOther =
      Boolean(hasNonImageAttachment) ||
      Boolean(message.embeds?.length) ||
      Boolean(message.stickers?.size) ||
      Boolean(message.components?.length) ||
      (!hasText && !hasImageAttachment && !hasPoll);

    return (
      (selected.text && hasText) ||
      (selected.images && hasImageAttachment) ||
      (selected.polls && hasPoll) ||
      (selected.other && hasOther)
    );
  }

  async hasExcludedRole(message, guild, excludedRoleIds, memberRoleCache) {
    if (!excludedRoleIds?.length || !message.author?.id) return false;
    if (memberRoleCache.has(message.author.id)) {
      return memberRoleCache.get(message.author.id);
    }

    let member = message.member || null;
    if (!member) {
      member = await guild.members.fetch(message.author.id).catch(() => null);
    }

    const memberRoleIds = member?.roles?.cache ? new Set(member.roles.cache.map((role) => role.id)) : new Set();
    const matched = excludedRoleIds.some((roleId) => memberRoleIds.has(roleId));
    memberRoleCache.set(message.author.id, matched);
    return matched;
  }

  async isEligibleMessage(message, cutoff, targets, contentTypes, guild, excludedRoleIds, memberRoleCache) {
    if (!message || !message.createdTimestamp) return false;
    if (message.pinned) return false;
    if (message.createdTimestamp > cutoff) return false;
    if (!this.messageMatchesContentTypes(message, contentTypes)) return false;
    if (await this.hasExcludedRole(message, guild, excludedRoleIds, memberRoleCache)) return false;
    if (message.author?.bot && targets.botMessages) return true;
    if (!message.author?.bot && targets.userMessages) return true;
    return false;
  }

  async collectChannelMessagesForDeletion(channel, cutoff, targets, contentTypes, guild, excludedRoleIds, memberRoleCache) {
    const deletable = [];
    let scanned = 0;
    let before = undefined;

    while (scanned < MAX_MESSAGES_PER_CHANNEL_SCAN) {
      const batchSize = Math.min(100, MAX_MESSAGES_PER_CHANNEL_SCAN - scanned);
      const batch = await channel.messages.fetch({ limit: batchSize, before }).catch(() => null);
      if (!batch || batch.size === 0) break;

      const batchMessages = [...batch.values()];
      scanned += batchMessages.length;
      before = batchMessages[batchMessages.length - 1]?.id;

      for (const msg of batchMessages) {
        if (await this.isEligibleMessage(msg, cutoff, targets, contentTypes, guild, excludedRoleIds, memberRoleCache)) {
          deletable.push(msg);
        }
      }
    }

    return deletable;
  }

  async runGuildCleanup(settings) {
    const guildId = settings.guildId;
    const guild = this.client.guilds.cache.get(guildId);
    if (!guild) return { deleted: 0, error: 'Guild not found in cache' };

    const me = guild.members.me || (await guild.members.fetchMe().catch(() => null));
    if (!me) return { deleted: 0, error: 'Bot member not found' };
    if (!me.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return { deleted: 0, error: 'Bot missing Manage Messages permission' };
    }

    const cleanup = settings.cleanup || {};
    const ageMs = this.ageToMs(cleanup.age);
    const cutoff = Date.now() - ageMs;
    const targets = cleanup.targets || { userMessages: true, botMessages: false };
    const contentTypes = cleanup.contentTypes || { text: true, images: true, polls: true, other: true };
    const excludedRoleIds = Array.isArray(cleanup.excludedRoleIds) ? cleanup.excludedRoleIds : [];
    const memberRoleCache = new Map();

    let candidateChannels = [];
    if (cleanup.scope === 'all') {
      candidateChannels = guild.channels.cache
        .filter((ch) => ch.isTextBased() && !ch.isThread() && ch.type !== ChannelType.GuildCategory)
        .map((ch) => ch);
    } else {
      candidateChannels = (cleanup.channels || [])
        .map((id) => guild.channels.cache.get(id))
        .filter((ch) => ch && ch.isTextBased() && !ch.isThread());
    }

    const channels = candidateChannels.slice(0, MAX_CHANNELS_PER_GUILD);
    let deletedCount = 0;

    for (const channel of channels) {
      const perms = channel.permissionsFor(me);
      if (!perms?.has(PermissionFlagsBits.ViewChannel)) continue;
      if (!perms?.has(PermissionFlagsBits.ReadMessageHistory)) continue;
      if (!perms?.has(PermissionFlagsBits.ManageMessages)) continue;

      const deletable = await this.collectChannelMessagesForDeletion(
        channel,
        cutoff,
        targets,
        contentTypes,
        guild,
        excludedRoleIds,
        memberRoleCache
      );
      for (const message of deletable) {
        try {
          await message.delete('Automated cleanup policy');
          deletedCount += 1;
        } catch (error) {
          // Ignore per-message failures; continue with other messages
        }
      }
    }

    return { deleted: deletedCount, error: null };
  }

  async runSweep() {
    if (!this.client || this.running) return;
    this.running = true;

    try {
      const activeSettings = await GuildSettings.find({
        'cleanup.enabled': true,
      });

      for (const settings of activeSettings) {
        const result = await this.runGuildCleanup(settings);
        settings.cleanup.lastRunAt = new Date();
        settings.cleanup.lastDeletedCount = result.deleted || 0;
        settings.cleanup.lastError = result.error || null;
        await settings.save().catch(() => null);

        if (result.error) {
          console.warn(`[Cleanup] ${settings.guildId}: ${result.error}`);
        } else if ((result.deleted || 0) > 0) {
          console.log(`[Cleanup] ${settings.guildId}: deleted ${result.deleted} messages`);
        }
      }
    } catch (error) {
      console.error('Cleanup run failed:', error);
    } finally {
      this.running = false;
    }
  }
}

export default new CleanupService();
