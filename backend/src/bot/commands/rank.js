import { SlashCommandBuilder, AttachmentBuilder } from 'discord.js';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { UserActivity } from '../../models/UserActivity.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import path from 'path';

// Optional: Register fonts if you have them locally
// GlobalFonts.registerFromPath(path.join(__dirname, '..', 'assets', 'fonts', 'Roboto-Regular.ttf'), 'Roboto');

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

  try {
    // Fetch User Activity
    const activity = await UserActivity.findOne({ guildId, userId: targetUser.id });
    
    if (!activity) {
      return interaction.editReply(`${targetUser.username} has no XP yet! Start chatting to earn XP.`);
    }

    // Calculate Rank
    const rank = await UserActivity.countDocuments({ guildId, xp: { $gt: activity.xp } }) + 1;
    
    // Fetch Settings for Customization
    const settings = await GuildSettings.findOne({ guildId });
    const config = settings?.leveling?.rankCard || {
      background: '#23272a',
      overlayOpacity: 0.7,
      textColor: '#ffffff',
      progressBarColor: '#5865F2'
    };

    // Calculate Progress
    const currentLevelXp = Math.pow(activity.level / 0.1, 2);
    const nextLevelXp = Math.pow((activity.level + 1) / 0.1, 2);
    const progress = (activity.xp - currentLevelXp) / (nextLevelXp - currentLevelXp);
    const xpNeeded = Math.floor(nextLevelXp - activity.xp);

    // --- CANVAS GENERATION ---
    const canvas = createCanvas(934, 282);
    const ctx = canvas.getContext('2d');

    // 1. Background
    ctx.fillStyle = config.background.startsWith('#') ? config.background : '#23272a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // If background is an image (URL), you'd load it here. Simplified for now.
    
    // Overlay
    ctx.fillStyle = `rgba(0, 0, 0, ${config.overlayOpacity})`;
    ctx.fillRect(20, 20, canvas.width - 40, canvas.height - 40);

    // 2. Avatar
    // Draw Circle for Avatar
    ctx.save();
    ctx.beginPath();
    ctx.arc(141, 141, 80, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.clip();
    
    // Load Avatar
    try {
        // const avatarURL = targetUser.displayAvatarURL({ extension: 'png', size: 256 });
        // const avatar = await loadImage(avatarURL);
        // ctx.drawImage(avatar, 61, 61, 160, 160);
        // Simulating avatar since we don't have network access in this snippet easily without fetch
        // In real bot, use loadImage from canvas
        ctx.fillStyle = '#7289da';
        ctx.fillRect(61, 61, 160, 160);
    } catch (e) {
        ctx.fillStyle = '#7289da';
        ctx.fillRect(61, 61, 160, 160);
    }
    ctx.restore();

    // Avatar Border
    ctx.strokeStyle = config.progressBarColor; // Use progress color for border
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(141, 141, 80, 0, Math.PI * 2, true);
    ctx.stroke();
    
    // Status Indicator (Online/DND/etc - simplified to just a circle)
    ctx.fillStyle = '#43b581'; // Online green
    ctx.beginPath();
    ctx.arc(200, 200, 20, 0, Math.PI * 2, true);
    ctx.fill();


    // 3. Text Info
    ctx.fillStyle = config.textColor;
    
    // Username
    ctx.font = 'bold 40px Arial';
    ctx.fillText(targetUser.username, 260, 120);
    
    // Discriminator / Tag
    ctx.font = '24px Arial';
    ctx.fillStyle = '#b9bbbe';
    ctx.fillText(`#${targetUser.discriminator || '0'}`, ctx.measureText(targetUser.username).width + 270, 120);

    // Rank & Level
    ctx.fillStyle = config.textColor;
    ctx.font = '24px Arial';
    ctx.fillText('RANK', 580, 80);
    
    ctx.font = 'bold 40px Arial';
    ctx.fillText(`#${rank}`, 660, 80);
    
    ctx.fillStyle = config.progressBarColor;
    ctx.font = '24px Arial';
    ctx.fillText('LEVEL', 780, 80);
    
    ctx.font = 'bold 40px Arial';
    ctx.fillText(`${activity.level}`, 860, 80);

    // XP Text
    ctx.fillStyle = '#b9bbbe';
    ctx.font = '24px Arial';
    const xpText = `${Math.floor(activity.xp)} / ${Math.floor(nextLevelXp)} XP`;
    ctx.fillText(xpText, 900 - ctx.measureText(xpText).width, 160);

    // 4. Progress Bar
    // Background Bar
    ctx.fillStyle = '#484b4e';
    ctx.beginPath();
    ctx.roundRect(260, 180, 640, 30, 15);
    ctx.fill();

    // Filled Bar
    ctx.fillStyle = config.progressBarColor;
    ctx.beginPath();
    // Clamp progress between 0 and 1
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const barWidth = 640 * clampedProgress;
    if (barWidth > 0) {
        ctx.roundRect(260, 180, barWidth, 30, 15);
        ctx.fill();
    }

    const attachment = new AttachmentBuilder(await canvas.encode('png'), { name: 'rank-card.png' });
    
    await interaction.editReply({ files: [attachment] });

  } catch (error) {
    console.error('Error generating rank card:', error);
    await interaction.editReply('❌ Failed to generate rank card.');
  }
}
