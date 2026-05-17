import { Poll } from '../models/Poll.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { LocalizationService } from './LocalizationService.js';

export const PollService = {
  async createPoll(client, guildId, data) {
    const { 
      question, 
      options, 
      channelId, 
      duration, 
      type, 
      description,
      settings 
    } = data;

    // Calculate end date
    let durationMs = 86400000; // Default 24h
    if (duration === '1h') durationMs = 3600000;
    else if (duration === '6h') durationMs = 21600000;
    else if (duration === '12h') durationMs = 43200000;
    else if (duration === '3d') durationMs = 259200000;
    else if (duration === '7d') durationMs = 604800000;
    else if (typeof duration === 'number') durationMs = duration;

    // Calculate next run if recurring
    let recurrence = settings?.recurrence;
    const needsNextRun = recurrence?.enabled && (!recurrence.nextRun || new Date(recurrence.nextRun) <= new Date());
    if (needsNextRun) {
        const now = new Date();
        let nextRun = new Date(now);
        if (recurrence.frequency === 'daily') nextRun.setDate(now.getDate() + 1);
        if (recurrence.frequency === 'weekly') nextRun.setDate(now.getDate() + 7);
        if (recurrence.frequency === 'monthly') nextRun.setMonth(now.getMonth() + 1);
        recurrence = { ...recurrence, nextRun };
    }

    const poll = new Poll({
      guildId,
      channelId,
      question,
      description,
      type: type || 'poll',
      options: options.map(opt => ({ text: opt, votes: 0, voters: [] })),
      settings: { ...settings, recurrence },
      endsAt: new Date(Date.now() + durationMs),
      status: 'active'
    });

    // Fetch language
    const guildSettings = await GuildSettings.findOne({ guildId });
    const lang = guildSettings?.language || 'en';
    const localeString = lang === 'ja' ? 'ja-JP' : lang === 'ko' ? 'ko-KR' : 'en-US';

    // Send to Discord
    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      const channel = guild.channels.cache.get(channelId);
      if (channel && channel.isTextBased()) {
        const isDecision = type === 'decision';
        const title = LocalizationService.get(isDecision ? 'decision_title' : 'poll_title', lang, { question });

        const descriptionParts = [
            description ? `${LocalizationService.get('context_label', lang)}\n${description}\n` : '',
            options.map((opt, i) => `${i + 1}️⃣ ${opt}`).join('\n\n')
        ];

        if (recurrence?.enabled && recurrence.nextRun) {
             const nextRunStr = recurrence.nextRun.toLocaleString(localeString);
             descriptionParts.push(`\n${LocalizationService.get('recurrence_next', lang, { date: nextRunStr })}`);
        }

        if (settings?.weighted) descriptionParts.push(`\n${LocalizationService.get('weighted_active', lang)}`);
        if (settings?.anonymous) descriptionParts.push(`\n${LocalizationService.get('anonymous_active', lang)}`);

        const embed = {
          title: title,
          description: descriptionParts.join('\n'),
          color: isDecision ? 0xf59e0b : 0x3b82f6,
          footer: { text: LocalizationService.get('ends_at', lang, { time: poll.endsAt.toLocaleString(localeString) }) },
          timestamp: new Date(),
        };
        
        const message = await channel.send({ embeds: [embed] });
        poll.messageId = message.id;

        // Add reactions
        for (let i = 0; i < options.length; i++) {
          await message.react(`${i + 1}️⃣`);
        }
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
        endsAt: { $lte: now }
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
        const recurringPolls = await Poll.find({
            'settings.recurrence.enabled': true,
            'settings.recurrence.nextRun': { $lte: now }
        }).lean();

        if (recurringPolls.length === 0) return;

        let spawned = 0;
        let failed = 0;

        for (const poll of recurringPolls) {
            try {
                const durationMs = new Date(poll.endsAt).getTime() - new Date(poll.createdAt).getTime();

                // Strip nextRun so createPoll recalculates it from now + frequency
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
                    options: poll.options.map(o => o.text),
                    channelId: poll.channelId,
                    type: poll.type,
                    duration: durationMs,
                    settings: nextSettings,
                });

                // Disable recurrence on the original poll so it doesn't re-trigger
                await Poll.updateOne(
                    { _id: poll._id },
                    { $set: { 'settings.recurrence.enabled': false } }
                );

                spawned++;
            } catch (err) {
                console.error(`Failed to spawn recurring poll ${poll._id}:`, err);
                failed++;
            }
        }

        if (spawned > 0) {
            console.log(`Recurring poll check complete: ${spawned} spawned, ${failed} failed`);
        }
    } catch (error) {
        console.error('Error checking recurring polls:', error);
    }
  }
};
