import { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } from 'discord.js';
import { UserActivity } from '../../models/UserActivity.js';
import { config as botConfig } from '../../config/config.js';

const TOP_COUNT = 15;

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('View the server XP leaderboard')
  .addSubcommand(sub =>
    sub
      .setName('top')
      .setDescription('Show the top members by XP')
      .addIntegerOption(opt =>
        opt.setName('page').setDescription('Page number').setMinValue(1)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('me')
      .setDescription('See your rank and XP stats')
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();

  try {
    switch (sub) {
      case 'top': return handleTop(interaction);
      case 'me': return handleMe(interaction);
    }
  } catch (error) {
    console.error('[Leaderboard] Error:', error);
    return interaction.reply({ content: '❌ Something went wrong.', ephemeral: true });
  }
}

// ─── TOP ─────────────────────────────────────────────────────────
async function handleTop(interaction) {
  const page = interaction.options.getInteger('page') || 1;
  const skip = (page - 1) * TOP_COUNT;
  const guildId = interaction.guild.id;

  const entries = await UserActivity.find({ guildId })
    .sort({ xp: -1 })
    .skip(skip)
    .limit(TOP_COUNT);

  const totalUsers = await UserActivity.countDocuments({ guildId });

  if (entries.length === 0) {
    return interaction.reply({
      content: totalUsers === 0
        ? '📭 No one has earned XP yet. Start chatting to level up!'
        : '📭 No more entries on this page.',
      ephemeral: true,
    });
  }

  // Fetch member info for display names
  const lines = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const rank = skip + i + 1;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `\`${rank}\``;
    const progressBar = getProgressBar(entry.level);

    try {
      const member = await interaction.guild.members.fetch(entry.userId);
      const name = member.nickname || member.user.username;
      lines.push(`${medal} **${name}** — Level **${entry.level}** ${progressBar} • ${formatXP(entry.xp)} XP`);
    } catch {
      lines.push(`${medal} <@${entry.userId}> — Level **${entry.level}** ${progressBar} • ${formatXP(entry.xp)} XP`);
    }
  }

  const totalPages = Math.ceil(totalUsers / TOP_COUNT);

  const embed = new EmbedBuilder()
    .setTitle(`🏆 ${interaction.guild.name} Leaderboard`)
    .setDescription(lines.join('\n\n'))
    .setColor(0xf1c40f)
    .setThumbnail(interaction.guild.iconURL())
    .setFooter({
      text: `Page ${page}/${totalPages} • ${totalUsers} ranked members`
    })
    .setTimestamp();

  // Add profile link button if available
  const frontendUrls = botConfig.api.frontendUrl ? botConfig.api.frontendUrl.split(',').map(url => url.trim()) : [];
  const primaryUrl = frontendUrls.find(url => url.startsWith('http'));

  const components = [];
  if (primaryUrl) {
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('View Full Leaderboard')
        .setStyle(ButtonStyle.Link)
        .setURL(`${primaryUrl}/leaderboard/${guildId}`)
    );
    components.push(row);
  }

  await interaction.reply({ embeds: [embed], components });
}

// ─── ME ──────────────────────────────────────────────────────────
async function handleMe(interaction) {
  const guildId = interaction.guild.id;
  const userId = interaction.user.id;

  const activity = await UserActivity.findOne({ guildId, userId });

  if (!activity) {
    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setTitle('📊 Your Stats')
        .setDescription('You haven\'t earned any XP yet! Start chatting to level up.')
        .setColor(0x95a5a6)
        .setThumbnail(interaction.user.displayAvatarURL())
      ],
      ephemeral: true,
    });
  }

  const rank = await UserActivity.countDocuments({ guildId, xp: { $gt: activity.xp } }) + 1;
  const totalUsers = await UserActivity.countDocuments({ guildId });
  const xpForNext = getXPForLevel(activity.level + 1);
  const xpForCurrent = getXPForLevel(activity.level);
  const progress = xpForNext - xpForCurrent > 0
    ? Math.round(((activity.xp - xpForCurrent) / (xpForNext - xpForCurrent)) * 100)
    : 100;
  const progressBar = getProgressBar(activity.level, 15);

  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

  const embed = new EmbedBuilder()
    .setTitle(`${interaction.user.username}'s Rank`)
    .setColor(0x5865f2)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '🏅 Rank', value: `${medal} of ${totalUsers}`, inline: true },
      { name: '⭐ Level', value: `${activity.level}`, inline: true },
      { name: '✨ XP', value: `${formatXP(activity.xp)}`, inline: true },
      { name: '📈 Progress to Level ' + (activity.level + 1), value: `${progressBar} ${progress}%`, inline: false },
      { name: '💬 Messages', value: `${activity.messageCount.toLocaleString()}`, inline: true }
    )
    .setFooter({ text: `${xpForNext - activity.xp} XP to next level` })
    .setTimestamp();

  // Add view rank card link
  const frontendUrls = botConfig.api.frontendUrl ? botConfig.api.frontendUrl.split(',').map(url => url.trim()) : [];
  const primaryUrl = frontendUrls.find(url => url.startsWith('http'));

  const components = [];
  if (primaryUrl) {
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('View Profile')
        .setStyle(ButtonStyle.Link)
        .setURL(`${primaryUrl}/leaderboard/${guildId}`)
    );
    components.push(row);
  }

  await interaction.reply({ embeds: [embed], components, ephemeral: true });
}

// ─── HELPERS ─────────────────────────────────────────────────────
function getProgressBar(level, length = 10) {
  // Simple visual indicator based on level tier
  const tier = Math.min(Math.floor(level / 10), 5);
  const filled = Math.min(level % 10, length);
  return '`' + '█'.repeat(filled) + '░'.repeat(length - filled) + '`';
}

function formatXP(xp) {
  if (xp >= 1000000) return (xp / 1000000).toFixed(1) + 'M';
  if (xp >= 1000) return (xp / 1000).toFixed(1) + 'K';
  return xp.toLocaleString();
}

function getXPForLevel(level) {
  // XP curve: each level requires more XP
  return Math.floor(100 * Math.pow(level, 1.5));
}
