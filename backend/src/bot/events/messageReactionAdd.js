import { Events } from 'discord.js';
import { RoleRule } from '../../models/RoleRule.js';
import { Poll } from '../../models/Poll.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { AnnouncementEngagementService } from '../../services/AnnouncementEngagementService.js';

export const name = Events.MessageReactionAdd;

const numberEmojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

export async function execute(reaction, user) {
  // Ignore bot reactions
  if (user.bot) return;

  // Handle partials (messages not in cache)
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
      // Check if poll is active
      if (poll.status === 'closed' || new Date() > new Date(poll.endsAt)) {
        // Remove reaction if poll is closed
        await reaction.users.remove(user.id);
        
        // If status wasn't updated yet, update it
        if (poll.status !== 'closed') {
          poll.status = 'closed';
          await poll.save();
        }
        return;
      }

      // Identify option index
      const emojiName = reaction.emoji.name;
      const optionIndex = numberEmojis.indexOf(emojiName);

      if (optionIndex !== -1 && optionIndex < poll.options.length) {
        // Check if user already voted
        const existingVoteIndex = poll.voters.findIndex(v => v.userId === user.id);

        if (existingVoteIndex !== -1) {
          // User already voted
          if (!poll.allowMultiple) {
            // Multiple votes not allowed: remove this new reaction
            await reaction.users.remove(user.id);
            return; 
          } else {
             // Check if they already voted for THIS option (prevent double counting if Discord glitches)
             const hasVotedForThis = poll.voters.some(v => v.userId === user.id && v.optionIndex === optionIndex);
             if (hasVotedForThis) return;
          }
        }

        // Fetch member if needed for checks (Verified or Weighted)
        let member;
        if (poll.settings?.verifiedOnly || poll.settings?.weighted) {
             try {
                member = await message.guild.members.fetch(user.id);
             } catch (e) {
                console.error('Error fetching member for poll checks:', e);
             }
        }

        // Verified Only Check
        if (poll.settings?.verifiedOnly) {
           // If we couldn't fetch member, we can't verify, so deny? or allow? Deny is safer.
           if (!member) {
               await reaction.users.remove(user.id);
               return;
           }

           const settings = await GuildSettings.findOne({ guildId: message.guild.id }).lean();
           if (settings?.captchaVerifiedRoleId) {
              if (!member.roles.cache.has(settings.captchaVerifiedRoleId)) {
                 await reaction.users.remove(user.id);
                 return; // Not verified
              }
           }
        }

        // Calculate Weight
        let weight = 1;
        if (poll.settings?.weighted && member) {
             if (poll.settings.roleWeights && poll.settings.roleWeights.length > 0) {
                 for (const rw of poll.settings.roleWeights) {
                     if (member.roles.cache.has(rw.roleId)) {
                         if (rw.weight > weight) {
                             weight = rw.weight;
                         }
                     }
                 }
             }
        }

        // Record vote
        poll.options[optionIndex].votes += weight;
        poll.voters.push({ userId: user.id, optionIndex, weight });
        await poll.save();

        // Anonymous Voting: Remove reaction to hide identity
        if (poll.settings?.anonymous) {
            await reaction.users.remove(user.id).catch(err => console.error('Failed to remove anonymous reaction:', err));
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

    const member = await message.guild.members.fetch(user.id);
    const roleToAssign = message.guild.roles.cache.get(rule.roleId);

    if (!roleToAssign) return;

    // Handle Exclusive Logic
    if (rule.requirements.exclusive) {
      // Find other rules for this message that are also exclusive
      const otherExclusiveRules = rules.filter(r => 
        r._id.toString() !== rule._id.toString() && 
        r.requirements.exclusive
      );

      // Remove roles associated with those rules AND remove the user's reaction
      for (const otherRule of otherExclusiveRules) {
        // 1. Remove Role
        const otherRole = message.guild.roles.cache.get(otherRule.roleId);
        if (otherRole && member.roles.cache.has(otherRole.id)) {
          await member.roles.remove(otherRole);
        }

        // 2. Remove Reaction (UX)
        // Find the reaction object on the message that corresponds to this rule's emoji
        const reactionToRemove = message.reactions.cache.find(r => 
          r.emoji.name === otherRule.requirements.emoji || 
          r.emoji.id === otherRule.requirements.emoji ||
          r.emoji.toString() === otherRule.requirements.emoji
        );

        if (reactionToRemove) {
          await reactionToRemove.users.remove(user.id).catch(() => {});
        }
      }
    }

    // Assign the new role
    if (!member.roles.cache.has(roleToAssign.id)) {
      await member.roles.add(roleToAssign);
      // Optional: Send DM?
    }

  } catch (error) {
    console.error('❌ Error in messageReactionAdd event:', error);
  }
}
