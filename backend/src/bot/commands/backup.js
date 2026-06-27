import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Backup } from '../../models/Backup.js';
import { BackupSchedule } from '../../models/BackupSchedule.js';
import { BackupService } from '../../services/BackupService.js';

const MAX_BACKUPS = 25;

export const data = new SlashCommandBuilder()
  .setName('backup')
  .setDescription('Backup and restore server configuration')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand(sub =>
    sub
      .setName('create')
      .setDescription('Create a new server backup')
      .addStringOption(opt =>
        opt.setName('name').setDescription('Backup name (e.g. "pre-update")').setMaxLength(100)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('list')
      .setDescription('List all backups')
  )
  .addSubcommand(sub =>
    sub
      .setName('restore')
      .setDescription('Restore a backup')
      .addStringOption(opt =>
        opt.setName('id').setDescription('The backup ID to restore').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('delete')
      .setDescription('Delete a backup')
      .addStringOption(opt =>
        opt.setName('id').setDescription('The backup ID to delete').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('info')
      .setDescription('View backup details')
      .addStringOption(opt =>
        opt.setName('id').setDescription('The backup ID').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('schedule')
      .setDescription('Configure automatic backup schedule')
      .addBooleanOption(opt =>
        opt.setName('enabled').setDescription('Enable or disable auto-backup').setRequired(true)
      )
      .addStringOption(opt =>
        opt.setName('frequency').setDescription('Backup frequency').addChoices(
          { name: 'Daily', value: 'daily' },
          { name: 'Weekly', value: 'weekly' }
        )
      )
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();

  try {
    switch (sub) {
      case 'create': return handleCreate(interaction);
      case 'list': return handleList(interaction);
      case 'restore': return handleRestore(interaction);
      case 'delete': return handleDelete(interaction);
      case 'info': return handleInfo(interaction);
      case 'schedule': return handleSchedule(interaction);
    }
  } catch (error) {
    console.error('[Backup] Error:', error);
    return interaction.reply({ content: '❌ Backup operation failed. Please try again.', ephemeral: true });
  }
}

// ─── CREATE ──────────────────────────────────────────────────────
async function handleCreate(interaction) {
  const name = interaction.options.getString('name') || `Manual ${new Date().toLocaleString()}`;
  const guild = interaction.guild;

  await interaction.deferReply({ ephemeral: true });

  // Check backup limit
  const count = await Backup.countDocuments({ guildId: guild.id });
  if (count >= MAX_BACKUPS) {
    return interaction.editReply({
      content: `⚠️ You've reached the maximum of **${MAX_BACKUPS}** backups. Delete some first with \`/backup delete\`.`
    });
  }

  // Create backup using service
  const backup = await BackupService.createBackup(guild, interaction.user.id, name);

  const embed = new EmbedBuilder()
    .setTitle('✅ Backup Created')
    .setDescription(`**${name}**`)
    .setColor(0x57f287)
    .addFields(
      { name: 'Roles', value: `${backup.metadata?.roleCount || 0}`, inline: true },
      { name: 'Channels', value: `${backup.metadata?.channelCount || 0}`, inline: true },
      { name: 'Size', value: formatBytes(backup.size || 0), inline: true },
      { name: 'ID', value: `\`${backup._id}\``, inline: false }
    )
    .setFooter({ text: `Backup ${count + 1}/${MAX_BACKUPS}` })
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
    return interaction.reply({ content: '📭 No backups yet. Create one with `/backup create`.', ephemeral: true });
  }

  const totalSize = backups.reduce((sum, b) => sum + (b.size || 0), 0);

  const embed = new EmbedBuilder()
    .setTitle('💾 Server Backups')
    .setColor(0x5865f2)
    .setTimestamp();

  const list = backups.map((b, i) => {
    const date = `<t:${Math.floor(b.createdAt.getTime() / 1000)}:R>`;
    const type = b.type === 'auto' ? '🔄' : '📝';
    return `**${i + 1}.** ${type} **${b.name}** — ${date} — ${formatBytes(b.size || 0)}\n    ID: \`${b._id}\``;
  }).join('\n\n');

  embed.setDescription(list);
  embed.setFooter({ text: `${backups.length} backup${backups.length !== 1 ? 's' : ''} • Total: ${formatBytes(totalSize)}` });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── RESTORE ─────────────────────────────────────────────────────
async function handleRestore(interaction) {
  const id = interaction.options.getString('id');

  const backup = await Backup.findOne({ _id: id, guildId: interaction.guild.id }).select('+data');
  if (!backup) {
    return interaction.reply({ content: '❌ Backup not found.', ephemeral: true });
  }

  // Confirmation
  const embed = new EmbedBuilder()
    .setTitle('⚠️ Restore Backup?')
    .setDescription(`This will **replace** your current server roles and channels with:\n\n**${backup.name}**\nCreated <t:${Math.floor(backup.createdAt.getTime() / 1000)}:R>\nRoles: ${backup.metadata?.roleCount || 0} • Channels: ${backup.metadata?.channelCount || 0}`)
    .setColor(0xfee75c);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`backup_restore_yes_${id}`).setLabel('Yes, Restore').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(`backup_restore_no`).setLabel('Cancel').setStyle(ButtonStyle.Secondary)
  );

  const response = await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });

  const collector = response.createMessageComponentCollector({ filter: i => i.user.id === interaction.user.id, time: 30000, max: 1 });

  collector.on('collect', async (btnInteraction) => {
    if (btnInteraction.customId.startsWith('backup_restore_no')) {
      return btnInteraction.update({ content: '✅ Restore cancelled.', embeds: [], components: [] });
    }

    await btnInteraction.update({ content: '🔄 Restoring... This may take a moment.', embeds: [], components: [] });

    try {
      await BackupService.restoreBackup(interaction.guild, backup);
      await interaction.editReply({ content: '✅ Backup restored successfully! Roles and channels have been recreated.' });
    } catch (err) {
      console.error('[Backup] Restore error:', err);
      await interaction.editReply({ content: '❌ Restore failed. Some items may have been partially created.' });
    }
  });

  collector.on('end', (collected) => {
    if (collected.size === 0) {
      interaction.editReply({ content: '⏰ Restore timed out. No changes made.', embeds: [], components: [] });
    }
  });
}

