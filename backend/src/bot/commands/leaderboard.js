import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { UserActivity } from '../../models/UserActivity.js';
import { config as botConfig } from '../../config/config.js';

const PAGE_SIZE = 10;

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('🏆 View XP rankings')
  .addSubcommand(sub =>
    sub
      .setName('top')
      .setDescription('Show the top members by XP')
      .addIntegerOption(opt =>
        opt.setName('page').setDescription('Page number (1, 2, 3...)').setMinValue(1)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('rank')
      .setDescription('Check your rank and XP stats')
      .addUserOption(opt =>
        opt.setName('user').setDescription('Check someone else\'s rank (optional)')
      )
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  try {
    switch (sub) {
      case 'top': return handleTop(interaction);
      case 'rank': return handleRank(interaction);
    }
  } catch (error) {
    console.error('[Leaderboard] Error:', error);
    const payload = { content: '❌ Something went wrong.', ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(payload);
    }
    return interaction.reply(payload);
  }
}

// ─── TOP ─────────────────────────────────────────────────────────
async function handleTop(interaction) {
  await interaction.deferReply();
  const page = interaction.options.getInteger('page') || 1;
  const skip = (page - 1) * PAGE_SIZE;
  const guildId = interaction.guild.id;

  const totalUsers = await UserActivity.countDocuments({ guildId });
  if (totalUsers === 0) {
    return interaction.editReply({
      embeds: [new EmbedBuilder()
        .setTitle(`🏆 ${interaction.guild.name}`)
        .setDescription('No one has earned XP yet.\nStart chatting to level up!')
        .setColor(0x95a5a6)
        .setThumbnail(interaction.guild.iconURL())
      ],
    });
  }

  const totalPages = Math.ceil(totalUsers / PAGE_SIZE);
  if (page > totalPages) {
    return interaction.editReply({ content: `❌ Page **${page}** doesn't exist. There are only **${totalPages}** pages.` });
  }

  const entries = await UserActivity.find({ guildId }).sort({ xp: -1 }).skip(skip).limit(PAGE_SIZE);

  const lines = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const rank = skip + i + 1;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `**#${rank}**`;

    try {
      const member = await interaction.guild.members.fetch(entry.userId);
      const name = member.nickname || member.user.username;
      const xpBar = miniBar(entry.level);
      lines.push(`${medal} ${name} — **Level ${entry.level}** ${xpBar} • ${formatXP(entry.xp)} XP`);
    } catch {
      lines.push(`${medal} <@${entry.userId}> — **Level ${entry.level}** • ${formatXP(entry.xp)} XP`);
    }
  }

  const embed = new EmbedBuilder()
    .setTitle(`🏆 ${interaction.guild.name} Leaderboard`)
    .setDescription(lines.join('\n'))
    .setColor(0xf1c40f)
    .setThumbnail(interaction.guild.iconURL())
    .setFooter({ text: `Page ${page}/${totalPages} • ${totalUsers} ranked member${totalUsers !== 1 ? 's' : ''}` })
    .setTimestamp();

  // Navigation buttons
  const components = [];
  if (totalPages > 1) {
    const row = new ActionRowBuilder();
    if (page > 1) {
      row.addComponents(
        new ButtonBuilder().setCustomId(`lb_prev_${page}`).setLabel('← Previous').setStyle(ButtonStyle.Secondary)
      );
    }
    if (page < totalPages) {
      row.addComponents(
        new ButtonBuilder().setCustomId(`lb_next_${page}_${totalPages}`).setLabel('Next →').setStyle(ButtonStyle.Secondary)
      );
    }
    components.push(row);
  }

  // Web link
  const frontendUrls = botConfig.api.frontendUrl ? botConfig.api.frontendUrl.split(',').map(u => u.trim()) : [];
  const primaryUrl = frontendUrls.find(u => u.startsWith('http'));
  if (primaryUrl) {
    const linkRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('View Full Leaderboard').setStyle(ButtonStyle.Link).setURL(`${primaryUrl}/leaderboard/${guildId}`)
    );
    components.push(linkRow);
  }

  const response = await interaction.editReply({ embeds: [embed], components });

  // Handle pagination buttons
  if (components.length > 0) {
    const collector = response.createMessageComponentCollector({
      filter: i => i.user.id === interaction.user.id,
      time: 60000,
    });

    collector.on('collect', async (btn) => {
      // Navigate to the right page
      if (btn.customId.startsWith('lb_prev_') || btn.customId.startsWith('lb_next_')) {
        // Re-run the command logic with the new page
        const currentPage = parseInt(btn.customId.split('_')[2]) || 1;
        const newPage = btn.customId.startsWith('lb_prev_') ? currentPage - 1 : currentPage + 1;

        // Re-fetch
        const newSkip = (newPage - 1) * PAGE_SIZE;
        const newEntries = await UserActivity.find({ guildId }).sort({ xp: -1 }).skip(newSkip).limit(PAGE_SIZE);

        const newLines = [];
        for (let i = 0; i < newEntries.length; i++) {
          const entry = newEntries[i];
          const rank = newSkip + i + 1;
          const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `**#${rank}**`;
          try {
            const member = await interaction.guild.members.fetch(entry.userId);
            const name = member.nickname || member.user.username;
            const xpBar = miniBar(entry.level);
            newLines.push(`${medal} ${name} — **Level ${entry.level}** ${xpBar} • ${formatXP(entry.xp)} XP`);
          } catch {
            newLines.push(`${medal} <@${entry.userId}> — **Level ${entry.level}** • ${formatXP(entry.xp)} XP`);
          }
        }

        const newEmbed = EmbedBuilder.from(response.embeds[0])
          .setDescription(newLines.join('\n'))
          .setFooter({ text: `Page ${newPage}/${totalPages} • ${totalUsers} ranked member${totalUsers !== 1 ? 's' : ''}` });

        const newComponents = [];
        const navRow = new ActionRowBuilder();
        if (newPage > 1) navRow.addComponents(new ButtonBuilder().setCustomId(`lb_prev_${newPage}`).setLabel('← Previous').setStyle(ButtonStyle.Secondary));
        if (newPage < totalPages) navRow.addComponents(new ButtonBuilder().setCustomId(`lb_next_${newPage}_${totalPages}`).setLabel('Next →').setStyle(ButtonStyle.Secondary));
        if (navRow.components.length > 0) newComponents.push(navRow);
        if (primaryUrl) {
          newComponents.push(new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('View Full Leaderboard').setStyle(ButtonStyle.Link).setURL(`${primaryUrl}/leaderboard/${guildId}`)
          ));
        }

        await btn.update({ embeds: [newEmbed], components: newComponents });
      }
    });
  }
}

