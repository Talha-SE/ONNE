import { Events } from 'discord.js';
import { RoleRule } from '../../models/RoleRule.js';

export const name = Events.MessageReactionRemove;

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