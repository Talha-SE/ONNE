import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { Poll } from '../models/Poll.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { LocalizationService } from './LocalizationService.js';
import { getPlanMeta } from './planService.js';

const FREE_ACTIVE_POLL_LIMIT = 1;
const PAID_ACTIVE_POLL_LIMIT = 5;

function renderProgressBar(votes, totalVotes, length = 10) {
  if (!totalVotes) return '░'.repeat(length);
  const filled = Math.round((votes / totalVotes) * length);
  return '█'.repeat(filled) + '░'.repeat(Math.max(0, length - filled));
}

export const PollService = {
  async getServerPollLimits(guildId) {
    const now = new Date();
    const [guildSettings, activeCount] = await Promise.all([
      GuildSettings.findOne({ guildId }).lean(),
      Poll.countDocuments({ guildId, status: 'active', endsAt: { $gt: now } }),
    ]);
    const planMeta = getPlanMeta(guildSettings);
    const isPaid = planMeta.plan && planMeta.plan !== 'free';
    const maxActive = isPaid ? PAID_ACTIVE_POLL_LIMIT : FREE_ACTIVE_POLL_LIMIT;
    return {
      activeCount,
      maxActive,
      plan: planMeta.plan || 'free',
    };
  },

  buildPollPayload(poll, lang = 'en', closed = false) {
    const localeString = lang === 'ja' ? 'ja-JP' : lang === 'ko' ? 'ko-KR' : 'en-US';
    const isDecision = poll.type === 'decision';
    const totalVotes = (poll.options || []).reduce((sum, o) => sum + (o.votes || 0), 0);
    const title = LocalizationService.get(isDecision ? 'decision_title' : 'poll_title', lang, {
      question: poll.question,
    });

    const optionLines = (poll.options || []).map((opt, i) => {
      const votes = opt.votes || 0;
      const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
      const bar = renderProgressBar(votes, totalVotes);
      return `**${i + 1}. ${opt.text}**\n\`${bar}\` **${votes}** (${pct}%)`;
    });

    const descriptionParts = [];
    if (poll.description) {
      descriptionParts.push(`${LocalizationService.get('context_label', lang)}\n${poll.description}\n`);
    }
    descriptionParts.push(optionLines.join('\n\n'));

    const metaTags = [];
    if (poll.settings?.allowMultiple) metaTags.push('Multi-select');
    if (poll.settings?.weighted) metaTags.push('Weighted');
    if (poll.settings?.anonymous) metaTags.push('Anonymous');
    if (poll.settings?.verifiedOnly) metaTags.push('Verified Only');
    if (poll.settings?.recurrence?.enabled) metaTags.push(`Recurring (${poll.settings.recurrence.frequency})`);

    if (metaTags.length > 0) {
      descriptionParts.push(`\n*${metaTags.join(' • ')}*`);
    }

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(descriptionParts.join('\n'))
      .setColor(closed ? 0x64748b : isDecision ? 0xf59e0b : 0x3b82f6)
      .setFooter({
        text: closed
          ? `Poll Closed • ${totalVotes} total vote${totalVotes === 1 ? '' : 's'}`
          : `${LocalizationService.get('ends_at', lang, { time: new Date(poll.endsAt).toLocaleString(localeString) })} • ${totalVotes} vote${totalVotes === 1 ? '' : 's'}`,
      })
      .setTimestamp(new Date());

    // Build interactive Discord buttons (max 5 per row, max 10 options)
    const rows = [];
    const options = (poll.options || []).slice(0, 10);
    for (let i = 0; i < options.length; i += 5) {
      const slice = options.slice(i, i + 5);
      const row = new ActionRowBuilder().addComponents(
        slice.map((opt, idx) => {
          const optionIndex = i + idx;
          const label = `${optionIndex + 1}. ${opt.text}`.slice(0, 80);
          return new ButtonBuilder()
            .setCustomId(`poll_vote_${poll._id}_${optionIndex}`)
            .setLabel(label)
            .setStyle(isDecision ? ButtonStyle.Secondary : ButtonStyle.Primary)
            .setDisabled(closed);
        })
      );
      rows.push(row);
    }

    return { embeds: [embed], components: rows };
  },

  async createPoll(client, guildId, data) {
    const {
      question,
      options,
      channelId,
      duration,
      type,
      description,
      settings,
    } = data;

    // Enforce active poll limits per server (1 for free, 5 for paid)
    const { activeCount, maxActive, plan } = await this.getServerPollLimits(guildId);
    if (activeCount >= maxActive) {
      const err = new Error(
        plan === 'free'
          ? `Free servers can run ${FREE_ACTIVE_POLL_LIMIT} active poll at a time. Wait for it to expire or delete it before creating a new one.`
          : `You have reached the maximum of ${PAID_ACTIVE_POLL_LIMIT} active polls for this server.`
      );
      err.code = 'POLL_LIMIT_REACHED';
      err.status = 403;
      err.details = { activeCount, maxActive, plan };
      throw err;
    }

    // Calculate end date
    let durationMs = 86400000; // Default 24h
    if (duration === '1h') durationMs = 3600000;
    else if (duration === '6h') durationMs = 21600000;
    else if (duration === '12h') durationMs = 43200000;
    else if (duration === '3d') durationMs = 259200000;
    else if (duration === '7d') durationMs = 604800000;
    else if (typeof duration === 'number' && duration > 0) durationMs = duration;

    // Calculate next run if recurring (always strictly in the future)
    let recurrence = settings?.recurrence;
    if (recurrence?.enabled) {
      const freq = ['daily', 'weekly', 'monthly'].includes(recurrence.frequency)
        ? recurrence.frequency
        : 'daily';
      const now = new Date();
      let nextRun = recurrence.nextRun ? new Date(recurrence.nextRun) : null;
      if (!nextRun || Number.isNaN(nextRun.getTime()) || nextRun <= now) {
        nextRun = new Date(now);
        if (freq === 'daily') nextRun.setDate(now.getDate() + 1);
        else if (freq === 'weekly') nextRun.setDate(now.getDate() + 7);
        else if (freq === 'monthly') nextRun.setMonth(now.getMonth() + 1);
      }
      recurrence = { ...recurrence, frequency: freq, nextRun };
    }

    const poll = new Poll({
      guildId,
      channelId,
      question,
      description,
      type: type || 'poll',
      options: options.map((opt) => ({ text: opt, votes: 0, voters: [] })),
      settings: { ...settings, recurrence },
      endsAt: new Date(Date.now() + durationMs),
      status: 'active',
    });

    // Fetch language
    const guildSettings = await GuildSettings.findOne({ guildId }).lean();
    const lang = guildSettings?.language || 'en';

    // Send modern interactive button poll to Discord
    const guild = client?.guilds?.cache?.get(guildId);
    if (guild) {
      const channel = guild.channels.cache.get(channelId);
      if (channel && channel.isTextBased()) {
        const payload = this.buildPollPayload(poll, lang, false);
        const message = await channel.send(payload);
        poll.messageId = message.id;
      }
    }

    await poll.save();
    return poll;
  },

  async checkEndedPolls(client) {
    try {
      const now = new Date();
      const endedPolls = await Poll.find({
        status: 'active',
        endsAt: { $lte: now },
      });

      for (const poll of endedPolls) {
        await this.endPoll(client, poll);
      }
    } catch (error) {
      console.error('Error checking ended polls:', error);
    }
  },

  async endPoll(client, poll) {
    try {
      poll.status = 'closed';
      await poll.save();

      // Update Discord message to closed state (disable buttons)
      if (client && poll.messageId) {
        const guild = client.guilds.cache.get(poll.guildId);
        const channel = guild?.channels?.cache?.get(poll.channelId);
        if (channel && channel.isTextBased()) {
          const msg = await channel.messages.fetch(poll.messageId).catch(() => null);
          if (msg) {
            const guildSettings = await GuildSettings.findOne({ guildId: poll.guildId }).lean();
            const lang = guildSettings?.language || 'en';
            await msg.edit(this.buildPollPayload(poll, lang, true)).catch(() => {});
          }
        }
      }

      // Automation: Announce Winner
      if (poll.settings?.automation?.enabled && poll.settings.automation.action === 'announcement') {
        await this.announceWinner(client, poll);
      }
    } catch (error) {
      console.error(`Error ending poll ${poll._id}:`, error);
    }
  },

  async announceWinner(client, poll) {
    try {
      const guild = client.guilds.cache.get(poll.guildId);
      if (!guild) return;

      const channel = guild.channels.cache.get(poll.channelId);
      if (!channel || !channel.isTextBased()) return;

      // Fetch language
      const guildSettings = await GuildSettings.findOne({ guildId: poll.guildId });
      const lang = guildSettings?.language || 'en';

      // Find winner
      let winners = [];
      let maxVotes = 0;

      for (const option of poll.options) {
        if (option.votes > maxVotes) {
            maxVotes = option.votes;
            winners = [option];
        } else if (option.votes === maxVotes && maxVotes > 0) {
            winners.push(option);
        }
      }

      if (winners.length > 0) {
        const isDecision = poll.type === 'decision';
        const isTie = winners.length > 1;
        
        const embed = {
            title: isDecision ? LocalizationService.get('decision_title', lang, { question: poll.question }) : LocalizationService.get('poll_ended', lang),
            description: isTie 
                ? LocalizationService.get('tie_announcement', lang, { winners: winners.map(w => w.text).join(', ') })
                : LocalizationService.get('winner_announcement', lang, { winner: winners[0].text, votes: maxVotes }),
            color: 0x22c55e, // Green
            timestamp: new Date()
        };

        await channel.send({ embeds: [embed] });
      } else if (maxVotes === 0) {
         const embed = {
            title: LocalizationService.get('poll_ended', lang),
            description: LocalizationService.get('no_votes', lang),
            color: 0x99aab5, // Grey
            timestamp: new Date()
         };
         await channel.send({ embeds: [embed] });
      }
    } catch (error) {
      console.error(`Error announcing winner for poll ${poll._id}:`, error);
    }
  },

  async checkRecurringPolls(client) {
    try {
      const now = new Date();
      const duePolls = await Poll.find({
        'settings.recurrence.enabled': true,
        'settings.recurrence.nextRun': { $lte: now },
      })
        .select('_id')
        .lean();

      if (duePolls.length === 0) return;

      let spawned = 0;
      let failed = 0;

      for (const item of duePolls) {
        try {
          // Atomically claim and disable recurrence BEFORE spawning so overlapping ticks can never duplicate
          const poll = await Poll.findOneAndUpdate(
            { _id: item._id, 'settings.recurrence.enabled': true },
            { $set: { 'settings.recurrence.enabled': false } },
            { new: false }
          ).lean();

          if (!poll) continue;

          const durationMs = Math.max(
            3600000,
            new Date(poll.endsAt).getTime() - new Date(poll.createdAt).getTime()
          );

          const nextSettings = {
            ...poll.settings,
            recurrence: {
              ...poll.settings.recurrence,
              nextRun: undefined,
            },
          };

          await this.createPoll(client, poll.guildId, {
            question: poll.question,
            description: poll.description,
            options: poll.options.map((o) => o.text),
            channelId: poll.channelId,
            type: poll.type,
            duration: durationMs,
            settings: nextSettings,
          });

          spawned++;
        } catch (err) {
          if (err.code === 'POLL_LIMIT_REACHED') {
            console.log(`Skipped recurring poll ${item._id}: server reached active poll limit`);
          } else {
            console.error(`Failed to spawn recurring poll ${item._id}:`, err);
            failed++;
          }
        }
      }

      if (spawned > 0) {
        console.log(`Recurring poll check complete: ${spawned} spawned, ${failed} failed`);
      }
    } catch (error) {
      console.error('Error checking recurring polls:', error);
    }
  },
};
