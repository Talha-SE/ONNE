import { SlashCommandBuilder, EmbedBuilder, ChannelType, PermissionFlagsBits, Role } from 'discord.js';
import { ScheduledAnnouncement } from '../../models/ScheduledAnnouncement.js';

const MENTION_CHOICES = [
  { name: 'None (no ping)', value: 'none' },
  { name: '@here', value: '@here' },
  { name: '@everyone', value: '@everyone' },
];

const SCHEDULE_CHOICES = [
  { name: '1 minute', value: 1 },
  { name: '5 minutes', value: 5 },
  { name: '10 minutes', value: 10 },
  { name: '30 minutes', value: 30 },
  { name: '1 hour', value: 60 },
  { name: '3 hours', value: 180 },
  { name: '6 hours', value: 360 },
  { name: '12 hours', value: 720 },
  { name: '1 day', value: 1440 },
  { name: '3 days', value: 4320 },
];

export const data = new SlashCommandBuilder()
  .setName('announce')
  .setDescription('📢 Send or schedule announcements')
  .addSubcommand(sub =>
    sub
      .setName('send')
      .setDescription('Send an announcement right now')
      .addChannelOption(opt =>
        opt.setName('channel').setDescription('Where to send it').addChannelTypes(ChannelType.GuildText).setRequired(true)
      )
      .addStringOption(opt =>
        opt.setName('title').setDescription('Announcement title').setRequired(true).setMaxLength(256)
      )
      .addStringOption(opt =>
        opt.setName('message').setDescription('What to say (supports **bold**, links, mentions)').setRequired(true).setMaxLength(4000)
      )
      .addRoleOption(opt =>
        opt.setName('role').setDescription('Role to ping (optional)')
      )
      .addBooleanOption(opt =>
        opt.setName('ping_here').setDescription('Ping @here instead of a role')
      )
      .addBooleanOption(opt =>
        opt.setName('ping_everyone').setDescription('Ping @everyone (use carefully!)')
      )
      .addStringOption(opt =>
        opt.setName('color').setDescription('Hex color like #ff0000 (default: blue)')
      )
      .addStringOption(opt =>
        opt.setName('image').setDescription('Image URL to attach')
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('schedule')
      .setDescription('Schedule an announcement for later')
      .addChannelOption(opt =>
        opt.setName('channel').setDescription('Where to send it').addChannelTypes(ChannelType.GuildText).setRequired(true)
      )
      .addStringOption(opt =>
        opt.setName('title').setDescription('Announcement title').setRequired(true).setMaxLength(256)
      )
      .addStringOption(opt =>
        opt.setName('message').setDescription('What to say').setRequired(true).setMaxLength(4000)
      )
      .addIntegerOption(opt =>
        opt.setName('delay').setDescription('When to send it').setRequired(true).setChoices(SCHEDULE_CHOICES)
      )
      .addRoleOption(opt =>
        opt.setName('role').setDescription('Role to ping')
      )
      .addBooleanOption(opt =>
        opt.setName('ping_here').setDescription('Ping @here')
      )
      .addBooleanOption(opt =>
        opt.setName('ping_everyone').setDescription('Ping @everyone')
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('list')
      .setDescription('See all scheduled announcements')
  )
  .addSubcommand(sub =>
    sub
      .setName('cancel')
      .setDescription('Cancel a pending announcement')
      .addStringOption(opt =>
        opt.setName('number').setDescription('Announcement number from /announce list').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('preview')
      .setDescription('See how an announcement will look (only you can see)')
      .addStringOption(opt =>
        opt.setName('title').setDescription('Title').setRequired(true).setMaxLength(256)
      )
      .addStringOption(opt =>
        opt.setName('message').setDescription('Message').setRequired(true).setMaxLength(4000)
      )
      .addStringOption(opt =>
        opt.setName('color').setDescription('Hex color like #ff0000')
      )
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  try {
    switch (sub) {
      case 'send': return handleSend(interaction);
      case 'schedule': return handleSchedule(interaction);
      case 'list': return handleList(interaction);
      case 'cancel': return handleCancel(interaction);
      case 'preview': return handlePreview(interaction);
    }
  } catch (error) {
    console.error('[Announce] Error:', error);
    return interaction.reply({ content: '❌ Something went wrong.', ephemeral: true });
  }
}

// ─── SEND ────────────────────────────────────────────────────────
async function handleSend(interaction) {
  const channel = interaction.options.getChannel('channel');
  const title = interaction.options.getString('title');
  const message = interaction.options.getString('message');
  const role = interaction.options.getRole('role');
  const pingHere = interaction.options.getBoolean('ping_here') || false;
  const pingEveryone = interaction.options.getBoolean('ping_everyone') || false;
  const colorHex = interaction.options.getString('color');
  const imageUrl = interaction.options.getString('image');

  await interaction.deferReply({ ephemeral: true });

  const botPerms = channel.permissionsFor(interaction.client.user);
  if (!botPerms?.has(PermissionFlagsBits.SendMessages)) {
    return interaction.editReply({ content: `❌ I can't send messages in ${channel}. Check my permissions.` });
  }

  const embed = buildEmbed({ title, message, colorHex, imageUrl, author: interaction.user });
  const mention = buildMention(role, pingHere, pingEveryone);

  const sent = await channel.send({ content: mention || undefined, embeds: [embed] });

  await ScheduledAnnouncement.create({
    guildId: interaction.guild.id,
    channelIds: [channel.id],
    content: message,
    scheduledFor: new Date(),
    status: 'sent',
    embed: { title, description: message, color: colorHex || '#5865f2' },
    sentMessages: [{ channelId: channel.id, messageId: sent.id, sentAt: new Date() }],
  });

  await interaction.editReply({ content: `✅ Announcement sent in ${channel}! [Jump to message](${sent.url})` });
}

// ─── SCHEDULE ────────────────────────────────────────────────────
async function handleSchedule(interaction) {
  const channel = interaction.options.getChannel('channel');
  const title = interaction.options.getString('title');
  const message = interaction.options.getString('message');
  const delayMinutes = interaction.options.getInteger('delay');
  const role = interaction.options.getRole('role');
  const pingHere = interaction.options.getBoolean('ping_here') || false;
  const pingEveryone = interaction.options.getBoolean('ping_everyone') || false;

  await interaction.deferReply({ ephemeral: true });

  const scheduledFor = new Date(Date.now() + delayMinutes * 60 * 1000);
  const mention = buildMention(role, pingHere, pingEveryone);

  const doc = await ScheduledAnnouncement.create({
    guildId: interaction.guild.id,
    channelIds: [channel.id],
    content: message,
    scheduledFor,
    status: 'pending',
    embed: { title, description: message, color: '#5865f2' },
    mentions: mention ? [mention] : [],
    authorId: interaction.user.id,
  });

  // Auto-send after delay
  setTimeout(async () => {
    try {
      const d = await ScheduledAnnouncement.findById(doc._id);
      if (!d || d.status !== 'pending') return;
      const ch = await interaction.client.channels.fetch(channel.id).catch(() => null);
      if (!ch) return;

      const embed = buildEmbed({ title, message, author: null });
      const sent = await ch.send({ content: mention || undefined, embeds: [embed] });

      d.status = 'sent';
      d.sentMessages = [{ channelId: ch.id, messageId: sent.id, sentAt: new Date() }];
      await d.save();
    } catch (err) {
      console.error('[Announce] Scheduled send failed:', err);
      await ScheduledAnnouncement.findByIdAndUpdate(doc._id, { status: 'failed' });
    }
  }, delayMinutes * 60 * 1000);

  const timeStr = `<t:${Math.floor(scheduledFor.getTime() / 1000)}:R>`;
  await interaction.editReply({ content: `✅ Announcement will be sent in ${channel} ${timeStr}` });
}

// ─── LIST ────────────────────────────────────────────────────────
async function handleList(interaction) {
  const pending = await ScheduledAnnouncement.find({
    guildId: interaction.guild.id,
    status: 'pending',
  }).sort({ scheduledFor: 1 }).limit(10);

  if (pending.length === 0) {
    return interaction.reply({ content: '📭 **No scheduled announcements.**\n\nUse `/announce schedule` to schedule one.', ephemeral: true });
  }

  const list = pending.map((a, i) => {
    const time = `<t:${Math.floor(a.scheduledFor.getTime() / 1000)}:R>`;
    const ch = `<#${a.channelIds?.[0]}>`;
    const t = a.embed?.title || a.content.substring(0, 40);
    return `**${i + 1}.** ${ch} — \`${t}\` — ${time}`;
  }).join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`📅 Scheduled Announcements (${pending.length})`)
    .setDescription(list)
    .setFooter({ text: 'Use /announce cancel with a number to cancel' })
    .setColor(0x5865f2)
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── CANCEL (by number, not ID!) ─────────────────────────────────
async function handleCancel(interaction) {
  const numStr = interaction.options.getString('number');
  const num = parseInt(numStr);

  if (isNaN(num) || num < 1) {
    return interaction.reply({ content: '❌ Enter a valid number from the list. Use `/announce list` to see numbers.', ephemeral: true });
  }

  const pending = await ScheduledAnnouncement.find({
    guildId: interaction.guild.id,
    status: 'pending',
  }).sort({ scheduledFor: 1 }).limit(10);

  if (pending.length === 0) {
    return interaction.reply({ content: '❌ No pending announcements to cancel.', ephemeral: true });
  }

  if (num > pending.length) {
    return interaction.reply({ content: `❌ Number **${num}** is out of range. There are only **${pending.length}** pending announcements.`, ephemeral: true });
  }

  const target = pending[num - 1];
  await ScheduledAnnouncement.findByIdAndDelete(target._id);

  const title = target.embed?.title || target.content.substring(0, 40);
  await interaction.reply({ content: `✅ Cancelled announcement **#${num}**: \`${title}\`` });
}

// ─── PREVIEW ─────────────────────────────────────────────────────
async function handlePreview(interaction) {
  const title = interaction.options.getString('title');
  const message = interaction.options.getString('message');
  const colorHex = interaction.options.getString('color');

  const embed = buildEmbed({ title, message, colorHex, imageUrl: null, author: interaction.user });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── HELPERS ─────────────────────────────────────────────────────
function buildEmbed({ title, message, colorHex, imageUrl, author }) {
  const color = colorHex ? parseInt(colorHex.replace('#', ''), 16) : 0x5865f2;
  const embed = new EmbedBuilder()
    .setTitle(`📢 ${title}`)
    .setDescription(message)
    .setColor(isNaN(color) ? 0x5865f2 : color)
    .setTimestamp();

  if (imageUrl) embed.setImage(imageUrl);
  if (author) embed.setFooter({ text: `Announced by ${author.username}`, iconURL: author.displayAvatarURL() });
  return embed;
}

function buildMention(role, pingHere, pingEveryone) {
  if (pingEveryone) return '@everyone';
  if (pingHere) return '@here';
  if (role) return role.toString();
  return null;
}
