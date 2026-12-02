import { Events, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ChannelType, PermissionFlagsBits, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } from 'discord.js';
import { verifyCode } from '../../services/verification.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { Birthday } from '../../models/Birthday.js';
import { RoleRule } from '../../models/RoleRule.js';
import { TicketPanel } from '../../models/TicketPanel.js';
import { Ticket } from '../../models/Ticket.js';
import { LocalizationService } from '../../services/LocalizationService.js';
import { getFeatureAccess } from '../../services/planService.js';
import { AICharacterService } from '../../services/AICharacterService.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';

export const name = Events.InteractionCreate;

function parseAICharacterTutorialId(customId) {
  const prefix = 'ai_character_tutorial_';
  if (!customId.startsWith(prefix)) return null;
  const parts = customId.slice(prefix.length).split('_');
  if (parts.length < 3) return null;

  const step = parts.pop();
  const userId = parts.pop();
  const guildId = parts.join('_');

  return { guildId, userId, step };
}

function getTutorialMethods(settings, interaction) {
  const mode = settings?.interactionMode || 'all';
  const prefix = settings?.prefix || '!ai';
  const botId = interaction.client.user.id;
  const mentionExample = `<@${botId}> hi`;
  const prefixExample = `${prefix} hi`;

  const methodMap = {
    mention: {
      key: 'mention',
      title: 'Mention',
      instruction: 'Tag the bot in a message.',
      example: mentionExample,
    },
    reply: {
      key: 'reply',
      title: 'Reply',
      instruction: 'Reply directly to any bot message.',
      example: 'Reply to the bot with "hi"',
    },
    prefix: {
      key: 'prefix',
      title: 'Prefix',
      instruction: `Start your message with ${prefix}.`,
      example: prefixExample,
    },
  };

  if (mode === 'mention_only') return [methodMap.mention];
  if (mode === 'reply_only') return [methodMap.reply];
  if (mode === 'prefix') return [methodMap.prefix];
  if (mode === 'mention_or_reply') return [methodMap.mention, methodMap.reply];
  return [methodMap.mention, methodMap.reply, methodMap.prefix];
}

async function getTutorialCompletion(interaction, settings, methods) {
  const result = {};
  methods.forEach((m) => {
    result[m.key] = false;
  });

  const channel = interaction.channel;
  if (!channel?.isTextBased?.()) return result;

  const fetched = await channel.messages.fetch({ limit: 60 }).catch(() => null);
  if (!fetched) return result;

  const messages = [...fetched.values()]
    .filter((m) => m.author.id === interaction.user.id)
    .slice(0, 30);

  const prefix = (settings?.prefix || '!ai').toLowerCase();

  for (const msg of messages) {
    if (!result.mention && msg.mentions?.users?.has?.(interaction.client.user.id)) {
      result.mention = true;
    }

    if (!result.prefix && (msg.content || '').trim().toLowerCase().startsWith(prefix)) {
      result.prefix = true;
    }

    if (!result.reply && msg.reference?.messageId) {
      const cached = channel.messages?.cache?.get(msg.reference.messageId);
      if (cached?.author?.id === interaction.client.user.id) {
        result.reply = true;
      } else {
        const referenced = await channel.messages.fetch(msg.reference.messageId).catch(() => null);
        if (referenced?.author?.id === interaction.client.user.id) {
          result.reply = true;
        }
      }
    }
  }

  return result;
}

function buildPracticeLines(methods, completion) {
  return methods.map((m, index) => {
    const mark = completion?.[m.key] ? '[Done]' : '[Pending]';
    return `${index + 1}. ${m.title}: ${m.instruction}\nExample: ${m.example}\nStatus: ${mark}`;
  }).join('\n\n');
}

