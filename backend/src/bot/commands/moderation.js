import { SlashCommandBuilder, ChannelType, PermissionFlagsBits } from 'discord.js';
import { ChannelModeration } from '../../models/ChannelModeration.js';

export const data = new SlashCommandBuilder()
  .setName('moderation')
  .setDescription('Configure per-channel moderation settings')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(subcommand =>
    subcommand
      .setName('setchannel')
      .setDescription('Configure moderation for a specific channel')
      .addChannelOption(option =>
        option
          .setName('channel')
          .setDescription('The channel to configure')
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('style')
          .setDescription('Moderation style')
          .setRequired(true)
          .addChoices(
            { name: 'Lenient - More relaxed, focus on severe issues', value: 'lenient' },
            { name: 'Balanced - Standard moderation', value: 'balanced' },
            { name: 'Strict - Stricter moderation standards', value: 'strict' }
          )
      )
      .addStringOption(option =>
        option
          .setName('type')
          .setDescription('Channel type/purpose')
          .setRequired(false)
          .addChoices(
            { name: 'General', value: 'general' },
            { name: 'Casual/Memes', value: 'casual' },
            { name: 'Professional', value: 'professional' },
            { name: 'Gaming', value: 'gaming' },
            { name: 'Support', value: 'support' }
          )
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('viewchannel')
      .setDescription('View moderation settings for a channel')
      .addChannelOption(option =>
        option
          .setName('channel')
          .setDescription('The channel to view')
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('toggle')
      .setDescription('Enable or disable moderation for a channel')
      .addChannelOption(option =>
        option
          .setName('channel')
          .setDescription('The channel to toggle')
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(true)
      )
      .addBooleanOption(option =>
        option
          .setName('enabled')
          .setDescription('Enable or disable moderation')
          .setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('list')
      .setDescription('List all channel moderation settings')
  );

export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();

  try {
    switch (subcommand) {
      case 'setchannel': {
        const channel = interaction.options.getChannel('channel');
        const style = interaction.options.getString('style');
        const type = interaction.options.getString('type') || 'general';

        let settings = await ChannelModeration.findOne({
          guildId: interaction.guild.id,
          channelId: channel.id,
        });

        if (!settings) {
          settings = new ChannelModeration({
            guildId: interaction.guild.id,
            channelId: channel.id,
          });
        }

        settings.moderationStyle = style;
        settings.channelType = type;
        await settings.save();

        await interaction.reply({
          embeds: [{
            title: '✅ Channel Moderation Configured',
            color: 0x00ff00,
            fields: [
              { name: 'Channel', value: channel.toString(), inline: true },
              { name: 'Style', value: style.toUpperCase(), inline: true },
              { name: 'Type', value: type, inline: true },
              {
                name: 'Style Details',
                value: style === 'lenient' ? 
                  '🟢 More relaxed - Focus on severe violations only' :
                  style === 'strict' ?
                  '🔴 Stricter enforcement - Lower tolerance for violations' :
                  '🟡 Balanced - Standard moderation rules',
              },
              {
                name: 'AI Context',
                value: `The AI will understand this is a ${type} channel and moderate accordingly with a ${style} approach.`,
              },
            ],
          }],
          ephemeral: true,
        });
        break;
      }

      case 'viewchannel': {
        const channel = interaction.options.getChannel('channel');
        
        const settings = await ChannelModeration.findOne({
          guildId: interaction.guild.id,
          channelId: channel.id,
        });

        if (!settings) {
          return await interaction.reply({
            content: `ℹ️ ${channel.toString()} is using default moderation settings (Balanced).`,
            ephemeral: true,
          });
        }

        await interaction.reply({
          embeds: [{
            title: '⚙️ Channel Moderation Settings',
            description: channel.toString(),
            color: 0x5865f2,
            fields: [
              { 
                name: 'Status', 
                value: settings.enabled ? '✅ Enabled' : '❌ Disabled', 
                inline: true 
              },
              { 
                name: 'Style', 
                value: settings.moderationStyle.toUpperCase(), 
                inline: true 
              },
              { 
                name: 'Type', 
                value: settings.channelType, 
                inline: true 
              },
              {
                name: 'Auto Actions',
                value: `Delete Message: ${settings.autoActions.deleteMessage ? '✅' : '❌'}\n` +
                       `Send Rewrite Suggestions: ${settings.autoActions.sendRewriteSuggestion ? '✅' : '❌'}\n` +
                       `Notify Moderators: ${settings.autoActions.notifyModerators ? '✅' : '❌'}\n` +
                       `Warn User: ${settings.autoActions.warnUser ? '✅' : '❌'}`,
              },
              {
                name: 'Custom Threshold',
                value: settings.customThreshold ? 
                  `${(settings.customThreshold * 100).toFixed(0)}%` : 
                  'Using guild default',
                inline: true,
              },
            ],
            timestamp: new Date(),
          }],
          ephemeral: true,
        });
        break;
      }

      case 'toggle': {
        const channel = interaction.options.getChannel('channel');
        const enabled = interaction.options.getBoolean('enabled');

        let settings = await ChannelModeration.findOne({
          guildId: interaction.guild.id,
          channelId: channel.id,
        });

        if (!settings) {
          settings = new ChannelModeration({
            guildId: interaction.guild.id,
            channelId: channel.id,
          });
        }

        settings.enabled = enabled;
        await settings.save();

        await interaction.reply({
          embeds: [{
            title: enabled ? '✅ Moderation Enabled' : '⚠️ Moderation Disabled',
            description: `Moderation has been ${enabled ? 'enabled' : 'disabled'} for ${channel.toString()}`,
            color: enabled ? 0x00ff00 : 0xffa500,
          }],
          ephemeral: true,
        });
        break;
      }

      case 'list': {
        const settings = await ChannelModeration.find({
          guildId: interaction.guild.id,
        });

        if (settings.length === 0) {
          return await interaction.reply({
            content: 'ℹ️ No custom channel moderation settings. All channels use default settings.',
            ephemeral: true,
          });
        }

        const settingsList = settings.map(s => {
          const channel = interaction.guild.channels.cache.get(s.channelId);
          const channelName = channel ? channel.name : 'Unknown';
          const status = s.enabled ? '✅' : '❌';
          return `${status} **#${channelName}** - ${s.moderationStyle} (${s.channelType})`;
        }).join('\n');

        await interaction.reply({
          embeds: [{
            title: '📋 Channel Moderation Settings',
            description: settingsList,
            color: 0x5865f2,
            footer: {
              text: `${settings.length} channel(s) configured`,
            },
          }],
          ephemeral: true,
        });
        break;
      }
    }
  } catch (error) {
    console.error('Error in moderation command:', error);
    await interaction.reply({
      content: '❌ An error occurred while configuring moderation settings.',
      ephemeral: true,
    });
  }
}
