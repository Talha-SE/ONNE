import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('role')
  .setDescription('Manage user roles')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addSubcommand(subcommand =>
    subcommand
      .setName('add')
      .setDescription('Add a role to a user')
      .addUserOption(option =>
        option.setName('user').setDescription('The user').setRequired(true)
      )
      .addRoleOption(option =>
        option.setName('role').setDescription('The role to add').setRequired(true)
      )
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('remove')
      .setDescription('Remove a role from a user')
      .addUserOption(option =>
        option.setName('user').setDescription('The user').setRequired(true)
      )
      .addRoleOption(option =>
        option.setName('role').setDescription('The role to remove').setRequired(true)
      )
  );

export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();
  const user = interaction.options.getMember('user');
  const role = interaction.options.getRole('role');

  if (!user) {
    return interaction.reply({ content: '❌ User not found or not in this server.', ephemeral: true });
  }

  // Check hierarchy
  // Note: interaction.member is the user running the command
  if (interaction.member.roles.highest.position <= role.position) {
    return interaction.reply({ content: '❌ You cannot manage a role higher than or equal to your own.', ephemeral: true });
  }
  
  // Check bot hierarchy
  if (interaction.guild.members.me.roles.highest.position <= role.position) {
    return interaction.reply({ content: '❌ I cannot manage a role higher than or equal to my own.', ephemeral: true });
  }

  try {
    if (subcommand === 'add') {
      if (user.roles.cache.has(role.id)) {
        return interaction.reply({ content: `⚠️ ${user} already has the **${role.name}** role.`, ephemeral: true });
      }
      await user.roles.add(role);
      return interaction.reply({ content: `✅ Added **${role.name}** to ${user}.` });
    } else if (subcommand === 'remove') {
      if (!user.roles.cache.has(role.id)) {
        return interaction.reply({ content: `⚠️ ${user} does not have the **${role.name}** role.`, ephemeral: true });
      }
      await user.roles.remove(role);
      return interaction.reply({ content: `✅ Removed **${role.name}** from ${user}.` });
    }
  } catch (error) {
    console.error('Role command error:', error);
    return interaction.reply({ content: '❌ Failed to update roles. Ensure I have proper permissions.', ephemeral: true });
  }
}
