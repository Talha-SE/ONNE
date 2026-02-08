import { Events } from 'discord.js';
import { Poll } from '../../models/Poll.js';

export const name = Events.MessagePollVoteAdd;

export async function execute(pollAnswer, userId) {
  try {
    const { poll, id } = pollAnswer; // id is the answerId
    const messageId = poll.message.id;

    // Find the poll in DB
    const dbPoll = await Poll.findOne({ messageId });
    if (!dbPoll) return;

    // Find the option index
    // answerId might be number or string in DB/Discord, handle loose comparison
    const optionIndex = dbPoll.options.findIndex(opt => opt.answerId == id);
    if (optionIndex === -1) return;

    // Check if user already voted (mirroring Discord state)
    const existingVote = dbPoll.voters.find(v => v.userId === userId && v.optionIndex === optionIndex);
    if (existingVote) return;

    // Update DB
    dbPoll.options[optionIndex].votes += 1;
    dbPoll.voters.push({ userId, optionIndex });
    await dbPoll.save();

  } catch (error) {
    console.error('Error in messagePollVoteAdd:', error);
  }
}
