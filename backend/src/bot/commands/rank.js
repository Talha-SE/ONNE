import { SlashCommandBuilder, AttachmentBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { generateRankCard } from '../utils/rankCardGenerator.js';
import { UserActivity } from '../../models/UserActivity.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { LocalizationService } from '../../services/LocalizationService.js';
import { config as botConfig } from '../../config/config.js';
import path from 'path';

export const data = new SlashCommandBuilder()
  .setName('rank')
  .setDescription('Check your or another user\'s rank card')
  .addUserOption(option => 
    option.setName('user')
      .setDescription('The user to check rank for')
      .setRequired(false)
  );

export async function execute(interaction) {
  await interaction.deferReply();

  const targetUser = interaction.options.getUser('user') || interaction.user;
  const guildId = interaction.guild.id;

  // Attempt to resolve GuildMember for nickname support
  let targetMember = interaction.options.getMember('user');
  if (!targetMember && interaction.guild) {
    if (targetUser.id === interaction.user.id) {
      targetMember = interaction.member;
    } else {
      try {
        targetMember = await interaction.guild.members.fetch(targetUser.id);
      } catch (e) {
        // Ignore fetch error, user might not be in guild
      }
    }
  }
  const target = targetMember || targetUser;

  try {
    // Fetch Settings for Customization and Language
    const settings = await GuildSettings.findOne({ guildId }).lean();
    const lang = settings?.language || 'en';

    // Fetch User Activity
    const activity = await UserActivity.findOne({ guildId, userId: targetUser.id });
    
    if (!activity) {
      return interaction.editReply(LocalizationService.get('rank_no_xp', lang, { user: targetUser.username }));
    }

    // Calculate Rank
    const rank = await UserActivity.countDocuments({ guildId, xp: { $gt: activity.xp } }) + 1;
    
    // Generate Rank Card
    const cardBuffer = await generateRankCard(target, activity, settings, rank);
    const attachment = new AttachmentBuilder(cardBuffer, { name: 'rank-card.png' });
    
    // Create View Leaderboard Button
    const components = [];
    const frontendUrls = botConfig.api.frontendUrl ? botConfig.api.frontendUrl.split(',').map(url => url.trim()) : [];
    const primaryUrl = frontendUrls.find(url => url.startsWith('http'));
    
    if (primaryUrl) {
      const leaderboardUrl = `${primaryUrl}/leaderboard/${guildId}`;
      
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setLabel(LocalizationService.get('level_view_leaderboard', lang))
            .setStyle(ButtonStyle.Link)
            .setURL(leaderboardUrl)
        );
      components.push(row);
    }
    
    await interaction.editReply({ files: [attachment], components });

  } catch (error) {
    console.error('Error generating rank card:', error);
    const settings = await GuildSettings.findOne({ guildId }).lean();
    const lang = settings?.language || 'en';
    await interaction.editReply(LocalizationService.get('rank_error', lang));
  }
}
