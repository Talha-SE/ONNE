import { Poll } from '../models/Poll.js';

export const PollService = {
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

      // Find winner
      let winningOption = null;
      let maxVotes = -1;

      // Handle ties by picking the first one (or could be improved)
      for (const option of poll.options) {
        if (option.votes > maxVotes) {
            maxVotes = option.votes;
            winningOption = option;
        }
      }

      if (winningOption && maxVotes > 0) {
        const isDecision = poll.type === 'decision';
        
        const embed = {
            title: `🎉 ${isDecision ? 'Decision Made' : 'Poll Ended'}: ${poll.question}`,
            description: `The winner is **${winningOption.text}** with **${maxVotes}** votes!`,
            color: 0x22c55e, // Green
            timestamp: new Date()
        };

        await channel.send({ embeds: [embed] });
      }
    } catch (error) {
      console.error(`Error announcing winner for poll ${poll._id}:`, error);
    }
  }
};
