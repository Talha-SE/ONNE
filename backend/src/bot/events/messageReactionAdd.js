import { Events } from 'discord.js';
import { RoleRule } from '../../models/RoleRule.js';

export const name = Events.MessageReactionAdd;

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
    // ---------------------------------------------------------
    // Handle Reaction Roles (RoleRule)
    // ---------------------------------------------------------
    // Find matching rule
    const rules = await RoleRule.find({
      guildId: message.guild.id,
      type: 'workflow',
      enabled: true,
      'requirements.workflowType': 'reaction',
      'requirements.messageId': message.id
    });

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

      // Remove roles associated with those rules
      for (const otherRule of otherExclusiveRules) {
        const otherRole = message.guild.roles.cache.get(otherRule.roleId);
        if (otherRole && member.roles.cache.has(otherRole.id)) {
          await member.roles.remove(otherRole);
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
