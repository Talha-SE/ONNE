import { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { config } from '../../config/config.js';

export const name = 'guildCreate';
export const once = false;

export async function execute(guild) {
  console.log(`✨ Joined new server: ${guild.name} (${guild.id})`);

  // Find a suitable channel to send the welcome message
  let targetChannel = null;

  // Try system channel first
  if (guild.systemChannel && guild.systemChannel.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages)) {
    targetChannel = guild.systemChannel;
  } else {
    // Find first text channel where bot can send messages
    const channels = guild.channels.cache
      .filter(channel => 
        channel.type === ChannelType.GuildText &&
        channel.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages)
      )
      .sort((a, b) => a.position - b.position);
    
    targetChannel = channels.first();
  }

  if (!targetChannel) {
    console.log(`⚠️ Could not find a channel to send welcome message in ${guild.name}`);
    return;
  }

  // Send welcome message
  try {
    const frontendUrls = config.api.frontendUrl ? config.api.frontendUrl.split(',').map(url => url.trim()) : [];
    const primaryUrl = frontendUrls.find(url => url.startsWith('http'));
    const dashboardUrl = primaryUrl ? `${primaryUrl}/dashboard` : null;
    const supportUrl = 'https://discord.gg/serveriq';

    const components = [];
    const buttons = [];

    if (dashboardUrl) {
      buttons.push(
        new ButtonBuilder()
          .setLabel('Dashboard')
          .setURL(dashboardUrl)
          .setStyle(ButtonStyle.Link)
          .setEmoji('⚙️')
      );
    }

    buttons.push(
      new ButtonBuilder()
        .setLabel('Support Server')
        .setURL(supportUrl)
        .setStyle(ButtonStyle.Link)
        .setEmoji('🛡️')
    );

    const row = new ActionRowBuilder().addComponents(buttons);
    components.push(row);

    const description = [
      `Nearly every setting can be configured per-server with absolutely zero paywalls!`,
      dashboardUrl ? `\n**⚙️ Web Dashboard**\nUse the [dashboard](${dashboardUrl}) to configure nearly every setting to your specific needs.` : '',
      `\n**🛡️ Advanced Moderation**\nAI-powered content analysis, automated workflows, and a fair appeals system.`,
      `\n**👋 Welcome & Goodbye**\nCustomizable welcome cards, AI greetings, and auto-role assignment.`,
      `\n**📊 Engagement & Analytics**\nTrack active users, message trends, and visualize your community's growth.`,
      `\n**❓ Need Help?**\nUse \`/help\` for more detailed command information or join our [Support Server](${supportUrl}).`
    ].filter(Boolean).join('\n');

    await targetChannel.send({
      embeds: [{
        color: 0x6366f1,
        title: `Thanks For Inviting ${guild.client.user.username}!`,
        description: description,
        footer: {
          text: 'ServerIQ • Powering Modern Communities',
          icon_url: guild.client.user.displayAvatarURL()
        },
        timestamp: new Date(),
        thumbnail: {
          url: guild.client.user.displayAvatarURL()
        }
      }],
      components: components
    });

    console.log(`✅ Sent welcome message to ${guild.name}`);
  } catch (error) {
    console.error(`❌ Failed to send welcome message to ${guild.name}:`, error);
  }

  // Log the guild count
  console.log(`📊 Now serving ${guild.client.guilds.cache.size} servers`);
}
