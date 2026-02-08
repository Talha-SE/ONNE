import { Events } from 'discord.js';
import { Poll } from '../../models/Poll.js';

export const name = Events.MessagePollVoteRemove;

export async function execute(pollAnswer, userId) {
  try {
    const { poll, id } = pollAnswer;
    const messageId = poll.message.id;

    const dbPoll = await Poll.findOne({ messageId });
    if (!dbPoll) return;

    const optionIndex = dbPoll.options.findIndex(opt => opt.answerId == id);
    if (optionIndex === -1) return;

    // Remove vote
    const voteIndex = dbPoll.voters.findIndex(v => v.userId === userId && v.optionIndex === optionIndex);
    if (voteIndex !== -1) {
      dbPoll.voters.splice(voteIndex, 1);
      if (dbPoll.options[optionIndex].votes > 0) {
        dbPoll.options[optionIndex].votes -= 1;
      }
      await dbPoll.save();
    }

  } catch (error) {
    console.error('Error in messagePollVoteRemove:', error);
  }
}
