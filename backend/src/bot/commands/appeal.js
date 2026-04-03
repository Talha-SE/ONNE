import { SlashCommandBuilder } from 'discord.js';
import { ModerationAppeal } from '../../models/ModerationAppeal.js';
import { ModerationLog } from '../../models/ModerationLog.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';

export const data = new SlashCommandBuilder()
  .setName('appeal')
  .setDescription('Appeal a moderation action')
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Why do you think this was a mistake?')
      .setRequired(true)
      .setMaxLength(500)
  );

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const reason = interaction.options.getString('reason');
    const userId = interaction.user.id;
    const guildId = interaction.guild.id;

    // Find the most recent moderation action for this user
    const recentLog = await ModerationLog.findOne({
      guildId,
      userId,
      action: 'deleted',
    }).sort({ timestamp: -1 });

    if (!recentLog) {
      return await interaction.editReply({
        content: 'No recent moderation actions found. Appeals must be submitted within a reasonable time after the action.',
      });
    }

    // Check if already appealed
    const existingAppeal = await ModerationAppeal.findOne({
      guildId,
      userId,
      messageId: recentLog.messageId,
    });

    if (existingAppeal) {
      return await interaction.editReply({
        embeds: [{
          title: 'Appeal Already Submitted',
          description: `Your appeal for this action is **${existingAppeal.status}**.`,
          color: existingAppeal.status === 'pending' ? 0xffa500
            : existingAppeal.status === 'approved' ? 0x00ff00 : 0xff0000,
          fields: [
            { name: 'Status', value: existingAppeal.status.toUpperCase(), inline: true },
            { name: 'Submitted', value: `<t:${Math.floor(existingAppeal.createdAt.getTime() / 1000)}:R>`, inline: true },
            { name: 'Your Reason', value: existingAppeal.appealReason },
          ],
          timestamp: new Date(),
        }],
      });
    }

    // Create new appeal
    const appeal = await ModerationAppeal.create({
      guildId,
      userId,
      channelId: recentLog.channelId,
      messageId: recentLog.messageId,
      originalContent: recentLog.content,
      flagReason: recentLog.analysis?.explanation || 'Content moderation',
      flagScore: recentLog.analysis?.score || 0,
      flagCategories: recentLog.analysis?.categories || [],
      appealReason: reason,
      status: 'pending',
    });

    await interaction.editReply({
      embeds: [{
        title: 'Appeal Submitted',
        description: 'Your appeal has been submitted to the moderation team.',
        color: 0x00ff00,
        fields: [
          { name: 'Appeal ID', value: appeal._id.toString(), inline: true },
          { name: 'Status', value: 'PENDING', inline: true },
          { name: 'Your Reason', value: reason },
          {
            name: 'What happens next?',
            value: 'Our moderation team will review your appeal. You will be notified when a decision is made.',
          },
        ],
        timestamp: new Date(),
      }],
    });

    // Notify moderators
    const settings = await import('../../models/GuildSettings.js').then((m) => m.GuildSettings);
    const guildSettings = await settings.findOne({ guildId });

    if (guildSettings?.modLogChannelId) {
      const modChannel = interaction.guild.channels.cache.get(guildSettings.modLogChannelId);
      if (modChannel) {
        await sendBrandedMessage(
          modChannel,
          {
            embeds: [{
              title: 'New Appeal Submitted',
              color: 0xffa500,
              fields: [
                { name: 'User', value: `${interaction.user.tag} (${userId})`, inline: true },
                { name: 'Appeal ID', value: appeal._id.toString(), inline: true },
                { name: 'Original Score', value: `${(recentLog.analysis?.score * 100 || 0).toFixed(1)}%`, inline: true },
                { name: 'Categories', value: recentLog.analysis?.categories?.join(', ') || 'N/A' },
                { name: 'Original Content', value: `\`\`\`${recentLog.content.substring(0, 500)}\`\`\`` },
                { name: 'Flag Reason', value: recentLog.analysis?.explanation || 'N/A' },
                { name: "User's Appeal", value: reason },
                {
                  name: 'Actions',
                  value: `Use /reviewappeal ${appeal._id} to review this appeal`,
                },
              ],
              timestamp: new Date(),
            }],
          },
          {
            guildId,
            settings: guildSettings,
            useWebhook: true,
          }
        );
      }
    }
  } catch (error) {
    console.error('Error in appeal command:', error);
    await interaction.editReply({
      content: 'An error occurred while submitting your appeal. Please try again later.',
      ephemeral: true,
    });
  }
}
