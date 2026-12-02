import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { Ticket } from '../../models/Ticket.js';
import { getGuildSettingsFull } from '../../services/cacheService.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';

const TICKET_CATEGORY_NAME = 'SUPPORT TICKETS';

export const data = new SlashCommandBuilder()
  .setName('ticket')
  .setDescription('🎫 Support ticket system')
  .addSubcommand(sub =>
    sub
      .setName('open')
      .setDescription('Open a new support ticket')
      .addStringOption(opt =>
        opt.setName('reason').setDescription('What do you need help with?').setRequired(true).setMaxLength(500)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('close')
      .setDescription('Close this ticket (use inside a ticket channel)')
      .addStringOption(opt =>
        opt.setName('reason').setDescription('Why closing? (optional)').setMaxLength(500)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('list')
      .setDescription('See all open tickets in this server')
  )
  .addSubcommand(sub =>
    sub
      .setName('add')
      .setDescription('Add a team member to this ticket')
      .addUserOption(opt =>
        opt.setName('user').setDescription('Who to add').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('remove')
      .setDescription('Remove someone from this ticket')
      .addUserOption(opt =>
        opt.setName('user').setDescription('Who to remove').setRequired(true)
      )
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  try {
    switch (sub) {
      case 'open': return handleOpen(interaction);
      case 'close': return handleClose(interaction);
      case 'list': return handleList(interaction);
      case 'add': return handleAdd(interaction);
      case 'remove': return handleRemove(interaction);
    }
  } catch (error) {
    console.error('[Ticket] Error:', error);
    const payload = { content: '❌ Something went wrong.', flags: MessageFlags.Ephemeral };
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(payload);
    }
    return interaction.reply(payload);
  }
}

// ─── OPEN ────────────────────────────────────────────────────────
async function handleOpen(interaction) {
  const reason = interaction.options.getString('reason');
  const guild = interaction.guild;
  const guildId = guild.id;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const existing = await Ticket.findOne({ guildId, openerId: interaction.user.id, status: 'Open' });
  if (existing) {
    const existingChannel =
      guild.channels.cache.get(existing.channelId) ||
      (await guild.channels.fetch(existing.channelId).catch(() => null));
    if (existingChannel) {
      return interaction.editReply({
        content: `⚠️ You already have an open ticket: <#${existing.channelId}>\nUse \`/ticket close\` to close it first.`,
      });
    }
    existing.status = 'Closed';
    existing.closedAt = new Date();
    await existing.save();
  }

  // Get or create category
  let category = guild.channels.cache.find(c => c.name === TICKET_CATEGORY_NAME && c.type === ChannelType.GuildCategory);
  if (!category) {
    category = await guild.channels.create({
      name: TICKET_CATEGORY_NAME,
      type: ChannelType.GuildCategory,
      permissionOverwrites: [{ id: guild.id, deny: [PermissionFlagsBits.ViewChannel] }],
    });
  }

  const ticketNumber = (await Ticket.countDocuments({ guildId })) + 1;

  const channel = await guild.channels.create({
    name: `ticket-${ticketNumber}`,
    type: ChannelType.GuildText,
    parent: category.id,
    permissionOverwrites: [
      { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
      { id: interaction.client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels] },
    ],
  });

  // Add staff role if configured
  const settings = await getGuildSettingsFull(guildId);
  const staffRole = guild.roles.cache.find(r => r.name === 'Staff' || r.name === 'Moderator' || r.name === 'Saya Mods');
  if (staffRole) {
    await channel.permissionOverwrites.edit(staffRole, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
  }

  const ticket = await Ticket.create({ guildId, channelId: channel.id, openerId: interaction.user.id, status: 'Open' });

  const embed = new EmbedBuilder()
    .setTitle(`🎫 Ticket #${ticketNumber}`)
    .setDescription([
      `Welcome ${interaction.user}!`,
      '',
      `**Reason:** ${reason}`,
      '',
      'A staff member will assist you shortly.',
      '',
      '**What you can do:**',
      '• Use `/ticket add @user` to bring someone in',
      '• Use `/ticket close` when you\'re done',
    ].join('\n'))
    .setColor(0x5865f2)
    .setTimestamp();

  const closeRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_close_${ticket._id}`)
      .setLabel('Close Ticket')
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Danger)
  );

  const welcomePayload = { embeds: [embed], components: [closeRow] };
  try {
    await sendBrandedMessage(channel, welcomePayload, { guildId, useWebhook: false });
  } catch {
    await channel.send(welcomePayload).catch(() => {});
  }

  await interaction.editReply({ content: `✅ Ticket opened: <#${channel.id}>` });
}

// ─── CLOSE ───────────────────────────────────────────────────────
async function handleClose(interaction) {
  const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'Open' });
  if (!ticket) {
    return interaction.reply({
      content: '❌ This isn\'t an open ticket channel.\n\n**Tip:** Use `/ticket close` inside the ticket channel you want to close.',
      flags: MessageFlags.Ephemeral,
    });
  }

  if (ticket.openerId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ content: '❌ Only the ticket creator or an admin can close this ticket.', flags: MessageFlags.Ephemeral });
  }

  await doClose(interaction, ticket._id, interaction.user, interaction.client);
}

