import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { ModerationAppeal } from '../../models/ModerationAppeal.js';

export const data = new SlashCommandBuilder()
  .setName('reviewappeal')
  .setDescription('Review a moderation appeal')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addStringOption(option =>
    option
      .setName('appealid')
      .setDescription('The appeal ID to review')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('decision')
      .setDescription('Your decision')
      .setRequired(true)
      .addChoices(
        { name: 'Approve', value: 'approved' },
        { name: 'Reject', value: 'rejected' },
        { name: 'Under Review', value: 'under_review' }
      )
  )
  .addStringOption(option =>
    option
      .setName('notes')
      .setDescription('Review notes (optional)')
      .setRequired(false)
      .setMaxLength(500)
  );

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const appealId = interaction.options.getString('appealid');
    const decision = interaction.options.getString('decision');
    const notes = interaction.options.getString('notes');

    // Find the appeal
    const appeal = await ModerationAppeal.findById(appealId);

    if (!appeal) {
      return await interaction.editReply({
        content: '❌ Appeal not found. Please check the Appeal ID.',
      });
    }

    if (appeal.guildId !== interaction.guild.id) {
      return await interaction.editReply({
        content: '❌ This appeal is from a different server.',
      });
    }

    if (appeal.status !== 'pending' && appeal.status !== 'under_review') {
      return await interaction.editReply({
        content: `❌ This appeal has already been ${appeal.status}.`,
      });
    }

    // Update appeal
    appeal.status = decision;
    appeal.reviewedBy = interaction.user.id;
    appeal.reviewNotes = notes || '';
    appeal.reviewedAt = new Date();
    await appeal.save();

    // Notify the user
    try {
      const user = await interaction.client.users.fetch(appeal.userId);
      const decisionEmbed = {
        title: decision === 'approved' ? '✅ Appeal Approved' : 
               decision === 'rejected' ? '❌ Appeal Rejected' :
               '🔄 Appeal Under Review',
        description: `Your appeal for content moderation has been **${decision}**.`,
        color: decision === 'approved' ? 0x00ff00 : 
               decision === 'rejected' ? 0xff0000 : 0xffa500,
        fields: [
          { name: 'Appeal ID', value: appealId, inline: true },
          { name: 'Decision', value: decision.toUpperCase(), inline: true },
          { name: 'Reviewed By', value: `${interaction.user.tag}`, inline: true },
        ],
        timestamp: new Date(),
      };

      if (notes) {
        decisionEmbed.fields.push({
          name: 'Moderator Notes',
          value: notes,
        });
      }

      if (decision === 'approved') {
        decisionEmbed.fields.push({
          name: 'What this means',
          value: 'Your original message was deemed acceptable. We apologize for any inconvenience.',
        });
      } else if (decision === 'rejected') {
        decisionEmbed.fields.push({
          name: 'What this means',
          value: 'After review, we\'ve determined the moderation action was appropriate. Please review our community guidelines.',
        });
      }

      await user.send({ embeds: [decisionEmbed] }).catch(() => null);
    } catch (error) {
      console.error('Failed to notify user:', error);
    }

    // Confirm to moderator
    await interaction.editReply({
      embeds: [{
        title: '✅ Appeal Reviewed',
        description: `Appeal has been marked as **${decision}**.`,
        color: 0x00ff00,
        fields: [
          { name: 'Appeal ID', value: appealId },
          { name: 'User', value: `<@${appeal.userId}>` },
          { name: 'Decision', value: decision.toUpperCase() },
          { name: 'Notes', value: notes || 'None' },
        ],
        timestamp: new Date(),
      }],
    });

  } catch (error) {
    console.error('Error in reviewappeal command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while reviewing the appeal.',
    });
  }
}
