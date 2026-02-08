import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { config } from '../../config/config.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { UserActivity } from '../../models/UserActivity.js';
import { getClient } from '../../bot/index.js';

const router = Router();

// Middleware to verify admin token
const requireAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }
    req.admin = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Admin Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (email === config.admin.email && password === config.admin.password) {
    const token = jwt.sign(
      { role: 'admin', email },
      config.jwt.secret,
      { expiresIn: '1d' }
    );
    return res.json({ token });
  }

  res.status(401).json({ error: 'Invalid credentials' });
});

// Get Dashboard Stats
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const totalServers = await GuildSettings.countDocuments();
    // approximate total users by counting unique userIds in UserActivity
    const uniqueUsers = await UserActivity.distinct('userId');
    const totalUsers = uniqueUsers.length;

    // Get global activity for the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    // Calculate new users in last 7 days
    const newUsers = await UserActivity.distinct('userId', {
      lastMessageAt: { $gte: sevenDaysAgo }
    });

    // Previous 7 days users for trend
    const prevUsers = await UserActivity.distinct('userId', {
      lastMessageAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo }
    });

    // Calculate new server adoptions (approximated from DB)
    const newServers = await GuildSettings.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    const prevServersCount = await GuildSettings.countDocuments({
      createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo }
    });

    const serverTrend = prevServersCount === 0 ? '+100%' : `${(((newServers - prevServersCount) / prevServersCount) * 100).toFixed(1)}%`;
    const userTrend = prevUsers.length === 0 ? '+100%' : `${(((newUsers.length - prevUsers.length) / prevUsers.length) * 100).toFixed(1)}%`;

    const activity = await UserActivity.aggregate([
      {
        $match: {
          lastMessageAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$lastMessageAt" }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Calculate active modules across all servers
    const allSettings = await GuildSettings.find({}, 'welcomeEnabled aiWelcomeEnabled moderation');
    let activeModulesCount = 0;
    allSettings.forEach(s => {
      if (s.welcomeEnabled) activeModulesCount++;
      if (s.aiWelcomeEnabled) activeModulesCount++;
      if (s.moderation?.enabled) activeModulesCount++;
    });

    const client = getClient();
    const systemStatus = client?.ws?.status === 0 ? '100%' : 'Degraded';

    res.json({
      totalServers,
      totalUsers,
      activity,
      newUsers: newUsers.length,
      newServers,
      systemStatus,
      activeModules: activeModulesCount,
      serverTrend: `${serverTrend} from last week`,
      userTrend: `${userTrend} growth`
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Get Servers List
router.get('/servers', requireAdmin, async (req, res) => {
  try {
    const client = getClient();
    const dbServers = await GuildSettings.find({}, 'guildId welcomeEnabled aiWelcomeEnabled moderation')
      .limit(50)
      .lean();

    // Map DB settings with live guild data
    const servers = dbServers.map(dbServer => {
      const guild = client.guilds.cache.get(dbServer.guildId);
      return {
        ...dbServer,
        name: guild?.name || 'Unknown Server',
        icon: guild?.iconURL() || null,
        memberCount: guild?.memberCount || 0,
        ownerId: guild?.ownerId || null,
        joinedAt: guild?.joinedAt || null
      };
    });

    res.json(servers);
  } catch (error) {
    console.error('Fetch servers error:', error);
    res.status(500).json({ error: 'Failed to fetch servers' });
  }
});

// Get Server Members
router.get('/servers/:guildId/members', requireAdmin, async (req, res) => {
  const { guildId } = req.params;
  try {
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (!guild) {
      return res.status(404).json({ error: 'Server not found' });
    }

    // Fetch members if not cached
    await guild.members.fetch();
    
    const members = guild.members.cache.map(m => ({
      id: m.id,
      username: m.user.username,
      displayName: m.displayName,
      avatar: m.user.displayAvatarURL(),
      joinedAt: m.joinedAt,
      roles: m.roles.cache.map(r => ({ id: r.id, name: r.name, color: r.hexColor })),
      isOwner: guild.ownerId === m.id,
      isBot: m.user.bot
    }));

    res.json(members);
  } catch (error) {
    console.error('Fetch members error:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

// Get Users List (Unique users from activity)
router.get('/users', requireAdmin, async (req, res) => {
  try {
    // This might be heavy if there are many users, but for now we aggregate
    const users = await UserActivity.aggregate([
      {
        $group: {
          _id: '$userId',
          totalXp: { $sum: '$xp' },
          guildsSeen: { $sum: 1 },
          lastActive: { $max: '$lastMessageAt' }
        }
      },
      { $sort: { lastActive: -1 } },
      { $limit: 50 }
    ]);
    res.json(users);
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Delete Server (Leave Guild & Delete Data)
router.delete('/servers/:guildId', requireAdmin, async (req, res) => {
  const { guildId } = req.params;
  try {
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);

    if (guild) {
      await guild.leave();
    }

    await GuildSettings.deleteOne({ guildId });
    // Optional: Delete other related data if needed
    
    res.json({ message: 'Server deleted successfully' });
  } catch (error) {
    console.error('Delete server error:', error);
    res.status(500).json({ error: 'Failed to delete server' });
  }
});

// Delete User (Reset Data)
router.delete('/users/:userId', requireAdmin, async (req, res) => {
  const { userId } = req.params;
  try {
    await UserActivity.deleteMany({ userId });
    res.json({ message: 'User data reset successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user data' });
  }
});

// Broadcast Message
router.post('/broadcast', requireAdmin, async (req, res) => {
  const { message, targetGuildIds, type = 'channel' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message content is required' });
  }

  try {
    const client = getClient();
    let sentCount = 0;
    const errors = [];

    // Determine target guilds: either specified IDs or all cached guilds
    const guildsToBroadcast = targetGuildIds && Array.isArray(targetGuildIds) && targetGuildIds.length > 0
      ? targetGuildIds.map(id => client.guilds.cache.get(id)).filter(Boolean)
      : Array.from(client.guilds.cache.values());

    for (const guild of guildsToBroadcast) {
      try {
        if (type === 'dm') {
          // Send DM to the server owner
          const owner = await guild.members.fetch(guild.ownerId);
          if (owner) {
            await owner.send({ content: message });
            sentCount++;
          }
        } else {
          // Find a suitable channel: System channel > First text channel
          let channel = guild.systemChannel;

          if (!channel) {
            channel = guild.channels.cache.find(c => 
              c.type === ChannelType.GuildText && 
              c.permissionsFor(guild.members.me).has(PermissionFlagsBits.SendMessages)
            );
          }

          if (channel) {
            await channel.send({
              content: message
            });
            sentCount++;
          }
        }
      } catch (err) {
        errors.push({ guildId: guild.id, error: err.message });
      }
    }

    res.json({ 
      message: `Broadcast sent to ${sentCount} ${type === 'dm' ? 'server owners' : 'servers'}`,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Broadcast error:', error);
    res.status(500).json({ error: 'Failed to send broadcast' });
  }
});

export default router;