function buildAICharacterTutorialEmbed(interaction, settings, step, completion = {}) {
  const botName = interaction.guild?.members?.me?.displayName || interaction.client.user.username;
  const methods = getTutorialMethods(settings, interaction);
  const doneCount = methods.filter((m) => completion?.[m.key]).length;

  if (step === 'practice') {
    return {
      embed: new EmbedBuilder()
        .setColor(0x22d3ee)
        .setTitle('AI Character Tutorial - Practice')
        .setDescription([
          `Practice in this channel with **${botName}**.`,
          '',
          buildPracticeLines(methods, completion),
          '',
          'After trying, press Check Progress.',
        ].join('\n'))
        .addFields(
          { name: 'Progress', value: `${doneCount}/${methods.length} actions completed`, inline: true },
        ),
      prompt: 'Perform the actions above, then press Check Progress.',
    };
  }

  if (step === 'done') {
    return {
      embed: new EmbedBuilder()
        .setColor(0x22d3ee)
        .setTitle('AI Character Tutorial - Completed')
        .setDescription([
          `Great work. You completed **${doneCount}/${methods.length}** tutorial actions.`,
          '',
          'If the bot does not reply:',
          '1. Check allowed channels in dashboard settings.',
          '2. Confirm the interaction mode and prefix.',
          '3. Ensure bot has read/send permissions in this channel.',
        ].join('\n')),
      prompt: null,
    };
  }

  return {
    embed: new EmbedBuilder()
      .setColor(0x22d3ee)
      .setTitle('AI Character Tutorial')
      .setDescription([
        'This guided walkthrough helps you test how to talk to the AI.',
        '',
        `We will verify your actions in this channel and show live progress.`,
      ].join('\n'))
      .addFields(
        { name: 'Ready?', value: 'Press Start Practice, send a test message, then press Check Progress.', inline: false }
      ),
    prompt: 'Start practice to begin the guided steps.',
  };
}

function buildAICharacterTutorialRow(guildId, userId, step) {
  const row = new ActionRowBuilder();

  if (step === 'start') {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`ai_character_tutorial_${guildId}_${userId}_practice`)
        .setLabel('Start Practice')
        .setStyle(ButtonStyle.Primary)
    );
  } else if (step === 'practice') {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`ai_character_tutorial_${guildId}_${userId}_verify`)
        .setLabel('Check Progress')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`ai_character_tutorial_${guildId}_${userId}_done`)
        .setLabel('Finish')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`ai_character_tutorial_${guildId}_${userId}_start`)
        .setLabel('Restart')
        .setStyle(ButtonStyle.Secondary)
    );
  } else if (step === 'done') {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`ai_character_tutorial_${guildId}_${userId}_start`)
        .setLabel('Restart')
        .setStyle(ButtonStyle.Secondary)
    );
  }

  row.addComponents(
    new ButtonBuilder()
      .setCustomId(`ai_character_tutorial_${guildId}_${userId}_close`)
      .setLabel('Close')
      .setStyle(ButtonStyle.Danger)
  );

  return row;
}

