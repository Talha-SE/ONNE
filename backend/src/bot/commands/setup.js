import { SlashCommandBuilder } from 'discord.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

export const data = new SlashCommandBuilder()
  .setName('setup')
  .setDescription('Configure Saya for your server')
  .setDefaultMemberPermissions(0x8) // Administrator only
  .addSubcommand(subcommand =>
    subcommand
      .setName('welcome')
      .setDescription('Configure welcome messages')
      .addChannelOption(option =>
        option
          .setName('channel')
          .setDescription('Channel to send welcome messages')
          .setRequired(true)
      )
      .addStringOption(option =>
        option
          .setName('message')
          .setDescription('Welcome message (use {user}, {server}, {memberCount})')
          .setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('autorole')
      .setDescription('Configure auto-roles for new members')
      .addRoleOption(option =>
        option
          .setName('role')
          .setDescription('Role to automatically assign')
          .setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('toxicity')
      .setDescription('Configure toxicity detection')
      .addBooleanOption(option =>
        option
          .setName('enabled')
          .setDescription('Enable or disable toxicity detection')
          .setRequired(true)
      )
      .addChannelOption(option =>
        option
          .setName('modlog')
          .setDescription('Channel for moderation logs')
          .setRequired(false)
      )
  );

export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();

  try {
    let settings = await getGuildSettingsFull(interaction.guild.id);
    if (!settings) {
      settings = new GuildSettings({ guildId: interaction.guild.id });
    }

    switch (subcommand) {
      case 'welcome': {
        const channel = interaction.options.getChannel('channel');
        const message = interaction.options.getString('message');

        settings.welcomeEnabled = true;
        settings.welcomeChannelId = channel.id;
        settings.welcomeMessage = message;

        await settings.save();
        invalidateGuildSettings(interaction.guild.id);

        await interaction.reply({
          embeds: [{
            title: 'âœ… Welcome Messages Configured',
            color: 0x00ff00,
            fields: [
              { name: 'Channel', value: channel.toString(), inline: true },
              { name: 'Message', value: message },
            ],
          }],
          ephemeral: true,
        });
        break;
      }

      case 'autorole': {
        const role = interaction.options.getRole('role');

        if (!settings.autoRoles) settings.autoRoles = [];
        if (!settings.autoRoles.includes(role.id)) {
          settings.autoRoles.push(role.id);
        }

        await settings.save();

        await interaction.reply({
          embeds: [{
            title: 'âœ… Auto-Role Added',
            description: `${role.toString()} will be automatically assigned to new members.`,
            color: 0x00ff00,
          }],
          ephemeral: true,
        });
        break;
      }

      case 'toxicity': {
        const enabled = interaction.options.getBoolean('enabled');
        const modlog = interaction.options.getChannel('modlog');

        settings.toxicityDetection = enabled;
        if (modlog) settings.modLogChannelId = modlog.id;

        await settings.save();

        await interaction.reply({
          embeds: [{
            title: enabled ? 'âœ… Toxicity Detection Enabled' : 'âš ï¸ Toxicity Detection Disabled',
            description: enabled 
              ? 'Saya will now detect and remove toxic messages.'
              : 'Toxicity detection has been disabled.',
            color: enabled ? 0x00ff00 : 0xffa500,
            fields: modlog ? [{ name: 'Mod Log Channel', value: modlog.toString() }] : [],
          }],
          ephemeral: true,
        });
        break;
      }
    }
  } catch (error) {
    console.error('Error in setup command:', error);
    await interaction.reply({
      content: 'âŒ An error occurred while updating settings.',
      ephemeral: true,
    });
  }
}
