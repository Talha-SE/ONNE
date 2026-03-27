import { Events, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ChannelType, PermissionFlagsBits, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { verifyCode } from '../../services/verification.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { Birthday } from '../../models/Birthday.js';
import { RoleRule } from '../../models/RoleRule.js';
import { TicketPanel } from '../../models/TicketPanel.js';
import { Ticket } from '../../models/Ticket.js';
import { LocalizationService } from '../../services/LocalizationService.js';
import { getFeatureAccess } from '../../services/planService.js';

export const name = Events.InteractionCreate;

export async function execute(interaction) {
  // Helper to get language
  const getLang = async (gId) => {
    if (!gId) return 'en';
    const s = await GuildSettings.findOne({ guildId: gId });
    return s?.botLanguage || 'en';
  };

  const lang = await getLang(interaction.guildId);

  // --- Handle Button Interactions ---
  if (interaction.isButton()) {
    // 0. Birthday Set Button
    if (interaction.customId === 'birthday_set_btn') {
      const birthdaySettings = await GuildSettings.findOne({ guildId: interaction.guildId });
      const birthdayAccess = getFeatureAccess(birthdaySettings || {}, 'birthdays');
      if (!birthdayAccess.allowed) {
        await interaction.reply({
          content: `Birthday feature is locked for this server plan. Required plan: **${birthdayAccess.requiredPlan.toUpperCase()}**.`,
          ephemeral: true
        });
        return;
      }

      const modal = new ModalBuilder()
        .setCustomId('birthday_modal_set')
        .setTitle(LocalizationService.get('birthday_modal_title', lang));

      const dateInput = new TextInputBuilder()
        .setCustomId('birthday_date')
        .setLabel(LocalizationService.get('birthday_date_label', lang))
        .setPlaceholder(LocalizationService.get('birthday_date_placeholder', lang))
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(10)
        .setMaxLength(10);

      const row = new ActionRowBuilder().addComponents(dateInput);
      modal.addComponents(row);

      await interaction.showModal(modal);
      return;
    }

    // 1. Verification Captcha Button
    if (interaction.customId.startsWith('verify_captcha_btn_')) {
      const targetGuildId = interaction.customId.split('_')[3];
      const targetLang = await getLang(targetGuildId);
      
      const modal = new ModalBuilder()
        .setCustomId(`verify_captcha_modal_${targetGuildId}`)
        .setTitle(LocalizationService.get('captcha_modal_title', targetLang));

      const codeInput = new TextInputBuilder()
        .setCustomId('captcha_input')
        .setLabel(LocalizationService.get('captcha_modal_label', targetLang))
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
          return interaction.editReply({ content: LocalizationService.get('role_error_rule', lang) });
        }

        const role = interaction.guild.roles.cache.get(rule.roleId);
        if (!role) {
          return interaction.editReply({ content: LocalizationService.get('role_error_role', lang) });
        }

        const member = interaction.member;
        const hasRole = member.roles.cache.has(role.id);

        // Exclusive Logic
        if (rule.requirements.exclusive && !hasRole) {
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
          await interaction.editReply({ content: LocalizationService.get('role_removed', lang, { role: role.name }) });
        } else {
          await member.roles.add(role);
          await interaction.editReply({ content: LocalizationService.get('role_added', lang, { role: role.name }) });
        }

      } catch (error) {
        console.error('Error handling role button:', error);
        await interaction.editReply({ content: LocalizationService.get('role_error_generic', lang) });
      }
      return;
    }
    // 3. Ticket Creation Button
    if (interaction.customId.startsWith('ticket_create_')) {
      await interaction.deferReply({ ephemeral: true });
      const panelId = interaction.customId.replace('ticket_create_', '');

      try {
        const panel = await TicketPanel.findById(panelId);
        if (!panel) {
          return interaction.editReply({ content: LocalizationService.get('ticket_error_panel', lang) });
        }

        // Check for existing ticket
        const existingChannel = interaction.guild.channels.cache.find(c => 
          c.name === panel.namingScheme.replace('{username}', interaction.user.username.toLowerCase()).replace(/[^a-z0-9]/g, '')
        );
        if (existingChannel) {
            return interaction.editReply({ content: LocalizationService.get('ticket_error_exists', lang, { channel: existingChannel.toString() }) });
        }

        // Create Channel
        const channelName = panel.namingScheme
          .replace('{username}', interaction.user.username)
          .replace(/[^a-zA-Z0-9-]/g, '')
          .toLowerCase();

        const permissionOverwrites = [
          {
            id: interaction.guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: interaction.user.id,
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
          },
          {
             id: interaction.client.user.id,
             allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels] 
          }
        ];

        if (panel.supportRoleId) {
          const role = interaction.guild.roles.cache.get(panel.supportRoleId);
          if (role) {
            permissionOverwrites.push({
              id: role.id,
              allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
            });
          }
        }

        const ticketChannel = await interaction.guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          parent: panel.ticketCategory || undefined,
          permissionOverwrites,
          topic: `Ticket for ${interaction.user.tag} | Panel: ${panel.name}`
        });

        // Save Ticket to DB
        const newTicket = new Ticket({
          guildId: interaction.guild.id,
          panelId: panel._id,
          channelId: ticketChannel.id,
          openerId: interaction.user.id,
          status: 'Open'
        });
        await newTicket.save();

        // Send Welcome Message
        const welcomeEmbed = new EmbedBuilder()
          .setTitle(`Ticket: ${channelName}`)
          .setDescription(panel.welcomeMessage.replace('{user}', `<@${interaction.user.id}>`))
          .setColor(panel.embedColor || '#5865F2')
          .setTimestamp();

        const closeButton = new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel(LocalizationService.get('ticket_btn_close', lang))
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒');

        const row = new ActionRowBuilder().addComponents(closeButton);

        await ticketChannel.send({ 
            content: `${panel.supportRoleId ? `<@&${panel.supportRoleId}>` : ''} <@${interaction.user.id}>`,
            embeds: [welcomeEmbed], 
            components: [row] 
        });

        await interaction.editReply({ content: LocalizationService.get('ticket_created', lang, { channel: ticketChannel.toString() }) });

      } catch (error) {
        console.error('Error creating ticket:', error);
        await interaction.editReply({ content: LocalizationService.get('ticket_error_create', lang) });
      }
      return;
    }

    // 4. Ticket Close Button
    if (interaction.customId === 'ticket_close') {
        if (!interaction.channel.name.includes('ticket')) {
             return interaction.reply({ content: LocalizationService.get('ticket_command_only', lang), ephemeral: true });
        }
        
        await interaction.reply({ content: LocalizationService.get('ticket_closing', lang) });
        
        try {
          // Fetch messages for transcript
          let messages = [];
          let lastId;
          
          while (true) {
            const options = { limit: 100 };
            if (lastId) options.before = lastId;
            
            const fetched = await interaction.channel.messages.fetch(options);
            messages.push(...fetched.values());
            lastId = fetched.last()?.id;
            
            if (fetched.size !== 100) break;
          }
          
          messages = messages.reverse(); // Chronological order

          const transcriptData = messages.map(m => ({
            authorId: m.author.id,
            authorTag: m.author.tag,
            content: m.content,
            timestamp: m.createdTimestamp,
            embeds: m.embeds,
            attachments: m.attachments.map(a => a.url)
          }));

          // Update Ticket in DB
          const ticket = await Ticket.findOne({ channelId: interaction.channel.id });
          if (ticket) {
            ticket.transcript = transcriptData;
            ticket.status = 'Closed';
            ticket.closedAt = new Date();
            await ticket.save();

            // DM Transcript to Opener
            try {
               const opener = await interaction.client.users.fetch(ticket.openerId);
               if (opener) {
                 await opener.send({ 
                   content: LocalizationService.get('ticket_transcript_dm', lang, { channel: interaction.channel.name, guild: interaction.guild.name }),
                   files: [{
                     attachment: Buffer.from(messages.map(m => `[${new Date(m.createdTimestamp).toLocaleString()}] ${m.author.tag}: ${m.content}`).join('\n')),
                     name: `transcript-${interaction.channel.name}.txt`
                   }]
                 });
               }
            } catch (dmError) {
               console.log('Could not DM transcript:', dmError);
            }
          }

          setTimeout(() => {
              interaction.channel.delete().catch(console.error);
          }, 5000);

        } catch (error) {
          console.error('Error closing ticket:', error);
          await interaction.followUp({ content: LocalizationService.get('ticket_error_close', lang) });
          setTimeout(() => {
             interaction.channel.delete().catch(console.error);
          }, 5000);
        }
        return;
    }
  }

  // --- Handle Modal Submissions ---
  if (interaction.isModalSubmit()) {
    // Birthday Modal
    if (interaction.customId === 'birthday_modal_set') {
      const birthdaySettings = await GuildSettings.findOne({ guildId: interaction.guildId });
      const birthdayAccess = getFeatureAccess(birthdaySettings || {}, 'birthdays');
      if (!birthdayAccess.allowed) {
        await interaction.reply({
          content: `Birthday feature is locked for this server plan. Required plan: **${birthdayAccess.requiredPlan.toUpperCase()}**.`,
          ephemeral: true
        });
        return;
      }

      const dateStr = interaction.fields.getTextInputValue('birthday_date');
      const date = new Date(dateStr);

      if (isNaN(date.getTime())) {
        await interaction.reply({ content: LocalizationService.get('birthday_invalid_date', lang), ephemeral: true });
        return;
      }

      const age = new Date().getFullYear() - date.getFullYear();
      if (age < 13) {
         await interaction.reply({ content: LocalizationService.get('birthday_underage', lang), ephemeral: true });
         return;
      }

      try {
        await Birthday.findOneAndUpdate(
          { guildId: interaction.guildId, userId: interaction.user.id },
          { 
            username: interaction.user.username,
            avatar: interaction.user.displayAvatarURL(),
            date: date,
            age: age,
            updatedAt: new Date()
          },
          { upsert: true, new: true }
        );

        await interaction.reply({ content: LocalizationService.get('birthday_set_success', lang, { date: date.toLocaleDateString() }), ephemeral: true });
      } catch (error) {
        console.error('Error saving birthday from modal:', error);
        await interaction.reply({ content: LocalizationService.get('birthday_save_error', lang), ephemeral: true });
      }
      return;
    }

    if (interaction.customId.startsWith('verify_captcha_modal_')) {
      const guildId = interaction.customId.split('_')[3];
      const targetLang = await getLang(guildId);
      const inputCode = interaction.fields.getTextInputValue('captcha_input');
      
      // Verify code logic
      const isValid = verifyCode(interaction.user.id, inputCode);

      if (isValid) {
        try {
          const guild = interaction.client.guilds.cache.get(guildId);
          if (!guild) {
             return interaction.reply({ content: LocalizationService.get('captcha_error_guild', targetLang), ephemeral: true });
          }

          const member = await guild.members.fetch(interaction.user.id).catch(() => null);
          if (!member) {
             return interaction.reply({ content: LocalizationService.get('captcha_error_member', targetLang), ephemeral: true });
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

          await interaction.reply({ content: LocalizationService.get('captcha_success', targetLang, { guild: guild.name }), ephemeral: true });
        } catch (error) {
          console.error('Verification error:', error);
          await interaction.reply({ content: LocalizationService.get('captcha_error_generic', targetLang), ephemeral: true });
        }
      } else {
        await interaction.reply({ content: LocalizationService.get('captcha_error_code', targetLang), ephemeral: true });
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
      content: LocalizationService.get('command_error_generic', lang),
      ephemeral: true,
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(errorMessage);
    } else {
      await interaction.reply(errorMessage);
    }
  }
}
