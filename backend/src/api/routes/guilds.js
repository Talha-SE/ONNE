import { Router } from 'express';
import { getClient } from '../../bot/index.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { MessageLog } from '../../models/MessageLog.js';
import { ModerationAppeal } from '../../models/ModerationAppeal.js';
import { ChannelType, PermissionFlagsBits, AuditLogEvent } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import GrowthEngineService from '../../services/GrowthEngineService.js';
import { getGuildSettings, getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';

const router = Router();

// Middleware to check if user has permission to manage the guild
const checkGuildPermission = async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const client = getClient();
    const guild = await resolveGuild(client, guildId);

    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    // User ID comes from the authenticated token
    const userId = req.user.id;
    const member = await guild.members.fetch(userId);

    if (!member || (!member.permissions.has(PermissionFlagsBits.ManageGuild) && !member.permissions.has(PermissionFlagsBits.Administrator))) {
      return res.status(403).json({ error: 'Missing permissions' });
    }

    req.guild = guild;
    next();
  } catch (error) {
    console.error('Permission check error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
const gate = [authenticateToken, checkGuildPermission];

async function resolveGuild(client, guildId) {
  const cachedGuild = client.guilds.cache.get(guildId);
  if (cachedGuild) {
    return cachedGuild;
  }

  try {
    return await client.guilds.fetch(guildId);
  } catch {
    return null;
  }
}

// Get guild information
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const guild = req.guild; // Set by middleware

    res.json({
      id: guild.id,
      name: guild.name,
      icon: guild.iconURL(),
      memberCount: guild.memberCount,
      channels: guild.channels.cache.filter(c => c.isTextBased()).size,
      roles: guild.roles.cache.size,
    });
  } catch (error) {
    console.error('Error fetching guild:', error);
    res.status(500).json({ error: 'Failed to fetch guild' });
  }
});

// Get guild settings
router.get('/:guildId/settings', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await getGuildSettings(guildId);
    
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      invalidateGuildSettings(guildId);
    }

    res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Update guild settings