async function doClose(interaction, ticketId, closer, client) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket || ticket.status !== 'Open') return;

  ticket.status = 'Closed';
  ticket.closedAt = new Date();
  await ticket.save();

  const embed = new EmbedBuilder()
    .setTitle('🎫 Ticket Closed')
    .setDescription(`Closed by ${closer}\nThis channel will be **deleted in 15 seconds**.`)
    .setColor(0xed4245)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] }).catch(() => {});

  setTimeout(async () => {
    try {
      await (await client.channels.fetch(ticket.channelId)).delete();
    } catch {}
  }, 15000);
}

// ─── LIST ────────────────────────────────────────────────────────
async function handleList(interaction) {
  const tickets = await Ticket.find({ guildId: interaction.guild.id, status: 'Open' }).sort({ createdAt: -1 }).limit(25);

  if (tickets.length === 0) {
    return interaction.reply({ content: '📭 **No open tickets.**\n\nUsers can create one with `/ticket open`', flags: MessageFlags.Ephemeral });
  }

  const list = tickets.map((t, i) => {
    const time = `<t:${Math.floor(t.createdAt.getTime() / 1000)}:R>`;
    return `**${i + 1}.** <#${t.channelId}> — ${t.openerId ? `<@${t.openerId}>` : 'Unknown'} — Opened ${time}`;
  }).join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`📋 Open Tickets (${tickets.length})`)
    .setDescription(list)
    .setColor(0x5865f2)
    .setTimestamp();

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

// ─── ADD ─────────────────────────────────────────────────────────
async function handleAdd(interaction) {
  const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'Open' });
  if (!ticket) {
    return interaction.reply({ content: '❌ This isn\'t an open ticket channel.', flags: MessageFlags.Ephemeral });
  }

  const user = interaction.options.getUser('user');
  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  if (!member) {
    return interaction.reply({ content: '❌ That user isn\'t in this server.', flags: MessageFlags.Ephemeral });
  }

  await interaction.channel.permissionOverwrites.edit(user.id, {
    ViewChannel: true, SendMessages: true, ReadMessageHistory: true,
  });

  await interaction.reply({ content: `✅ Added ${user} to this ticket.` });
}

// ─── REMOVE ──────────────────────────────────────────────────────
async function handleRemove(interaction) {
  const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'Open' });
  if (!ticket) {
    return interaction.reply({ content: '❌ This isn\'t an open ticket channel.', flags: MessageFlags.Ephemeral });
  }

  const user = interaction.options.getUser('user');
  if (user.id === ticket.openerId) {
    return interaction.reply({ content: '❌ You can\'t remove the ticket creator. Use `/ticket close` instead.', flags: MessageFlags.Ephemeral });
  }

  await interaction.channel.permissionOverwrites.edit(user.id, { ViewChannel: false });
  await interaction.reply({ content: `✅ Removed ${user} from this ticket.` });
}
