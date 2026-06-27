import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from 'discord.js';
import { Poll } from '../../models/Poll.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';

const MAX_OPTIONS = 10;

const DURATION_CHOICES = [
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
  { name: '7 days', value: 10080 },
];

export const data = new SlashCommandBuilder()
  .setName('poll')
  .setDescription('📊 Create interactive polls with live voting')
  .addSubcommand(sub =>
    sub
      .setName('create')
      .setDescription('Create a new poll')
      .addStringOption(opt =>
        opt.setName('question').setDescription('What do you want to ask?').setRequired(true).setMaxLength(300)
      )
      .addStringOption(opt =>
        opt.setName('options').setDescription('Options separated by | (e.g. Yes | No | Maybe)').setRequired(true).setMaxLength(600)
      )
      .addIntegerOption(opt =>
        opt.setName('duration').setDescription('How long should the poll last? (default: 1 hour)').setChoices(DURATION_CHOICES)
      )
      .addBooleanOption(opt =>
        opt.setName('anonymous').setDescription('Hide who voted for what')
      )
      .addBooleanOption(opt =>
        opt.setName('multiple').setDescription('Allow users to pick more than one option')
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('end')
      .setDescription('End the active poll in this channel')
  )
  .addSubcommand(sub =>
    sub
      .setName('results')
      .setDescription('Show results of the most recent poll in this channel')
  );

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  try {
    switch (sub) {
      case 'create': return handleCreate(interaction);
      case 'end': return handleEnd(interaction);
      case 'results': return handleResults(interaction);
    }
  } catch (error) {
    console.error('[Poll] Error:', error);
    const payload = { content: '❌ Something went wrong. Please try again.', ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(payload);
    }
    return interaction.reply(payload);
  }
}

