import { Events } from 'discord.js';
import { RoleRule } from '../../models/RoleRule.js';
import { Poll } from '../../models/Poll.js';
import { AnnouncementEngagementService } from '../../services/AnnouncementEngagementService.js';

export const name = Events.MessageReactionRemove;

const numberEmojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

export async function execute(reaction, user) {
  // Ignore bot reactions
  if (user.bot) return;

  // Handle partials
  if (reaction.partial) {
    try {
      await reaction.fetch();
    } catch (error) {
      console.error('Something went wrong when fetching the message:', error);
      return;
    }
  }

  const { message } = reaction;
  if (!message.guild) return;

  try {
    await AnnouncementEngagementService.syncReactionsForMessage(message);

    // ---------------------------------------------------------
    // 1. Handle Polls
    // ---------------------------------------------------------
    const poll = await Poll.findOne({ messageId: message.id });

    if (poll) {
      // If poll is closed, we usually don't change the results (they are final)
      if (poll.status === 'closed' || new Date() > new Date(poll.endsAt)) {
        return;
      }

      // Identify option index
      const emojiName = reaction.emoji.name;
      const optionIndex = numberEmojis.indexOf(emojiName);

      if (optionIndex !== -1) {
        // Find the vote to remove
        const voteIndex = poll.voters.findIndex(v => v.userId === user.id && v.optionIndex === optionIndex);

        if (voteIndex !== -1) {
          // Remove vote
          const weight = poll.voters[voteIndex].weight || 1; // Default to 1 if missing
          if (poll.options[optionIndex].votes > 0) {
            poll.options[optionIndex].votes -= weight;
            // Prevent negative votes (sanity check)
            if (poll.options[optionIndex].votes < 0) poll.options[optionIndex].votes = 0;
          }
          poll.voters.splice(voteIndex, 1);
          await poll.save();
        }
        return; // Done handling poll
      }
    }

    // ---------------------------------------------------------
    // 2. Handle Reaction Roles (RoleRule)
    // ---------------------------------------------------------
    // Find matching rule
    const rules = await RoleRule.find({
      guildId: message.guild.id,
      type: 'workflow',
      enabled: true,
      'requirements.workflowType': 'reaction',
      'requirements.messageId': message.id
    }).lean();

    if (!rules || rules.length === 0) return;

    // Find specific rule for this emoji
    const rule = rules.find(r => 
      r.requirements.emoji === reaction.emoji.name || 
      r.requirements.emoji === reaction.emoji.id ||
      r.requirements.emoji === reaction.emoji.toString()
    );

    if (!rule) return;

    // If role is temporary or permanent via other means, maybe we shouldn't remove it?
    // But for "Reaction Roles", the standard is remove on un-react.
    
    const member = await message.guild.members.fetch(user.id);
    const roleToRemove = message.guild.roles.cache.get(rule.roleId);

    if (roleToRemove && member.roles.cache.has(roleToRemove.id)) {
      await member.roles.remove(roleToRemove);
    }

  } catch (error) {
    console.error('❌ Error in messageReactionRemove event:', error);
  }
}