// ─── RANK (replaces "me" — supports checking others) ─────────────
async function handleRank(interaction) {
  await interaction.deferReply();
  const targetUser = interaction.options.getUser('user') || interaction.user;
  const guildId = interaction.guild.id;

  const activity = await UserActivity.findOne({ guildId, userId: targetUser.id });

  if (!activity) {
    const isSelf = targetUser.id === interaction.user.id;
    return interaction.editReply({
      embeds: [new EmbedBuilder()
        .setTitle(`${targetUser.username}'s Rank`)
        .setDescription(isSelf
          ? 'You haven\'t earned any XP yet!\nStart chatting to level up.'
          : `${targetUser.username} hasn't earned any XP yet.`
        )
        .setColor(0x95a5a6)
        .setThumbnail(targetUser.displayAvatarURL())
      ],
    });
  }

  const rank = await UserActivity.countDocuments({ guildId, xp: { $gt: activity.xp } }) + 1;
  const totalUsers = await UserActivity.countDocuments({ guildId });
  const xpForNext = getXPForLevel(activity.level + 1);
  const xpForCurrent = getXPForLevel(activity.level);
  const progress = xpForNext - xpForCurrent > 0
    ? Math.round(((activity.xp - xpForCurrent) / (xpForNext - xpForCurrent)) * 100)
    : 100;

  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
  const progressBars = ['⬜', '🟩', '🟦', '🟪', '🟥', '🟧'];
  const barIndex = Math.min(Math.floor(activity.level / 10), progressBars.length - 1);
  const progressEmoji = progressBars[barIndex];

  const embed = new EmbedBuilder()
    .setTitle(`${targetUser.username}'s Stats`)
    .setColor(0x5865f2)
    .setThumbnail(targetUser.displayAvatarURL())
    .addFields(
      { name: '🏅 Rank', value: `${medal} / ${totalUsers}`, inline: true },
      { name: '⭐ Level', value: `${activity.level}`, inline: true },
      { name: '✨ Total XP', value: formatXP(activity.xp), inline: true },
      { name: `\u200b`, value: `\`${progressBar(progress)}\` **${progress}%**`, inline: false },
      { name: '💬 Messages', value: activity.messageCount.toLocaleString(), inline: true },
      { name: '📈 To Next Level', value: `${formatXP(xpForNext - activity.xp)} XP needed`, inline: true },
    )
    .setFooter({ text: `Level ${activity.level} → ${activity.level + 1}` })
    .setTimestamp();

  // Web profile link
  const frontendUrls = botConfig.api.frontendUrl ? botConfig.api.frontendUrl.split(',').map(u => u.trim()) : [];
  const primaryUrl = frontendUrls.find(u => u.startsWith('http'));

  const components = [];
  if (primaryUrl) {
    components.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('View Profile').setStyle(ButtonStyle.Link).setURL(`${primaryUrl}/leaderboard/${guildId}`)
    ));
  }

  await interaction.editReply({ embeds: [embed], components });
}

// ─── HELPERS ─────────────────────────────────────────────────────
function progressBar(pct, length = 15) {
  const filled = Math.round((pct / 100) * length);
  return '█'.repeat(filled) + '░'.repeat(length - filled);
}

function miniBar(level) {
  const filled = Math.min(level % 10, 10);
  return `\`${'█'.repeat(filled)}${'░'.repeat(10 - filled)}\``;
}

function formatXP(xp) {
  if (xp >= 1000000) return (xp / 1000000).toFixed(1) + 'M';
  if (xp >= 1000) return (xp / 1000).toFixed(1) + 'K';
  return xp.toLocaleString();
}

function getXPForLevel(level) {
  return Math.floor(100 * Math.pow(level, 1.5));
}
