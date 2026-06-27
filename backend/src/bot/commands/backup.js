import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Backup } from '../../models/Backup.js';
import { BackupSchedule } from '../../models/BackupSchedule.js';
import { BackupService } from '../../services/BackupService.js';

const MAX_BACKUPS = 25;

export const data = new SlashCommandBuilder()
  .setName('backup')
  .setDescription('💾 Backup & restore your server')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand(sub =>
    sub
      .setName('save')
      .setDescription('Save a snapshot of your server (roles, channels, settings)')
      .addStringOption(opt =>
        opt.setName('name').setDescription('Give it a name like "pre-update" or "stable"').setMaxLength(100)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('list')
      .setDescription('See all your backups')
  )
  .addSubcommand(sub =>
    sub
      .setName('restore')
      .setDescription('Restore a backup (use number from /backup list)')
      .addIntegerOption(opt =>
        opt.setName('number').setDescription('The backup number from the list').setRequired(true).setMinValue(1)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('delete')
      .setDescription('Delete a backup (use number from /backup list)')
      .addIntegerOption(opt =>
        opt.setName('number').setDescription('The backup number from the list').setRequired(true).setMinValue(1)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('info')
      .setDescription('View details of a backup')
      .addIntegerOption(opt =>
        opt.setName('number').setDescription('The backup number from the list').setRequired(true).setMinValue(1)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('auto')
      .setDescription('Toggle automatic backups')
      .addBooleanOption(opt =>
        opt.setName('enabled').setDescription('Turn auto-backup on or off').setRequired(true)
      )
      .addStringOption(opt =>
        opt.setName('frequency').setDescription('How often to backup').addChoices(
          { name: 'Every day', value: 'daily' },
          { name: 'Every week', value: 'weekly' }
        )
      )
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  try {
    switch (sub) {
      case 'save': return handleSave(interaction);
      case 'list': return handleList(interaction);
      case 'restore': return handleRestore(interaction);
      case 'delete': return handleDelete(interaction);
      case 'info': return handleInfo(interaction);
      case 'auto': return handleAuto(interaction);
    }
  } catch (error) {
    console.error('[Backup] Error:', error);
    return interaction.reply({ content: '❌ Backup operation failed. Please try again.', ephemeral: true });
  }
}

// Helper: resolve a number to a backup document
async function resolveBackup(interaction, number) {
  const backup = await Backup.findOne({ guildId: interaction.guild.id })
    .sort({ createdAt: -1 })
    .skip(number - 1);

  if (!backup) {
    const total = await Backup.countDocuments({ guildId: interaction.guild.id });
    return { error: `❌ No backup at number **${number}**. There are **${total}** backup${total !== 1 ? 's' : ''}. Use \`/backup list\` to see them.` };
  }
  return { backup };
}

// ─── SAVE ────────────────────────────────────────────────────────
async function handleSave(interaction) {
  const name = interaction.options.getString('name') || `Backup ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
  const guild = interaction.guild;

  await interaction.deferReply({ ephemeral: true });

  const count = await Backup.countDocuments({ guildId: guild.id });
  if (count >= MAX_BACKUPS) {
    return interaction.editReply({
      content: `⚠️ You've reached the **${MAX_BACKUPS} backup limit**.\n\nUse \`/backup list\` then \`/backup delete\` to remove old ones.`,
    });
  }

  const backup = await BackupService.createBackup(guild, interaction.user.id, name);

  const embed = new EmbedBuilder()
    .setTitle('✅ Backup Saved!')
    .setDescription(`**${name}**`)
    .setColor(0x57f287)
    .addFields(
      { name: '📋 Roles', value: `${backup.metadata?.roleCount || 0}`, inline: true },
      { name: '💬 Channels', value: `${backup.metadata?.channelCount || 0}`, inline: true },
      { name: '📦 Size', value: formatBytes(backup.size || 0), inline: true },
    )
    .setFooter({ text: `Backup #${count + 1} of ${MAX_BACKUPS}` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

// ─── LIST ────────────────────────────────────────────────────────
async function handleList(interaction) {
  const backups = await Backup.find({ guildId: interaction.guild.id })
    .sort({ createdAt: -1 })
    .limit(15)
    .select('name type createdAt createdBy size metadata');

  if (backups.length === 0) {
    return interaction.reply({ content: '📭 **No backups yet.**\n\nCreate one with `/backup save`', ephemeral: true });
  }

  const totalSize = backups.reduce((sum, b) => sum + (b.size || 0), 0);

  const lines = backups.map((b, i) => {
    const date = `<t:${Math.floor(b.createdAt.getTime() / 1000)}:R>`;
    const icon = b.type === 'auto' ? '🔄' : '📝';
    return `**#${i + 1}** ${icon} **${b.name}** — ${date} — ${formatBytes(b.size || 0)}`;
  }).join('\n');

  const embed = new EmbedBuilder()
    .setTitle('💾 Your Backups')
    .setDescription(lines)
    .setColor(0x5865f2)
    .setFooter({ text: `${backups.length} backup${backups.length !== 1 ? 's' : ''} • Total: ${formatBytes(totalSize)} • Use #number to restore/delete` })
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── RESTORE (by number) ─────────────────────────────────────────
async function handleRestore(interaction) {
  const number = interaction.options.getInteger('number');
  const { error, backup } = await resolveBackup(interaction, number);
  if (error) return interaction.reply({ content: error, ephemeral: true });

  // Confirmation with buttons
  const embed = new EmbedBuilder()
    .setTitle('⚠️ Are you sure?')
    .setDescription([
      `This will **replace your current server** with backup **#${number}**:`,
      '',
      `**${backup.name}**`,
      `• ${backup.metadata?.roleCount || 0} roles • ${backup.metadata?.channelCount || 0} channels`,
      `• Created <t:${Math.floor(backup.createdAt.getTime() / 1000)}:R>`,
      '',
      '**Existing roles and channels will be deleted and recreated.**',
    ].join('\n'))
    .setColor(0xfee75c);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`bk_restore_${number}`).setLabel('Yes, restore it').setStyle(ButtonStyle.Danger).setEmoji('⚠️'),
    new ButtonBuilder().setCustomId('bk_cancel').setLabel('Cancel').setStyle(ButtonStyle.Secondary),
  );

  const response = await interaction.reply({ embeds: [embed], components: [row], ephemeral: true, fetchReply: true });

  const collector = response.createMessageComponentCollector({
    filter: i => i.user.id === interaction.user.id,
    time: 30000,
    max: 1,
  });

  collector.on('collect', async (btn) => {
    if (btn.customId === 'bk_cancel') {
      return btn.update({ content: '✅ Restore cancelled.', embeds: [], components: [] });
    }

    await btn.update({ content: '🔄 **Restoring...** This may take a moment.', embeds: [], components: [] });

    try {
      // Re-fetch with data
      const fullBackup = await Backup.findOne({ _id: backup._id, guildId: interaction.guild.id }).select('+data');
      await BackupService.restoreBackup(interaction.guild, fullBackup);
      await interaction.editReply({ content: '✅ **Backup restored!** Roles and channels have been recreated.' });
    } catch (err) {
      console.error('[Backup] Restore failed:', err);
      await interaction.editReply({ content: '❌ Restore failed. Some items may have been partially created.' });
    }
  });

  collector.on('end', (collected) => {
    if (collected.size === 0) {
      interaction.editReply({ content: '⏰ Timed out. No changes made.', embeds: [], components: [] });
    }
  });
}

// ─── DELETE (by number) ──────────────────────────────────────────
async function handleDelete(interaction) {
  const number = interaction.options.getInteger('number');
  const { error, backup } = await resolveBackup(interaction, number);
  if (error) return interaction.reply({ content: error, ephemeral: true });

  // Confirmation
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`bk_del_${number}`).setLabel('Yes, delete').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('bk_del_cancel').setLabel('Keep it').setStyle(ButtonStyle.Secondary),
  );

  const response = await interaction.reply({
    content: `🗑️ Delete backup **#${number}**: **${backup.name}**?`,
    components: [row],
    ephemeral: true,
    fetchReply: true,
  });

  const collector = response.createMessageComponentCollector({
    filter: i => i.user.id === interaction.user.id,
    time: 15000,
    max: 1,
  });

  collector.on('collect', async (btn) => {
    if (btn.customId === 'bk_del_cancel') {
      return btn.update({ content: '✅ Backup kept.', components: [] });
    }

    await Backup.findByIdAndDelete(backup._id);
    await btn.update({ content: `✅ Deleted backup **#${number}**: ${backup.name}`, components: [] });
  });

  collector.on('end', (collected) => {
    if (collected.size === 0) {
      interaction.editReply({ content: '⏰ Timed out. Backup kept.', components: [] });
    }
  });
}

// ─── INFO (by number) ────────────────────────────────────────────
async function handleInfo(interaction) {
  const number = interaction.options.getInteger('number');
  const { error, backup } = await resolveBackup(interaction, number);
  if (error) return interaction.reply({ content: error, ephemeral: true });

  const embed = new EmbedBuilder()
    .setTitle(`💾 Backup #${number}: ${backup.name}`)
    .setColor(0x5865f2)
    .addFields(
      { name: 'Type', value: backup.type === 'auto' ? '🔄 Automatic' : '📝 Manual', inline: true },
      { name: 'Created', value: `<t:${Math.floor(backup.createdAt.getTime() / 1000)}:F>`, inline: true },
      { name: 'By', value: `<@${backup.createdBy}>`, inline: true },
      { name: '📋 Roles', value: `${backup.metadata?.roleCount || 0}`, inline: true },
      { name: '💬 Channels', value: `${backup.metadata?.channelCount || 0}`, inline: true },
      { name: '📦 Size', value: formatBytes(backup.size || 0), inline: true },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── AUTO ────────────────────────────────────────────────────────
async function handleAuto(interaction) {
  const enabled = interaction.options.getBoolean('enabled');
  const frequency = interaction.options.getString('frequency') || 'weekly';

  let schedule = await BackupSchedule.findOne({ guildId: interaction.guild.id });
  if (!schedule) schedule = new BackupSchedule({ guildId: interaction.guild.id });

  schedule.enabled = enabled;
  schedule.frequency = frequency;
  schedule.updatedAt = new Date();

  if (enabled) {
    schedule.nextRun = new Date(Date.now() + (frequency === 'daily' ? 86400000 : 604800000));
  } else {
    schedule.nextRun = null;
  }

  await schedule.save();

  const embed = new EmbedBuilder()
    .setTitle(enabled ? '✅ Auto-Backup Enabled' : '⏹️ Auto-Backup Disabled')
    .setColor(enabled ? 0x57f287 : 0xed4245);

  if (enabled) {
    embed.setDescription(`Backing up **${frequency}**\nNext backup: <t:${Math.floor(schedule.nextRun.getTime() / 1000)}:R>`);
  } else {
    embed.setDescription('Your server will no longer be backed up automatically.');
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── HELPER ──────────────────────────────────────────────────────
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
