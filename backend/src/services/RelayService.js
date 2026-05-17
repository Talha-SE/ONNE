import { WebhookClient } from 'discord.js';
import BridgeEvent from '../models/BridgeEvent.js';
import BridgeProfile from '../models/BridgeProfile.js';

class RelayService {
  constructor() {
    this.relayCooldownMs = 750;
    this.lastRelayByUserChannel = new Map();
    this.cooldownPruneMs = 60 * 1000;
    this.lastPruneAt = 0;
  }

  isRateLimited(message) {
    const key = `${message.channel.id}:${message.author.id}`;
    const now = Date.now();
    if (now - this.lastPruneAt >= this.cooldownPruneMs) {
      for (const [entryKey, ts] of this.lastRelayByUserChannel) {
        if (now - ts > this.cooldownPruneMs) {
          this.lastRelayByUserChannel.delete(entryKey);
        }
      }
      this.lastPruneAt = now;
    }
    const last = this.lastRelayByUserChannel.get(key) || 0;
    if ((now - last) < this.relayCooldownMs) return true;
    this.lastRelayByUserChannel.set(key, now);
    return false;
  }

  async handleMessage(message) {
    if (message.author.bot || message.webhookId) return;
    if (this.isRateLimited(message)) return;

    try {
      const event = await BridgeEvent.findOne({
        status: 'active',
        'participatingGuilds.bridgeChannelId': message.channel.id,
      });
      if (!event) return;

      const hostProfile = await BridgeProfile.findOne({ guildId: event.hostGuildId });
      if (hostProfile?.safetySettings?.minAccountAgeDays) {
        const ageDays = (Date.now() - message.author.createdTimestamp) / (1000 * 60 * 60 * 24);
        if (ageDays < hostProfile.safetySettings.minAccountAgeDays) return;
      }

      const contentParts = [];
      if (message.content?.trim()) contentParts.push(message.content.trim());
      if (message.attachments?.size) {
        const attachmentLinks = Array.from(message.attachments.values())
          .slice(0, 4)
          .map((a) => a.url);
        if (attachmentLinks.length) {
          contentParts.push(attachmentLinks.join('\n'));
        }
      }

      const finalContent = contentParts.join('\n').trim().slice(0, 1900);
      if (!finalContent) return;

      const username = `${message.author.username} (${message.guild.name})`;
      const avatarURL = message.author.displayAvatarURL();
      const targets = event.participatingGuilds.filter((p) => p.bridgeChannelId !== message.channel.id);

      let successCount = 0;
      let failureCount = 0;

      for (const target of targets) {
        if (!target.webhookId || !target.webhookToken) continue;

        try {
          const webhookClient = new WebhookClient({ id: target.webhookId, token: target.webhookToken });
          await webhookClient.send({
            content: finalContent,
            username,
            avatarURL,
            allowedMentions: { parse: [] },
          });
          successCount += 1;
        } catch (err) {
          failureCount += 1;
          console.error(`Bridge relay failed for guild ${target.guildId}:`, err.message);
        }
      }

      await BridgeEvent.updateOne(
        { _id: event._id },
        {
          $inc: {
            'stats.messageCount': 1,
            'stats.relaySuccessCount': successCount,
            'stats.relayFailureCount': failureCount,
          },
        }
      );
    } catch (error) {
      console.error('Bridge relay error:', error);
    }
  }
}

export default new RelayService();