export async function execute(interaction) {
  // Helper to get language
  const getLang = async (gId) => {
    if (!gId) return 'en';
    const s = await GuildSettings.findOne({ guildId: gId }).lean();
    return s?.botLanguage || 'en';
  };

  const lang = await getLang(interaction.guildId);

  // --- Handle Button Interactions ---
  if (interaction.isButton()) {
    const aiTutorial = parseAICharacterTutorialId(interaction.customId);
    if (aiTutorial) {
      const isPublicStart = aiTutorial.userId === 'public' && aiTutorial.step === 'start';
      const settings = await AICharacterService.getSettings(aiTutorial.guildId).catch(() => ({ interactionMode: 'all', prefix: '!ai' }));

      if (!isPublicStart && interaction.user.id !== aiTutorial.userId) {
        await interaction.reply({ content: 'This tutorial button is only for the person who opened it.', ephemeral: true });
        return;
      }

      if (isPublicStart) {
        const { embed, prompt } = buildAICharacterTutorialEmbed(interaction, settings, 'start');
        await interaction.reply({
          embeds: [embed],
          content: prompt,
          components: [buildAICharacterTutorialRow(aiTutorial.guildId, interaction.user.id, 'start')],
          ephemeral: true,
        });
        return;
      }

      if (aiTutorial.step === 'start') {
        const { embed, prompt } = buildAICharacterTutorialEmbed(interaction, settings, 'start');
        await interaction.update({
          embeds: [embed],
          content: prompt || undefined,
          components: [buildAICharacterTutorialRow(aiTutorial.guildId, aiTutorial.userId, 'start')],
        });
        return;
      }

      if (aiTutorial.step === 'practice') {
        const { embed, prompt } = buildAICharacterTutorialEmbed(interaction, settings, 'practice', {});
        await interaction.update({
          embeds: [embed],
          content: prompt || undefined,
          components: [buildAICharacterTutorialRow(aiTutorial.guildId, aiTutorial.userId, 'practice')],
        });
        return;
      }

      if (aiTutorial.step === 'verify') {
        const methods = getTutorialMethods(settings, interaction);
        const completion = await getTutorialCompletion(interaction, settings, methods);
        const doneCount = methods.filter((m) => completion[m.key]).length;
        const { embed, prompt } = buildAICharacterTutorialEmbed(interaction, settings, 'practice', completion);

        await interaction.update({
          embeds: [embed],
          content: doneCount === methods.length
            ? 'Perfect. All required tutorial actions are completed.'
            : prompt || undefined,
          components: [buildAICharacterTutorialRow(aiTutorial.guildId, aiTutorial.userId, 'practice')],
        });
        return;
      }

      if (aiTutorial.step === 'done') {
        const methods = getTutorialMethods(settings, interaction);
        const completion = await getTutorialCompletion(interaction, settings, methods);
        const { embed, prompt } = buildAICharacterTutorialEmbed(interaction, settings, 'done', completion);
        await interaction.update({
          embeds: [embed],
          content: prompt || undefined,
          components: [buildAICharacterTutorialRow(aiTutorial.guildId, aiTutorial.userId, 'done')],
        });
        return;
      }

      if (aiTutorial.step === 'close') {
        await interaction.update({
          content: 'Tutorial closed.',
          embeds: [],
          components: [],
        });
        return;
      }

    }

    // 0. Birthday Set Button
    if (interaction.customId === 'birthday_set_btn') {
      const birthdaySettings = await GuildSettings.findOne({ guildId: interaction.guildId }).lean();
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

    // 1.5 Modern Interactive Poll Vote Button (poll_vote_<pollId>_<optionIndex>)
    if (interaction.customId.startsWith('poll_vote_')) {
      try {
        const parts = interaction.customId.split('_');
        const optionIndex = parseInt(parts.pop(), 10);
        const pollId = parts.slice(2).join('_');

        const { Poll } = await import('../../models/Poll.js');
        const { PollService } = await import('../../services/PollService.js');

        const poll = await Poll.findById(pollId);
        if (!poll) {
          return interaction.reply({ content: 'This poll no longer exists.', ephemeral: true });
        }

        if (poll.status === 'closed' || new Date() > new Date(poll.endsAt)) {
          if (poll.status !== 'closed') {
            poll.status = 'closed';
            await poll.save();
          }
          await interaction.update(PollService.buildPollPayload(poll, lang, true));
          return;
        }

        if (Number.isNaN(optionIndex) || optionIndex < 0 || optionIndex >= poll.options.length) {
          return interaction.reply({ content: 'Invalid poll option.', ephemeral: true });
        }

        const member = interaction.member;
        if (poll.settings?.verifiedOnly && guildSettings?.captchaVerifiedRoleId) {
          if (!member?.roles?.cache?.has(guildSettings.captchaVerifiedRoleId)) {
            return interaction.reply({
              content: 'You must be verified to vote in this poll.',
              ephemeral: true,
            });
          }
        }

        let voteWeight = 1;
        if (poll.settings?.weighted && Array.isArray(poll.settings.roleWeights)) {
          for (const rw of poll.settings.roleWeights) {
            if (member?.roles?.cache?.has(rw.roleId) && Number(rw.weight) > voteWeight) {
              voteWeight = Number(rw.weight);
            }
          }
        }

        const userId = interaction.user.id;
        const existingForThisIdx = poll.voters.findIndex(
          (v) => v.userId === userId && v.optionIndex === optionIndex
        );

        if (existingForThisIdx !== -1) {
          // Toggle off existing vote on this option
          const prevWeight = poll.voters[existingForThisIdx].weight || 1;
          poll.options[optionIndex].votes = Math.max(0, (poll.options[optionIndex].votes || 0) - prevWeight);
          if (!poll.settings?.anonymous) {
            poll.options[optionIndex].voters = (poll.options[optionIndex].voters || []).filter(
              (id) => id !== userId
            );
          }
          poll.voters.splice(existingForThisIdx, 1);
        } else {
          // If single-choice, remove previous vote on any other option
          if (!poll.settings?.allowMultiple) {
            const prevIdx = poll.voters.findIndex((v) => v.userId === userId);
            if (prevIdx !== -1) {
              const prevOpt = poll.voters[prevIdx].optionIndex;
              const prevWeight = poll.voters[prevIdx].weight || 1;
              if (poll.options[prevOpt]) {
                poll.options[prevOpt].votes = Math.max(0, (poll.options[prevOpt].votes || 0) - prevWeight);
                if (!poll.settings?.anonymous) {
                  poll.options[prevOpt].voters = (poll.options[prevOpt].voters || []).filter(
                    (id) => id !== userId
                  );
                }
              }
              poll.voters.splice(prevIdx, 1);
            }
          }

          // Add new vote
          poll.options[optionIndex].votes = (poll.options[optionIndex].votes || 0) + voteWeight;
          if (!poll.settings?.anonymous) {
            poll.options[optionIndex].voters.push(userId);
          }
          poll.voters.push({ userId, optionIndex, weight: voteWeight, timestamp: new Date() });
        }

        await poll.save();
        await interaction.update(PollService.buildPollPayload(poll, lang, false));
      } catch (err) {
        console.error('Error handling poll button vote:', err);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: 'Could not record your vote. Please try again.', ephemeral: true }).catch(() => {});
        }
      }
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
    // 3. Ticket Creation Button (stateless & restart-safe via panelId in customId)
    if (interaction.customId.startsWith('ticket_create_')) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const panelId = interaction.customId.replace('ticket_create_', '');

      try {
        const panel = await TicketPanel.findById(panelId).lean();
        if (!panel) {
          return interaction.editReply({ content: LocalizationService.get('ticket_error_panel', lang) });
        }

        // Check for existing open ticket in DB and verify the Discord channel still exists
        const existingTicket = await Ticket.findOne({
          guildId: interaction.guild.id,
          openerId: interaction.user.id,
          status: 'Open',
        });

        if (existingTicket) {
          const existingChannel =
            interaction.guild.channels.cache.get(existingTicket.channelId) ||
            (await interaction.guild.channels.fetch(existingTicket.channelId).catch(() => null));

          if (existingChannel) {
            return interaction.editReply({
              content: LocalizationService.get('ticket_error_exists', lang, { channel: existingChannel.toString() }),
            });
          }

          // Channel was deleted manually in Discord; mark stale record closed
          existingTicket.status = 'Closed';
          existingTicket.closedAt = new Date();
          await existingTicket.save();
        }

        // Build safe Discord channel name
        const rawName = (panel.namingScheme || 'ticket-{username}')
          .replace('{username}', interaction.user.username)
          .replace('{id}', interaction.user.id.slice(-4))
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '');
        const channelName = (rawName || `ticket-${interaction.user.id.slice(-4)}`).slice(0, 90);

        const permissionOverwrites = [
          {
            id: interaction.guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.EmbedLinks,
            ],
          },
          {
            id: interaction.client.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.ManageMessages,
            ],
          },
        ];

        if (panel.supportRoleId) {
          const role =
            interaction.guild.roles.cache.get(panel.supportRoleId) ||
            (await interaction.guild.roles.fetch(panel.supportRoleId).catch(() => null));
          if (role) {
            permissionOverwrites.push({
              id: role.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.AttachFiles,
                PermissionFlagsBits.EmbedLinks,
              ],
            });
          }
        }

        // Validate parent category still exists so deleted categories don't break ticket creation
        let parentId;
        if (panel.ticketCategory) {
          const category =
            interaction.guild.channels.cache.get(panel.ticketCategory) ||
            (await interaction.guild.channels.fetch(panel.ticketCategory).catch(() => null));
          if (category?.type === ChannelType.GuildCategory) {
            parentId = category.id;
          }
        }

        const ticketChannel = await interaction.guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          parent: parentId,
          permissionOverwrites,
          topic: `Ticket for ${interaction.user.tag} | Panel: ${panel.name}`,
        });

        // Save lightweight ticket metadata to DB (no room messages stored)
        const newTicket = await Ticket.create({
          guildId: interaction.guild.id,
          panelId: panel._id,
          channelId: ticketChannel.id,
          openerId: interaction.user.id,
          status: 'Open',
        });

        // Send welcome embed + close button (fallback to plain channel.send if branding fails)
        const welcomeEmbed = new EmbedBuilder()
          .setTitle(`Ticket: ${channelName}`)
          .setDescription((panel.welcomeMessage || 'Hello {user}, a staff member will be with you shortly.').replace('{user}', `<@${interaction.user.id}>`))
          .setColor(panel.embedColor || '#5865F2')
          .setTimestamp();

        const closeButton = new ButtonBuilder()
          .setCustomId(`ticket_close_${newTicket._id}`)
          .setLabel(LocalizationService.get('ticket_btn_close', lang))
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒');

        const row = new ActionRowBuilder().addComponents(closeButton);
        const welcomePayload = {
          content: `${panel.supportRoleId ? `<@&${panel.supportRoleId}> ` : ''}<@${interaction.user.id}>`,
          embeds: [welcomeEmbed],
          components: [row],
        };

        try {
          await sendBrandedMessage(ticketChannel, welcomePayload, {
            guildId: interaction.guild.id,
            useWebhook: false,
          });
        } catch (sendErr) {
          console.warn('[Tickets] Branded welcome failed, falling back to direct send:', sendErr.message);
          await ticketChannel.send(welcomePayload).catch(() => {});
        }

        await interaction.editReply({
          content: LocalizationService.get('ticket_created', lang, { channel: ticketChannel.toString() }),
        });
      } catch (error) {
        console.error('Error creating ticket:', error);
        await interaction.editReply({ content: LocalizationService.get('ticket_error_create', lang) }).catch(() => {});
      }
      return;
    }

    // 4. Ticket Close Button (handles both legacy 'ticket_close' and 'ticket_close_<id>')
    if (interaction.customId === 'ticket_close' || interaction.customId.startsWith('ticket_close_')) {
      const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'Open' });
      if (!ticket) {
        return interaction.reply({
          content: LocalizationService.get('ticket_command_only', lang),
          flags: MessageFlags.Ephemeral,
        });
      }

      const panel = ticket.panelId ? await TicketPanel.findById(ticket.panelId).lean().catch(() => null) : null;
      const isOpener = ticket.openerId === interaction.user.id;
      const isStaff = panel?.supportRoleId && interaction.member.roles?.cache?.has(panel.supportRoleId);
      const isAdmin = interaction.member.permissions?.has(PermissionFlagsBits.ManageChannels);

      if (!isOpener && !isStaff && !isAdmin) {
        return interaction.reply({
          content: '❌ Only the ticket creator or staff can close this ticket.',
          flags: MessageFlags.Ephemeral,
        });
      }

      await interaction.reply({ content: LocalizationService.get('ticket_closing', lang) });

      try {
        // Mark closed in DB without storing room messages
        ticket.status = 'Closed';
        ticket.closedAt = new Date();
        await ticket.save();

        // Optionally DM a lightweight recent-messages summary without persisting to MongoDB
        try {
          const recent = await interaction.channel.messages.fetch({ limit: 50 });
          const lines = [...recent.values()]
            .reverse()
            .filter(m => m.content || m.attachments.size > 0)
            .map(m => `[${new Date(m.createdTimestamp).toISOString()}] ${m.author.tag}: ${m.content || '[attachment]'}`);

          if (lines.length > 0) {
            const opener = await interaction.client.users.fetch(ticket.openerId).catch(() => null);
            if (opener) {
              await opener.send({
                content: LocalizationService.get('ticket_transcript_dm', lang, {
                  channel: interaction.channel.name,
                  guild: interaction.guild.name,
                }),
                files: [{
                  attachment: Buffer.from(lines.join('\n')),
                  name: `transcript-${interaction.channel.name}.txt`,
                }],
              }).catch(() => {});
            }
          }
        } catch {
          // Ignore DM failures
        }

        setTimeout(() => {
          interaction.channel.delete().catch(() => {});
        }, 5000);
      } catch (error) {
        console.error('Error closing ticket:', error);
        await interaction.followUp({ content: LocalizationService.get('ticket_error_close', lang) }).catch(() => {});
        setTimeout(() => {
          interaction.channel.delete().catch(() => {});
        }, 5000);
      }
      return;
    }
  }

  // --- Handle Modal Submissions ---
  if (interaction.isModalSubmit()) {
    // Birthday Modal
    if (interaction.customId === 'birthday_modal_set') {
      const birthdaySettings = await GuildSettings.findOne({ guildId: interaction.guildId }).lean();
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

          const settings = await GuildSettings.findOne({ guildId }).lean();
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

            // If anti-raid verify/isolation timed this user out, clear it after successful verification.
            if (member.isCommunicationDisabled?.() && member.moderatable) {
              await member.timeout(null, 'Verification completed');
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
