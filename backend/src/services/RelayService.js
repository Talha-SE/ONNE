import { WebhookClient } from 'discord.js';
import BridgeEvent from '../models/BridgeEvent.js';
import BridgeProfile from '../models/BridgeProfile.js';

class RelayService {
  async handleMessage(message) {
    // Ignore bots and webhooks
    if (message.author.bot || message.webhookId) return;

    try {
      // Find if this channel is part of an active bridge event
      const event = await BridgeEvent.findOne({
        'participatingGuilds.bridgeChannelId': message.channel.id,
        status: 'active'
      });

      if (!event) return;

      // --- Safety Checks ---
      const hostProfile = await BridgeProfile.findOne({ guildId: event.hostGuildId });
      if (hostProfile?.safetySettings?.minAccountAgeDays) {
        const accountAgeDays = (Date.now() - message.author.createdTimestamp) / (1000 * 60 * 60 * 24);
        if (accountAgeDays < hostProfile.safetySettings.minAccountAgeDays) {
            // Silently ignore or maybe react? Silent is better for anti-raid.
            return;
        }
      }

      // --- Analytics ---
      // Increment message count (fire and forget update)
      BridgeEvent.updateOne({ _id: event._id }, { $inc: { 'stats.messageCount': 1 } }).exec();

      // Prepare payload
      const username = `${message.author.username} (${message.guild.name})`;
      const avatarURL = message.author.displayAvatarURL();
      const content = message.content;
      
      // Filter out the current guild to avoid echoing
      const targets = event.participatingGuilds.filter(p => p.bridgeChannelId !== message.channel.id);

      // Relay to all other guilds
      for (const target of targets) {
        if (target.webhookId && target.webhookToken) {
          try {
            const webhookClient = new WebhookClient({ id: target.webhookId, token: target.webhookToken });
            
            await webhookClient.send({
              content: content,
              username: username,
              avatarURL: avatarURL,
              allowedMentions: { parse: [] } // Disable pings for safety
            });
          } catch (err) {
            console.error(`Failed to relay message to guild ${target.guildId}:`, err);
          }
        }
      }
    } catch (error) {
      console.error('Relay Error:', error);
    }
  }
}

export default new RelayService();
