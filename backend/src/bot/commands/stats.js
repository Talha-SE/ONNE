import { SlashCommandBuilder } from 'discord.js';
import { MessageLog } from '../../models/MessageLog.js';

export const data = new SlashCommandBuilder()
  .setName('stats')
  .setDescription('View server statistics')
  .setDefaultMemberPermissions(0x8); // Administrator only

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const guildId = interaction.guild.id;
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get message counts
    const totalMessages = await MessageLog.countDocuments({
      guildId,
      timestamp: { $gte: thirtyDaysAgo },
    });

    // Get active users
    const activeUsers = await MessageLog.aggregate([
      {
        $match: {
          guildId,
          timestamp: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: '$userId',
          messageCount: { $sum: 1 },
        },
      },
      { $sort: { messageCount: -1 } },
      { $limit: 5 },
    ]);

    // Get channel activity
    const channelActivity = await MessageLog.aggregate([
      {
        $match: {
          guildId,
          timestamp: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: '$channelId',
          messageCount: { $sum: 1 },
        },
      },
      { $sort: { messageCount: -1 } },
    ]);

    // Find dead channels
    const allChannels = interaction.guild.channels.cache
      .filter(c => c.isTextBased())
      .map(c => c.id);
    
    const activeChannelIds = new Set(channelActivity.map(c => c._id));
    const deadChannels = allChannels.filter(id => !activeChannelIds.has(id));

    // Format active users
    const activeUsersText = await Promise.all(
      activeUsers.map(async (u, i) => {
        const user = await interaction.guild.members.fetch(u._id).catch(() => null);
        return user 
          ? `${i + 1}. ${user.user.tag}: ${u.messageCount} messages`
          : `${i + 1}. Unknown User: ${u.messageCount} messages`;
      })
    );

    // Format top channels
    const topChannels = channelActivity.slice(0, 5).map((c, i) => {
      const channel = interaction.guild.channels.cache.get(c._id);
      return channel 
        ? `${i + 1}. ${channel.name}: ${c.messageCount} messages`
        : `${i + 1}. Unknown: ${c.messageCount} messages`;
    });

    await interaction.editReply({
      embeds: [{
        title: '📊 Server Statistics (Last 30 Days)',
        color: 0x5865f2,
        fields: [
          {
            name: '💬 Total Messages',
            value: totalMessages.toLocaleString(),
            inline: true,
          },
          {
            name: '👥 Total Members',
            value: interaction.guild.memberCount.toLocaleString(),
            inline: true,
          },
          {
            name: '📺 Total Channels',
            value: allChannels.length.toString(),
            inline: true,
          },
          {
            name: '🔥 Most Active Users',
            value: activeUsersText.length > 0 
              ? activeUsersText.join('\n') 
              : 'No activity recorded',
          },
          {
            name: '🏆 Most Active Channels',
            value: topChannels.length > 0 
              ? topChannels.join('\n') 
              : 'No activity recorded',
          },
          {
            name: '💀 Dead Channels',
            value: deadChannels.length > 0
              ? `${deadChannels.length} channels with no activity`
              : 'All channels are active!',
          },
        ],
        timestamp: new Date(),
      }],
    });
  } catch (error) {
    console.error('Error in stats command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while fetching statistics.',
    });
  }
}