// ─── CREATE ──────────────────────────────────────────────────────
async function handleCreate(interaction) {
  const question = interaction.options.getString('question');
  const rawOptions = interaction.options.getString('options');
  const durationMinutes = interaction.options.getInteger('duration') || 60;
  const anonymous = interaction.options.getBoolean('anonymous') || false;
  const allowMultiple = interaction.options.getBoolean('multiple') || false;

  const options = rawOptions.split('|').map(o => o.trim()).filter(o => o.length > 0);

  if (options.length < 2) {
    return interaction.reply({ content: '❌ You need at least **2 options** separated by `|`\n\n**Example:**\n`Yes | No | Maybe`', ephemeral: true });
  }
  if (options.length > MAX_OPTIONS) {
    return interaction.reply({ content: `❌ Maximum **${MAX_OPTIONS}** options allowed. You gave **${options.length}**.`, ephemeral: true });
  }

  const endsAt = new Date(Date.now() + durationMinutes * 60 * 1000);

  // Build embed
  const optionLines = options.map((opt, i) => `${getNumberEmoji(i + 1)} **${opt}**`).join('\n');
  const settings = [];
  if (anonymous) settings.push('Anonymous');
  if (allowMultiple) settings.push('Multi-choice');

  const embed = new EmbedBuilder()
    .setTitle(`📊 ${question}`)
    .setDescription(optionLines)
    .setColor(0x5865f2)
    .setFooter({
      text: `${settings.length ? settings.join(' • ') + ' • ' : ''}Ends ${formatDuration(durationMinutes)} • by ${interaction.user.username}`
    })
    .setTimestamp();

  // Build buttons
  const components = buildVoteRows(options);

  await interaction.deferReply({ ephemeral: true });
  const response = await sendBrandedMessage(interaction.channel, { embeds: [embed], components }, { allowWebhookWithComponents: true });
  await interaction.editReply({ content: '✅ Poll created!' });

  const poll = await Poll.create({
    guildId: interaction.guild.id,
    channelId: interaction.channel.id,
    question,
    options: options.map(text => ({ text, votes: 0, voters: [] })),
    settings: { allowMultiple, anonymous },
    status: 'active',
    endsAt,
    authorId: interaction.user.id,
    messageId: response.id,
  });

  // Button collector
  const collector = response.createMessageComponentCollector({ time: durationMinutes * 60 * 1000 });

  collector.on('collect', async (btn) => {
    const optionIndex = parseInt(btn.customId.replace('poll_vote_', ''));
    const voterId = btn.user.id;
    const pollDoc = await Poll.findById(poll._id);

    if (!pollDoc || pollDoc.status !== 'active') {
      return btn.reply({ content: '❌ This poll is no longer active.', ephemeral: true });
    }

    const option = pollDoc.options[optionIndex];
    const alreadyVoted = option.voters.includes(voterId);

    if (allowMultiple) {
      if (alreadyVoted) {
        // Toggle off
        option.votes = Math.max(0, option.votes - 1);
        option.voters = option.voters.filter(v => v !== voterId);
        await pollDoc.save();
        const embed2 = buildLiveEmbed(pollDoc);
        await response.edit({ embeds: [embed2] });
        return btn.reply({ content: `✅ Removed vote from **${option.text}**`, ephemeral: true });
      }
      option.votes += 1;
      option.voters.push(voterId);
      if (!pollDoc.voters.find(v => v.userId === voterId)) {
        pollDoc.voters.push({ userId: voterId, optionIndex });
      }
      await pollDoc.save();
      const embed2 = buildLiveEmbed(pollDoc);
      await response.edit({ embeds: [embed2] });
      return btn.reply({ content: `✅ Voted **${option.text}**`, ephemeral: true });
    }

    // Single-vote mode
    const globalVote = pollDoc.voters.find(v => v.userId === voterId);
    if (globalVote) {
      if (globalVote.optionIndex === optionIndex) {
        // Toggle off
        pollDoc.options[optionIndex].votes = Math.max(0, pollDoc.options[optionIndex].votes - 1);
        pollDoc.options[optionIndex].voters = pollDoc.options[optionIndex].voters.filter(v => v !== voterId);
        pollDoc.voters = pollDoc.voters.filter(v => v.userId !== voterId);
        await pollDoc.save();
        const embed2 = buildLiveEmbed(pollDoc);
        await response.edit({ embeds: [embed2] });
        return btn.reply({ content: `✅ Removed your vote from **${option.text}**`, ephemeral: true });
      }
      // Change vote
      const prevOption = pollDoc.options[globalVote.optionIndex];
      prevOption.votes = Math.max(0, prevOption.votes - 1);
      prevOption.voters = prevOption.voters.filter(v => v !== voterId);
      globalVote.optionIndex = optionIndex;
      option.votes += 1;
      option.voters.push(voterId);
      await pollDoc.save();
      const embed2 = buildLiveEmbed(pollDoc);
      await response.edit({ embeds: [embed2] });
      return btn.reply({ content: `✅ Changed vote to **${option.text}**`, ephemeral: true });
    }

    // First vote
    pollDoc.voters.push({ userId: voterId, optionIndex });
    option.votes += 1;
    option.voters.push(voterId);
    await pollDoc.save();
    const embed2 = buildLiveEmbed(pollDoc);
    await response.edit({ embeds: [embed2] });
    await btn.reply({ content: `✅ Voted **${option.text}**`, ephemeral: true });
  });

  collector.on('end', async () => {
    const pollDoc = await Poll.findById(poll._id);
    if (pollDoc && pollDoc.status === 'active') {
      pollDoc.status = 'closed';
      await pollDoc.save();
      try {
        const finalEmbed = buildResultsEmbed(pollDoc);
        await response.edit({ embeds: [finalEmbed], components: [] });
      } catch {}
    }
  });
}

