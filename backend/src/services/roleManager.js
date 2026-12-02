import { RoleRule } from '../models/RoleRule.js';
import { UserRoleAssignment } from '../models/UserRoleAssignment.js';
import { GuildSettings } from '../models/GuildSettings.js';

export const RoleManager = {
  async evaluateMessageCountRules(guild, member, messageCount) {
    try {
      const rules = await RoleRule.find({
        guildId: guild.id,
        type: 'message_count',
        enabled: true,
        'requirements.messagesCount': { $lte: messageCount }
      }).lean();

      for (const rule of rules) {
        await this.assignRole(guild, member, rule);
      }
    } catch (error) {
      console.error('Error evaluating message count rules:', error);
    }
  },

  async evaluateLevelRules(guild, member, level) {
    try {
      const rules = await RoleRule.find({
        guildId: guild.id,
        type: 'activity_level',
        enabled: true,
        'requirements.minLevel': { $lte: level }
      }).lean();

      for (const rule of rules) {
        await this.assignRole(guild, member, rule);
      }
    } catch (error) {
      console.error('Error evaluating level rules:', error);
    }
  },

  async evaluateTimeInServerRules(guild, member) {
    try {
      if (!member.joinedAt) return;
      const daysInServer = Math.floor((Date.now() - member.joinedAt.getTime()) / (1000 * 60 * 60 * 24));

      const rules = await RoleRule.find({
        guildId: guild.id,
        type: 'time_in_server',
        enabled: true,
        'requirements.daysInServer': { $lte: daysInServer }
      }).lean();

      for (const rule of rules) {
        await this.assignRole(guild, member, rule);
      }
    } catch (error) {
      console.error('Error evaluating time in server rules:', error);
    }
  },

  async assignRole(guild, member, rule) {
    try {
      if (member.roles.cache.has(rule.roleId)) return; // Already has role

      const role = guild.roles.cache.get(rule.roleId);
      if (!role) return;

      await member.roles.add(role);
      console.log(`Assigned role ${role.name} to ${member.user.tag} (Rule: ${rule.name})`);

      // Handle Temporary Roles
      if (rule.temporary && rule.durationDays) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + rule.durationDays);

        await UserRoleAssignment.create({
          guildId: guild.id,
          userId: member.id,
          roleId: role.id,
          ruleId: rule._id,
          expiresAt
        });

        // Notify user
        try {
          await member.send(`🎉 You've earned the **${role.name}** role in **${guild.name}** for ${rule.durationDays} days!`);
        } catch (err) {
          // Ignore DM errors
        }
      } else {
        // Permanent Role Notification
        try {
          await member.send(`🎉 You've earned the **${role.name}** role in **${guild.name}**!`);
        } catch (err) {
          // Ignore DM errors
        }
      }
    } catch (error) {
      console.error(`Failed to assign role to ${member.user.tag}:`, error);
    }
  },

  async checkExpiredRoles(client) {
    try {
      const expired = await UserRoleAssignment.find({ expiresAt: { $lte: new Date() } });

      for (const assignment of expired) {
        try {
          const guild = client.guilds.cache.get(assignment.guildId);
          if (!guild) continue;

          const member = await guild.members.fetch(assignment.userId).catch(() => null);
          if (member) {
            const role = guild.roles.cache.get(assignment.roleId);
            if (role) {
              await member.roles.remove(role);
              console.log(`Removed expired role ${role.name} from ${member.user.tag}`);
              
              try {
                await member.send(`Your temporary role **${role.name}** in **${guild.name}** has expired.`);
              } catch (err) {}
            }
          }
        } catch (err) {
          console.error(`Error processing expired role for assignment ${assignment._id}:`, err);
        } finally {
          // Always delete the assignment log to prevent loops
          await UserRoleAssignment.deleteOne({ _id: assignment._id });
        }
      }
    } catch (error) {
      console.error('Error checking expired roles:', error);
    }
  },

  async checkTimeBasedRoles(client) {
    try {
      // Find all guilds that have active time-based rules
      const distinctGuildIds = await RoleRule.distinct('guildId', {
        type: 'time_in_server',
        enabled: true
      });

      for (const guildId of distinctGuildIds) {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;

        try {
           const members = await guild.members.fetch();
           const rules = await RoleRule.find({
             guildId,
             type: 'time_in_server',
             enabled: true
           });

           for (const member of members.values()) {
             if (member.user.bot) continue;
             if (!member.joinedAt) continue;

             const daysInServer = Math.floor((Date.now() - member.joinedAt.getTime()) / (1000 * 60 * 60 * 24));
             
             for (const rule of rules) {
               if (daysInServer >= rule.requirements.daysInServer) {
                  await this.assignRole(guild, member, rule);
               }
             }
           }
        } catch (err) {
           console.error(`Error processing time-based roles for guild ${guildId}:`, err);
        }
      }
    } catch (error) {
      console.error('Error checking time-based roles:', error);
    }
  }
};