router.post('/:guildId/settings', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = req.body;

    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    // Update allowed fields
    const allowedFields = [
      'language',
      'welcomeEnabled',
      'aiWelcomeEnabled',
      'welcomeChannelId',
      'welcomeMessage',
      'welcomeVariants',
      'dmWelcomeEnabled',
      'dmWelcomeMessage',
      'captchaEnabled',
      'captchaVerifiedRoleId',
      'autoRoles',
      'roleWorkflowsEnabled',
      'roleWorkflows',
      'moderation',
      'modLogChannelId',
      'onboardingChecklist',
      'goodbyeEnabled',
      'goodbyeChannelId',
      'goodbyeMessage',
      'goodbyeDmEnabled',
      'goodbyeDmMessage'
    ];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        settings[field] = updates[field];
      }
    });

    await settings.save();
    invalidateGuildSettings(guildId);
    res.json(settings);
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Get guild stats
router.get('/:guildId/stats', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { days = 7 } = req.query;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // 1. Total Messages (All time)
    const totalMessages = await MessageLog.countDocuments({ guildId });

    // 2. Messages Per Day (Last N days)
    const messagesPerDay = await MessageLog.aggregate([
      { 
        $match: { 
          guildId, 
          timestamp: { $gte: startDate } 
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill in missing days with 0
    const filledMessagesPerDay = [];
    for (let i = 0; i < parseInt(days); i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const found = messagesPerDay.find(m => m._id === dateStr);
      filledMessagesPerDay.unshift({
        date: dateStr,
        count: found ? found.count : 0
      });
    }

    // 3. Channel Activity (Last N days)
    const channelStats = await MessageLog.aggregate([
      { 
        $match: { 
          guildId, 
          timestamp: { $gte: startDate } 
        } 
      },
      {
        $group: {
          _id: "$channelId",
          messageCount: { $sum: 1 }
        }
      },
      { $sort: { messageCount: -1 } },
      { $limit: 10 }
    ]);

    const channelActivity = channelStats.map(stat => {
      const channel = guild.channels.cache.get(stat._id);
      return {
        id: stat._id,
        name: channel ? channel.name : 'Unknown Channel',
        messageCount: stat.messageCount
      };
    });

    // 4. Active Users (Last N days)
    const userStats = await MessageLog.aggregate([
      { 
        $match: { 
          guildId, 
          timestamp: { $gte: startDate } 
        } 
      },
      {
        $group: {
          _id: "$userId",
          messageCount: { $sum: 1 }
        }
      },
      { $sort: { messageCount: -1 } },
      { $limit: 10 }
    ]);

    const activeUsers = await Promise.all(userStats.map(async (stat) => {
      let user = guild.members.cache.get(stat._id);
      if (!user) {
        try {
          user = await guild.members.fetch(stat._id).catch(() => null);
        } catch (e) {}
      }
      return {
        _id: stat._id,
        username: user ? user.user.username : 'Unknown User',
        avatar: user ? user.user.displayAvatarURL() : null,
        messageCount: stat.messageCount
      };
    }));

    // 5. Peak Hours (All time or period?) - Let's use period
    const peakHoursStats = await MessageLog.aggregate([
      { 
        $match: { 
          guildId, 
          timestamp: { $gte: startDate } 
        } 
      },
      {
        $project: {
          hour: { $hour: "$timestamp" }
        }
      },
      {
        $group: {
          _id: "$hour",
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const peakHours = [];
    for (let i = 0; i < 24; i++) {
      const found = peakHoursStats.find(h => h._id === i);
      peakHours.push({
        hour: i,
        count: found ? found.count : 0
      });
    }

    // 6. Active Count & Lurkers
    const uniqueActiveUsers = await MessageLog.distinct('userId', {
      guildId,
      timestamp: { $gte: startDate }
    });
    const activeCount = uniqueActiveUsers.length;
    const totalMembers = guild.memberCount;
    const lurkers = Math.max(0, totalMembers - activeCount);

    // 7. Retention (Placeholder/Simple Metric)
    // Real retention requires tracking join dates vs activity. 
    // For now, we'll return a basic "Stickiness" metric: Active Users / Total Members
    const retentionRate = totalMembers > 0 ? (activeCount / totalMembers) * 100 : 0;
    const retention = {
      day1: retentionRate, // Placeholder
      day7: retentionRate, // Placeholder
      day30: retentionRate // Placeholder
    };

    // 8. Appeal Stats
    const pendingAppeals = await ModerationAppeal.countDocuments({
      guildId,
      status: 'pending'
    });

    res.json({
      totalMessages,
      messagesPerDay: filledMessagesPerDay,
      channelActivity,
      activeUsers,
      peakHours,
      activeCount,
      totalMembers,
      lurkers,
      retention,
      appealStats: {
        pending: pendingAppeals
      }
    });

  } catch (error) {
    console.error('Error fetching guild stats:', error);
    res.status(500).json({ error: 'Failed to fetch guild stats' });
  }
});

// Get weekly retention + growth health report
router.get('/:guildId/health-report', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const days = Number(req.query?.days) || 7;
    const report = await GrowthEngineService.generateGuildHealthReport(req.guild, { days });
    const { growth } = await GrowthEngineService.getSettingsForGuild(guildId);

    res.json({
      guildId,
      report,
      settings: {
        weeklyHealthReportEnabled: growth.weeklyHealthReportEnabled,
        weeklyReportDmUserId: growth.weeklyReportDmUserId,
        weeklyReportDayOfWeek: growth.weeklyReportDayOfWeek,
        weeklyReportHourUtc: growth.weeklyReportHourUtc,
        lastWeeklyReportSentAt: growth.lastWeeklyReportSentAt,
      },
    });
  } catch (error) {
    console.error('Error fetching health report:', error);
    res.status(500).json({ error: 'Failed to fetch health report' });
  }
});

// Update health report automation settings
router.post('/:guildId/health-report/settings', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = req.body || {};
    const nextSettings = await GrowthEngineService.updateHealthReportSettings(guildId, updates);
    res.json(nextSettings);
  } catch (error) {
    console.error('Error updating health report settings:', error);
    res.status(400).json({ error: error?.message || 'Failed to update health report settings' });
  }
});

// Send report DM immediately
router.post('/:guildId/health-report/send', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const client = getClient();
    const result = await GrowthEngineService.sendHealthReportDM(client, guildId, {
      requestedByUserId: req.user.id,
      days: Number(req.body?.days) || 7,
      force: true,
    });

    res.json({
      success: true,
      deliveredUserId: result.deliveredUserId,
      settings: result.settings,
      report: result.report,
    });
  } catch (error) {
    console.error('Error sending health report:', error);
    res.status(500).json({ error: error?.message || 'Failed to send health report' });
  }
});

