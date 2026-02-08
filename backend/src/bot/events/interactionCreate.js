import { Events, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { verifyCode } from '../../services/verification.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { RoleRule } from '../../models/RoleRule.js';

export const name = Events.InteractionCreate;

export async function execute(interaction) {
  // --- Handle Button Interactions ---
  if (interaction.isButton()) {
    // 1. Verification Captcha Button
    if (interaction.customId.startsWith('verify_captcha_btn_')) {
      const guildId = interaction.customId.split('_')[3];
      
      const modal = new ModalBuilder()
        .setCustomId(`verify_captcha_modal_${guildId}`)
        .setTitle('Human Verification');

      const codeInput = new TextInputBuilder()
        .setCustomId('captcha_input')
        .setLabel('Enter the code from the message')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(6)
        .setMaxLength(6);

      const firstActionRow = new ActionRowBuilder().addComponents(codeInput);
      modal.addComponents(firstActionRow);

      await interaction.showModal(modal);
      return;
    }

    // 2. Role Assignment Button
    if (interaction.customId.startsWith('role_btn_')) {
      await interaction.deferReply({ ephemeral: true });
      const ruleId = interaction.customId.replace('role_btn_', '');

      try {
        const rule = await RoleRule.findById(ruleId);
        if (!rule) {
          return interaction.editReply({ content: '❌ Role rule not found or deleted.' });
        }

        const role = interaction.guild.roles.cache.get(rule.roleId);
        if (!role) {
          return interaction.editReply({ content: '❌ Role not found in this server.' });
        }

        const member = interaction.member;
        const hasRole = member.roles.cache.has(role.id);

        // Exclusive Logic
        if (rule.requirements.exclusive && !hasRole) {
          // Find other exclusive rules in the same guild (or potentially grouped by message/channel if we want to be specific)
          // For now, let's assume exclusive means "exclusive within this workflow type" or simply remove all other roles marked as exclusive?
          // The user said "exclusive roles (pick one only)". Usually this is per-message (e.g. "Pick your color").
          // Since we stored messageId in the rule, we can look up other rules with the same messageId.
          
          if (rule.requirements.messageId) {
             const otherExclusiveRules = await RoleRule.find({
                guildId: interaction.guild.id,
                'requirements.messageId': rule.requirements.messageId,
                'requirements.exclusive': true,
                _id: { $ne: rule._id }
             });

             for (const otherRule of otherExclusiveRules) {
                const otherRole = interaction.guild.roles.cache.get(otherRule.roleId);
                if (otherRole && member.roles.cache.has(otherRole.id)) {
                   await member.roles.remove(otherRole);
                }
             }
          }
        }

        // Toggle Role
        if (hasRole) {
          await member.roles.remove(role);
          await interaction.editReply({ content: `❌ Removed **${role.name}** role.` });
        } else {
          await member.roles.add(role);
          await interaction.editReply({ content: `✅ Added **${role.name}** role.` });
        }

      } catch (error) {
        console.error('Error handling role button:', error);
        await interaction.editReply({ content: '❌ An error occurred while updating roles.' });
      }
      return;
    }
  }

  // --- Handle Modal Submissions ---
  if (interaction.isModalSubmit()) {
    if (interaction.customId.startsWith('verify_captcha_modal_')) {
      const guildId = interaction.customId.split('_')[3];
      const inputCode = interaction.fields.getTextInputValue('captcha_input');
      
      // Verify code logic
      const isValid = verifyCode(interaction.user.id, inputCode);

      if (isValid) {
        try {
          const guild = interaction.client.guilds.cache.get(guildId);
          if (!guild) {
             return interaction.reply({ content: '❌ Error: Guild not found.', ephemeral: true });
          }

          const member = await guild.members.fetch(interaction.user.id).catch(() => null);
          if (!member) {
             return interaction.reply({ content: '❌ Error: You are not in that server anymore.', ephemeral: true });
          }

          const settings = await GuildSettings.findOne({ guildId });
          if (settings) {
            // Assign Verified Role
            if (settings.captchaVerifiedRoleId) {
              const role = guild.roles.cache.get(settings.captchaVerifiedRoleId);
              if (role) await member.roles.add(role);
            }
            
            // Assign Auto Roles (delayed from join event)
            if (settings.autoRoles && settings.autoRoles.length > 0) {
               const roles = settings.autoRoles
                 .map(rId => guild.roles.cache.get(rId))
                 .filter(r => r);
               if (roles.length > 0) await member.roles.add(roles);
            }
          }

          await interaction.reply({ content: `✅ Verification Successful! You now have access to **${guild.name}**.`, ephemeral: true });
        } catch (error) {
          console.error('Verification error:', error);
          await interaction.reply({ content: '❌ An error occurred during verification.', ephemeral: true });
        }
      } else {
        await interaction.reply({ content: '❌ Incorrect code. Please try again.', ephemeral: true });
      }
      return;
    }
  }

  // --- Handle Slash Commands ---
  if (!interaction.isChatInputCommand()) return;

  const command = interaction.client.commands.get(interaction.commandName);

  if (!command) {
    console.error(`❌ No command matching ${interaction.commandName} was found.`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error('❌ Error executing command:', error);
    
    const errorMessage = {
      content: '❌ There was an error executing this command!',
      ephemeral: true,
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(errorMessage);
    } else {
      await interaction.reply(errorMessage);
    }
  }
}
