import { ScheduledAnnouncement } from '../models/ScheduledAnnouncement.js';

export const AnnouncementEngagementService = {
  /**
   * Sync reaction totals for an announcement message using current Discord counts.
   * This keeps DB totals aligned even when reactions are added/removed quickly.
   */
  async syncReactionsForMessage(message) {
    if (!message?.guild?.id || !message?.id) return;

    try {
      const announcement = await ScheduledAnnouncement.findOne({
        guildId: message.guild.id,
        'sentMessages.messageId': message.id,
      });

      if (!announcement) return;

      const currentMessageReactionCount = message.reactions.cache.reduce(
        (sum, reaction) => sum + (reaction.count || 0),
        0
      );

      const sentMessage = announcement.sentMessages.find((m) => m.messageId === message.id);
      const previousMessageReactionCount = sentMessage?.reactions || 0;
      const delta = currentMessageReactionCount - previousMessageReactionCount;

      const existingTotal = announcement.engagementStats?.reactions || 0;
      const nextTotal = Math.max(0, existingTotal + delta);

      await ScheduledAnnouncement.updateOne(
        { _id: announcement._id, 'sentMessages.messageId': message.id },
        {
          $set: {
            'engagementStats.reactions': nextTotal,
            'sentMessages.$.reactions': currentMessageReactionCount,
          },
        }
      );
    } catch (error) {
      console.error('Error syncing announcement reactions:', error);
    }
  },
};