// Get guild channels
router.get('/:guildId/channels', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const client = getClient();
    const guild = await resolveGuild(client, guildId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const channels = await guild.channels.fetch().catch(() => guild.channels.cache);

    const textChannels = channels
      .filter(c => c.isTextBased() && c.type !== ChannelType.GuildCategory)
      .map(c => ({
        id: c.id,
        name: c.name,
        type: c.type,
        parentId: c.parentId
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json(textChannels);
  } catch (error) {
    console.error('Error fetching channels:', error);
    res.status(500).json({ error: 'Failed to fetch channels' });
  }
});

// Get guild roles
router.get('/:guildId/roles', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const client = getClient();
    const guild = await resolveGuild(client, guildId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const roles = await guild.roles.fetch().catch(() => guild.roles.cache);

    const visibleRoles = roles
      .filter(r => r.id !== guild.id)
      .map(r => ({
        id: r.id,
        name: r.name,
        color: r.hexColor,
        permissions: r.permissions.bitfield.toString(),
        position: r.position,
        managed: r.managed
      }))
      .sort((a, b) => b.position - a.position);

    res.json(visibleRoles);
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

// Create guild role
router.post('/:guildId/roles', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { name, color, permissions, position } = req.body;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    // Check if bot has permissions to manage roles
    const botMember = await guild.members.fetch(client.user.id);
    if (!botMember.permissions.has('ManageRoles')) {
      return res.status(403).json({ error: 'Bot lacks "Manage Roles" permission' });
    }
    
    const role = await guild.roles.create({
      name: name || 'New Role',
      color: color || '#99aab5',
      permissions: permissions ? BigInt(permissions) : undefined,
      position: position,
      reason: 'Created via ServerIQ Dashboard'
    });
    
    res.status(201).json({
      id: role.id,
      name: role.name,
      color: role.hexColor,
      permissions: role.permissions.bitfield.toString(),
      position: role.position,
      managed: role.managed
    });
  } catch (error) {
    console.error('Error creating guild role:', error);
    res.status(500).json({ error: 'Failed to create guild role' });
  }
});

// Delete guild role
router.delete('/:guildId/roles/:roleId', ...gate, async (req, res) => {
  try {
    const { guildId, roleId } = req.params;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const role = guild.roles.cache.get(roleId);
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    await role.delete('Deleted via ServerIQ Dashboard');
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting guild role:', error);
    res.status(500).json({ error: 'Failed to delete guild role' });
  }
});

// Get guild members (with search & pagination)
router.get('/:guildId/members', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { page = 1, limit = 50, search = '', type = 'all' } = req.query;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    // Ensure we have latest members
    if (guild.memberCount !== guild.members.cache.size) {
        try {
          await guild.members.fetch();
        } catch (err) {
          console.warn('Failed to fetch all members, using cache', err);
        }
    }

    // Handle Banned Users
    if (type === 'banned') {
      const bans = await guild.bans.fetch();
      let bannedMembers = Array.from(bans.values());

      if (search) {
        const searchLower = search.toLowerCase();
        bannedMembers = bannedMembers.filter(b =>
          b.user.username.toLowerCase().includes(searchLower) ||
          b.user.id.includes(search)
        );
      }

      const total = bannedMembers.length;
      const paginatedBans = bannedMembers
        .slice((parseInt(page) - 1) * parseInt(limit), parseInt(page) * parseInt(limit))
        .map(b => ({
          id: b.user.id,
          username: b.user.username,
          discriminator: b.user.discriminator,
          nickname: null,
          avatar: b.user.displayAvatarURL(),
          roles: [],
          joinedAt: null,
          isBot: b.user.bot,
          status: 'banned',
          banReason: b.reason
        }));

      return res.json({
        members: paginatedBans,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    }

    // Handle Recently Kicked (via Audit Logs)
    if (type === 'kicked') {
      const auditLogs = await guild.fetchAuditLogs({
        type: AuditLogEvent.MemberKick,
        limit: 100
      });
      
      let kickedMembers = Array.from(auditLogs.entries.values());

      if (search) {
        const searchLower = search.toLowerCase();
        kickedMembers = kickedMembers.filter(entry =>
          entry.target?.username.toLowerCase().includes(searchLower) ||
          entry.target?.id.includes(search)
        );
      }

      const total = kickedMembers.length;
      const paginatedKicks = kickedMembers
        .slice((parseInt(page) - 1) * parseInt(limit), parseInt(page) * parseInt(limit))
        .map(entry => ({
          id: entry.target.id,
          username: entry.target.username,
          discriminator: entry.target.discriminator,
          nickname: null,
          avatar: entry.target.displayAvatarURL(),
          roles: [], // Cannot fetch roles for kicked users easily
          joinedAt: null,
          kickedAt: entry.createdAt,
          kickedBy: entry.executor,
          kickReason: entry.reason,
          isBot: entry.target.bot,
          status: 'kicked'
        }));

      return res.json({
        members: paginatedKicks,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      });
    }

    let members = Array.from(guild.members.cache.values());

    // Filter by type
    if (type === 'bots') {
      members = members.filter(m => m.user.bot);
    } else if (type === 'members') {
      members = members.filter(m => !m.user.bot);
    }

    if (search) {
      const searchLower = search.toLowerCase();
      members = members.filter(m =>
        m.user.username.toLowerCase().includes(searchLower) ||
        (m.nickname && m.nickname.toLowerCase().includes(searchLower)) ||
        m.id.includes(search)
      );
    }

    const total = members.length;
    const paginatedMembers = members
      .slice((parseInt(page) - 1) * parseInt(limit), parseInt(page) * parseInt(limit))
      .map(m => ({
        id: m.id,
        username: m.user.username,
        discriminator: m.user.discriminator,
        nickname: m.nickname,
        avatar: m.user.displayAvatarURL(),
        roles: m.roles.cache.map(r => ({ id: r.id, name: r.name, color: r.hexColor })),
        joinedAt: m.joinedAt,
        isBot: m.user.bot,
        status: m.presence?.status || 'offline'
      }));

    res.json({
      members: paginatedMembers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

// Kick member
router.post('/:guildId/members/:memberId/kick', ...gate, async (req, res) => {
  try {
    const { guildId, memberId } = req.params;
    const { reason } = req.body;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const member = await guild.members.fetch(memberId);
    if (!member) return res.status(404).json({ error: 'Member not found' });

    if (!member.kickable) {
        return res.status(403).json({ error: 'Bot cannot kick this member (missing permissions or hierarchy)' });
    }

    await member.kick(reason || 'Kicked via Dashboard');
    res.json({ success: true, message: 'Member kicked' });
  } catch (error) {
    console.error('Error kicking member:', error);
    res.status(500).json({ error: 'Failed to kick member' });
  }
});

// Ban member
router.post('/:guildId/members/:memberId/ban', ...gate, async (req, res) => {
  try {
    const { guildId, memberId } = req.params;
    const { reason } = req.body;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const member = await guild.members.fetch(memberId).catch(() => null);
    
    if (member && !member.bannable) {
         return res.status(403).json({ error: 'Bot cannot ban this member (missing permissions or hierarchy)' });
    }

    await guild.members.ban(memberId, { reason: reason || 'Banned via Dashboard' });
    res.json({ success: true, message: 'Member banned' });
  } catch (error) {
    console.error('Error banning member:', error);
    res.status(500).json({ error: 'Failed to ban member' });
  }
});

// Unban member
router.post('/:guildId/members/:memberId/unban', ...gate, async (req, res) => {
  try {
    const { guildId, memberId } = req.params;
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    await guild.members.unban(memberId, 'Unbanned via Dashboard');
    res.json({ success: true, message: 'Member unbanned' });
  } catch (error) {
    console.error('Error unbanning member:', error);
    res.status(500).json({ error: 'Failed to unban member' });
  }
});

export default router;
