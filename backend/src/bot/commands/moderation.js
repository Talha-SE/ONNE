import { SlashCommandBuilder, ChannelType, PermissionFlagsBits } from 'discord.js';
import { ChannelModeration } from '../../models/ChannelModeration.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { LocalizationService } from '../../services/LocalizationService.js';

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
  const guildId = interaction.guild.id;
  const guildSettings = await GuildSettings.findOne({ guildId }).lean();
  const lang = guildSettings?.language || 'en';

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

        const styleDesc = style === 'lenient' ? 
          LocalizationService.get('mod_style_lenient_desc', lang) :
          style === 'strict' ?
          LocalizationService.get('mod_style_strict_desc', lang) :
          LocalizationService.get('mod_style_balanced_desc', lang);

        await interaction.reply({
          embeds: [{
            title: LocalizationService.get('mod_configured_title', lang),
            color: 0x00ff00,
            fields: [
              { name: LocalizationService.get('mod_field_channel', lang), value: channel.toString(), inline: true },
              { name: LocalizationService.get('mod_field_style', lang), value: style.toUpperCase(), inline: true },
              { name: LocalizationService.get('mod_field_type', lang), value: type, inline: true },
              {
                name: LocalizationService.get('mod_field_style_details', lang),
                value: styleDesc,
              },
              {
                name: LocalizationService.get('mod_field_ai_context', lang),
                value: LocalizationService.get('mod_ai_context_desc', lang, { type, style }),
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
            content: LocalizationService.get('mod_using_default', lang, { channel: channel.toString() }),
            ephemeral: true,
          });
        }

        await interaction.reply({
          embeds: [{
            title: LocalizationService.get('mod_view_title', lang),
            description: channel.toString(),
            color: 0x5865f2,
            fields: [
              { 
                name: LocalizationService.get('mod_view_status', lang), 
                value: settings.enabled ? LocalizationService.get('mod_enabled', lang) : LocalizationService.get('mod_disabled', lang), 
                inline: true 
              },
              { 
                name: LocalizationService.get('mod_field_style', lang), 
                value: settings.moderationStyle.toUpperCase(), 
                inline: true 
              },
              { 
                name: LocalizationService.get('mod_field_type', lang), 
                value: settings.channelType, 
                inline: true 
              },
              {
                name: LocalizationService.get('mod_view_auto_actions', lang),
                value: `Delete Message: ${settings.autoActions.deleteMessage ? '✅' : '❌'}\n` +
                       `Send Rewrite Suggestions: ${settings.autoActions.sendRewriteSuggestion ? '✅' : '❌'}\n` +
                       `Notify Moderators: ${settings.autoActions.notifyModerators ? '✅' : '❌'}\n` +
                       `Warn User: ${settings.autoActions.warnUser ? '✅' : '❌'}`,
              },
              {
                name: LocalizationService.get('mod_view_threshold', lang),
                value: settings.customThreshold ? 
                  `${(settings.customThreshold * 100).toFixed(0)}%` : 
                  LocalizationService.get('mod_using_default_short', lang),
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
            title: enabled ? LocalizationService.get('mod_enabled_title', lang) : LocalizationService.get('mod_disabled_title', lang),
            description: LocalizationService.get('mod_toggle_desc', lang, { 
              status: enabled ? 'enabled' : 'disabled',
              channel: channel.toString()
            }),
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
            content: LocalizationService.get('mod_list_empty', lang),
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
            title: LocalizationService.get('mod_list_title', lang),
            description: settingsList,
            color: 0x5865f2,
            footer: {
              text: LocalizationService.get('mod_list_footer', lang, { count: settings.length }),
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
      content: LocalizationService.get('mod_error_generic', lang),
      ephemeral: true,
    });
  }
}