// ─── END (no ID needed — finds latest in channel) ────────────────
async function handleEnd(interaction) {
  const poll = await Poll.findOne({
    channelId: interaction.channel.id,
    guildId: interaction.guild.id,
    status: 'active',
  }).sort({ createdAt: -1 });

  if (!poll) {
    return interaction.reply({ content: '❌ No active poll found in this channel.', ephemeral: true });
  }

  if (poll.authorId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ content: '❌ Only the poll creator or an admin can end this poll.', ephemeral: true });
  }

  poll.status = 'closed';
  await poll.save();

  // Edit original message
  try {
    const channel = await interaction.client.channels.fetch(poll.channelId);
    const message = await channel.messages.fetch(poll.messageId);
    const embed = buildResultsEmbed(poll);
    await message.edit({ embeds: [embed], components: [] });
  } catch {}

  await interaction.reply({ content: '✅ Poll ended and results are shown above!' });
}

// ─── RESULTS (no ID needed — finds latest in channel) ────────────
async function handleResults(interaction) {
  const poll = await Poll.findOne({
    channelId: interaction.channel.id,
    guildId: interaction.guild.id,
  }).sort({ createdAt: -1 });

  if (!poll) {
    return interaction.reply({ content: '❌ No poll found in this channel.', ephemeral: true });
  }

  const embed = poll.status === 'active' ? buildLiveEmbed(poll) : buildResultsEmbed(poll);
  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── BUILDERS ────────────────────────────────────────────────────
function buildVoteRows(options) {
  const rows = [];
  let currentRow = new ActionRowBuilder();
  options.forEach((opt, i) => {
    if (i > 0 && i % 5 === 0) {
      rows.push(currentRow);
      currentRow = new ActionRowBuilder();
    }
    currentRow.addComponents(
      new ButtonBuilder()
        .setCustomId(`poll_vote_${i}`)
        .setLabel(opt.length > 80 ? opt.substring(0, 77) + '...' : opt)
        .setEmoji(getNumberEmoji(i + 1))
        .setStyle(ButtonStyle.Secondary)
    );
  });
  rows.push(currentRow);
  return rows;
}

function buildLiveEmbed(pollDoc) {
  const totalVotes = pollDoc.voters.length;
  const optionLines = pollDoc.options.map((opt, i) => {
    const emoji = getNumberEmoji(i + 1);
    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
    return `${emoji} **${opt.text}** — **${opt.votes}** vote${opt.votes !== 1 ? 's' : ''} (${pct}%)`;
  }).join('\n');

  return new EmbedBuilder()
    .setTitle(`📊 ${pollDoc.question}`)
    .setDescription(optionLines)
    .setColor(0x5865f2)
    .setFooter({ text: `Live • ${totalVotes} total vote${totalVotes !== 1 ? 's' : ''}` })
    .setTimestamp();
}

function buildResultsEmbed(pollDoc) {
  const totalVotes = pollDoc.voters.length;
  const maxVotes = Math.max(...pollDoc.options.map(o => o.votes), 1);
  const barLen = 12;

  const lines = pollDoc.options.map((opt, i) => {
    const emoji = getNumberEmoji(i + 1);
    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
    const filled = totalVotes > 0 ? Math.round((opt.votes / maxVotes) * barLen) : 0;
    const bar = '█'.repeat(filled) + '░'.repeat(barLen - filled);
    const crown = totalVotes > 0 && opt.votes === maxVotes ? ' 👑' : '';
    return `${emoji} **${opt.text}**${crown}\n    \`${bar}\` **${opt.votes}** vote${opt.votes !== 1 ? 's' : ''} (${pct}%)`;
  }).join('\n\n');

  return new EmbedBuilder()
    .setTitle(`📊 ${pollDoc.question}`)
    .setDescription(`**Final Results**\n\n${lines}`)
    .setColor(0x57f287)
    .setFooter({ text: `${totalVotes} total vote${totalVotes !== 1 ? 's' : ''} • Poll ended` })
    .setTimestamp();
}

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

function getNumberEmoji(num) {
  return ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'][num - 1] || `#${num}`;
}
