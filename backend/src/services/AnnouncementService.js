import { EmbedBuilder } from 'discord.js';

export const AnnouncementService = {
  /**
   * Send an announcement or reminder to the specified channels
   * @param {Object} client - Discord Client instance
   * @param {Object} announcement - Announcement document/object
   */
  async sendAnnouncement(client, announcement) {
    try {
      const guild = client.guilds.cache.get(announcement.guildId);
      if (!guild) {
        console.error(`Guild ${announcement.guildId} not found for announcement ${announcement._id}`);
        // If guild is gone, maybe mark as failed or cancelled?
        return false;
      }

      // Construct payload
      const payload = { content: announcement.content || '' };

      // Mentions
      if (announcement.mentions && announcement.mentions.length > 0) {
        const mentionStrings = announcement.mentions.map(id => `<@&${id}>`);
        payload.content = `${mentionStrings.join(' ')}\n${payload.content}`;
      }

      // Embed
      if (announcement.embed && (announcement.embed.title || announcement.embed.description || announcement.embed.image)) {
        const embedBuilder = new EmbedBuilder();
        if (announcement.embed.title) embedBuilder.setTitle(announcement.embed.title);
        if (announcement.embed.color) embedBuilder.setColor(announcement.embed.color);
        if (announcement.embed.image) embedBuilder.setImage(announcement.embed.image);
        if (announcement.embed.footer) embedBuilder.setFooter({ text: announcement.embed.footer });
        
        payload.embeds = [embedBuilder];
      }

      // Send to all channels
      const sendPromises = announcement.channelIds.map(async (channelId) => {
        const channel = guild.channels.cache.get(channelId);
        if (channel && channel.isTextBased()) {
          try {
            const msg = await channel.send(payload);
            
            // Auto-Publish (Cross-Post) if it's an announcement channel
            if (announcement.crossPost && channel.type === 5) { // 5 is GuildAnnouncement
              try {
                await msg.crosspost();
              } catch (err) {
                console.warn(`Failed to crosspost message in channel ${channelId}:`, err);
              }
            }
            return true;
          } catch (err) {
            console.error(`Failed to send to channel ${channelId}:`, err);
            return false;
          }
        }
        return false;
      });

      await Promise.all(sendPromises);
      return true;

    } catch (error) {
      console.error(`Error sending announcement ${announcement._id}:`, error);
      return false;
    }
  },

  /**
   * Calculate the next run time for a recurring announcement
   * @param {Date} currentScheduledFor 
   * @param {String} interval - 'daily', 'weekly', 'monthly'
   * @param {String} timezone - Timezone string (e.g. 'UTC', 'America/New_York')
   * @returns {Date} Next scheduled date
   */
  calculateNextRun(currentScheduledFor, interval, timezone = 'UTC') {
    // Basic implementation - for full timezone support, consider using date-fns-tz or moment-timezone
    // For now, we'll use simple Date manipulation which works well for daily/weekly/monthly in UTC
    // or local server time. If timezone support is critical, we should add a library.
    
    // Assuming simple addition for now to keep it dependency-free if possible,
    // but correct timezone handling usually requires a library.
    
    const nextDate = new Date(currentScheduledFor);
    
    switch (interval) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
    }
    
    return nextDate;
  }
};