// ─── DELETE ──────────────────────────────────────────────────────
async function handleDelete(interaction) {
  const id = interaction.options.getString('id');

  const backup = await Backup.findOneAndDelete({ _id: id, guildId: interaction.guild.id });
  if (!backup) {
    return interaction.reply({ content: '❌ Backup not found.', ephemeral: true });
  }

  await interaction.reply({ content: `✅ Deleted backup: **${backup.name}**`, ephemeral: true });
}

// ─── INFO ────────────────────────────────────────────────────────
async function handleInfo(interaction) {
  const id = interaction.options.getString('id');

  const backup = await Backup.findOne({ _id: id, guildId: interaction.guild.id })
    .select('name type createdAt createdBy size metadata');
  if (!backup) {
    return interaction.reply({ content: '❌ Backup not found.', ephemeral: true });
  }

  const embed = new EmbedBuilder()
    .setTitle(`💾 ${backup.name}`)
    .setColor(0x5865f2)
    .addFields(
      { name: 'Type', value: backup.type === 'auto' ? '🔄 Automatic' : '📝 Manual', inline: true },
      { name: 'Created', value: `<t:${Math.floor(backup.createdAt.getTime() / 1000)}:F>`, inline: true },
      { name: 'Created By', value: `<@${backup.createdBy}>`, inline: true },
      { name: 'Roles', value: `${backup.metadata?.roleCount || 0}`, inline: true },
      { name: 'Channels', value: `${backup.metadata?.channelCount || 0}`, inline: true },
      { name: 'Size', value: formatBytes(backup.size || 0), inline: true },
      { name: 'ID', value: `\`${backup._id}\``, inline: false }
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── SCHEDULE ────────────────────────────────────────────────────
async function handleSchedule(interaction) {
  const enabled = interaction.options.getBoolean('enabled');
  const frequency = interaction.options.getString('frequency') || 'weekly';

  let schedule = await BackupSchedule.findOne({ guildId: interaction.guild.id });
  if (!schedule) {
    schedule = new BackupSchedule({ guildId: interaction.guild.id });
  }

  schedule.enabled = enabled;
  schedule.frequency = frequency;
  schedule.updatedAt = new Date();

  if (enabled) {
    const intervalMs = frequency === 'daily' ? 86400000 : 604800000;
    schedule.nextRun = new Date(Date.now() + intervalMs);
  } else {
    schedule.nextRun = null;
  }

  await schedule.save();

  const embed = new EmbedBuilder()
    .setTitle(enabled ? '✅ Auto-Backup Enabled' : '⏹️ Auto-Backup Disabled')
    .setColor(enabled ? 0x57f287 : 0xed4245)
    .setTimestamp();

  if (enabled) {
    embed.setDescription(`Frequency: **${frequency}**\nNext backup: <t:${Math.floor(schedule.nextRun.getTime() / 1000)}:R>`);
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
