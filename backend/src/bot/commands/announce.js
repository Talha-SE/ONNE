import { SlashCommandBuilder, EmbedBuilder, ChannelType, PermissionFlagsBits } from 'discord.js';
import { ScheduledAnnouncement } from '../../models/ScheduledAnnouncement.js';
import { getGuildSettingsFull } from '../../services/cacheService.js';

export const data = new SlashCommandBuilder()
  .setName('announce')
  .setDescription('Create and manage announcements')
  .addSubcommand(sub =>
    sub
      .setName('send')
      .setDescription('Send an announcement now')
      .addChannelOption(opt =>
        opt.setName('channel').setDescription('Channel to send to').addChannelTypes(ChannelType.GuildText).setRequired(true)
      )
      .addStringOption(opt =>
        opt.setName('title').setDescription('Announcement title').setRequired(true).setMaxLength(256)
      )
      .addStringOption(opt =>
        opt.setName('message').setDescription('Announcement content (supports bold, links, mentions)').setRequired(true).setMaxLength(4000)
      )
      .addStringOption(opt =>
        opt.setName('color').setDescription('Hex color (e.g. #ff0000)')
      )
      .addStringOption(opt =>
        opt.setName('mention').setDescription('Who to ping: @here, @everyone, or a role ID')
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
        opt.setName('channel').setDescription('Channel to send to').addChannelTypes(ChannelType.GuildText).setRequired(true)
      )
      .addStringOption(opt =>
        opt.setName('title').setDescription('Announcement title').setRequired(true).setMaxLength(256)
      )
      .addStringOption(opt =>
        opt.setName('message').setDescription('Announcement content').setRequired(true).setMaxLength(4000)
      )
      .addIntegerOption(opt =>
        opt.setName('minutes_from_now').setDescription('Send in X minutes from now').setRequired(true).setMinValue(1).setMaxValue(10080)
      )
      .addStringOption(opt =>
        opt.setName('mention').setDescription('Who to ping: @here, @everyone, or a role ID')
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('list')
      .setDescription('List scheduled announcements')
  )
  .addSubcommand(sub =>
    sub
      .setName('cancel')
      .setDescription('Cancel a scheduled announcement')
      .addStringOption(opt =>
        opt.setName('id').setDescription('The announcement ID to cancel').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('preview')
      .setDescription('Preview how an announcement will look')
      .addStringOption(opt =>
        opt.setName('title').setDescription('Title').setRequired(true).setMaxLength(256)
      )
      .addStringOption(opt =>
        opt.setName('message').setDescription('Message content').setRequired(true).setMaxLength(4000)
      )
      .addStringOption(opt =>
        opt.setName('color').setDescription('Hex color (e.g. #ff0000)')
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

// ─── SEND NOW ────────────────────────────────────────────────────
async function handleSend(interaction) {
  const channel = interaction.options.getChannel('channel');
  const title = interaction.options.getString('title');
  const message = interaction.options.getString('message');
  const colorHex = interaction.options.getString('color');
  const mentionRaw = interaction.options.getString('mention');
  const imageUrl = interaction.options.getString('image');

  await interaction.deferReply({ ephemeral: true });

  // Verify bot can send
  const botPerms = channel.permissionsFor(interaction.client.user);
  if (!botPerms?.has(PermissionFlagsBits.SendMessages)) {
    return interaction.editReply({ content: `❌ I can't send messages in ${channel}.` });
  }

  // Build embed
  const embed = buildAnnouncementEmbed({ title, message, colorHex, imageUrl, author: interaction.user });

  // Build mention content
  let mentionContent = '';
  if (mentionRaw) {
    if (mentionRaw === '@here' || mentionRaw === '@everyone') {
      mentionContent = mentionRaw;
    } else {
      // Try as role ID
      const role = interaction.guild.roles.cache.get(mentionRaw.replace(/[^0-9]/g, ''));
      if (role) {
        mentionContent = role.toString();
      } else {
        mentionContent = `<@&${mentionRaw}>`;
      }
    }
  }

  const sent = await channel.send({
    content: mentionContent || undefined,
    embeds: [embed],
  });

  // Save to history
  await ScheduledAnnouncement.create({
    guildId: interaction.guild.id,
    channelIds: [channel.id],
    content: message,
    scheduledFor: new Date(),
    status: 'sent',
    embed: { title, description: message, color: colorHex || '#5865f2' },
    mentions: mentionContent ? [mentionContent] : [],
    sentMessages: [{ channelId: channel.id, messageId: sent.id, sentAt: new Date() }],
  });

  await interaction.editReply({ content: `✅ Announcement sent in ${channel}! [Jump to message](${sent.url})` });
}

// ─── SCHEDULE ────────────────────────────────────────────────────
async function handleSchedule(interaction) {
  const channel = interaction.options.getChannel('channel');
  const title = interaction.options.getString('title');
  const message = interaction.options.getString('message');
  const minutes = interaction.options.getInteger('minutes_from_now');
  const mentionRaw = interaction.options.getString('mention');

  await interaction.deferReply({ ephemeral: true });

  const scheduledFor = new Date(Date.now() + minutes * 60 * 1000);

  const announcement = await ScheduledAnnouncement.create({
    guildId: interaction.guild.id,
    channelIds: [channel.id],
    content: message,
    scheduledFor,
    status: 'pending',
    embed: { title, description: message, color: '#5865f2' },
    mentions: mentionRaw ? [mentionRaw] : [],
    authorId: interaction.user.id,
  });

  // Set up auto-send timer
  setTimeout(async () => {
    try {
      const doc = await ScheduledAnnouncement.findById(announcement._id);
      if (!doc || doc.status !== 'pending') return;

      const ch = await interaction.client.channels.fetch(channel.id).catch(() => null);
      if (!ch) return;

      let mentionContent = '';
      if (doc.mentions?.[0]) {
        const m = doc.mentions[0];
        if (m === '@here' || m === '@everyone') mentionContent = m;
        else {
          const role = interaction.guild.roles.cache.get(m.replace(/[^0-9]/g, ''));
          mentionContent = role ? role.toString() : m;
        }
      }

      const embed = buildAnnouncementEmbed({
        title: doc.embed?.title || 'Announcement',
        message: doc.content,
        colorHex: doc.embed?.color,
        author: null,
      });

      const sent = await ch.send({ content: mentionContent || undefined, embeds: [embed] });

      doc.status = 'sent';
      doc.sentMessages = [{ channelId: ch.id, messageId: sent.id, sentAt: new Date() }];
      await doc.save();
    } catch (err) {
      console.error('[Announce] Scheduled send failed:', err);
      await ScheduledAnnouncement.findByIdAndUpdate(announcement._id, { status: 'failed' });
    }
  }, minutes * 60 * 1000);

  await interaction.editReply({
    content: `✅ Announcement scheduled for <t:${Math.floor(scheduledFor.getTime() / 1000)}:R> in ${channel}!`,
  });
}

// ─── LIST ────────────────────────────────────────────────────────
async function handleList(interaction) {
  const pending = await ScheduledAnnouncement.find({
    guildId: interaction.guild.id,
    status: 'pending',
  }).sort({ scheduledFor: 1 }).limit(10);

  if (pending.length === 0) {
    return interaction.reply({ content: '📭 No scheduled announcements.', ephemeral: true });
  }

  const embed = new EmbedBuilder()
    .setTitle('📅 Scheduled Announcements')
    .setColor(0x5865f2)
    .setTimestamp();

  const list = pending.map((a, i) => {
    const time = `<t:${Math.floor(a.scheduledFor.getTime() / 1000)}:R>`;
    const ch = `<#${a.channelIds?.[0]}>`;
    const title = a.embed?.title || a.content.substring(0, 40);
    return `**${i + 1}.** ${ch} — \`${title}\` — ${time}\n    ID: \`${a._id}\``;
  }).join('\n\n');

  embed.setDescription(list);
  embed.setFooter({ text: `${pending.length} pending` });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── CANCEL ──────────────────────────────────────────────────────
async function handleCancel(interaction) {
  const id = interaction.options.getString('id');

  const doc = await ScheduledAnnouncement.findOneAndDelete({
    _id: id,
    guildId: interaction.guild.id,
    status: 'pending',
  });

  if (!doc) {
    return interaction.reply({ content: '❌ Announcement not found or already sent.', ephemeral: true });
  }

  await interaction.reply({ content: `✅ Cancelled announcement: **${doc.embed?.title || doc.content.substring(0, 40)}**`, ephemeral: true });
}

// ─── PREVIEW ─────────────────────────────────────────────────────
async function handlePreview(interaction) {
  const title = interaction.options.getString('title');
  const message = interaction.options.getString('message');
  const colorHex = interaction.options.getString('color');

  const embed = buildAnnouncementEmbed({ title, message, colorHex, imageUrl: null, author: interaction.user });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── HELPER ──────────────────────────────────────────────────────
function buildAnnouncementEmbed({ title, message, colorHex, imageUrl, author }) {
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
