import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { config } from '../../config/config.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { UserActivity } from '../../models/UserActivity.js';
import { Backup } from '../../models/Backup.js';
import { PaymentIntent } from '../../models/PaymentIntent.js';
import { getClient } from '../../bot/index.js';
import { BackupService } from '../../services/BackupService.js';
import { getPlanMeta } from '../../services/planService.js';
import { normalizePlan } from '../../config/plans.js';
import { getGuildSettingsFull, invalidateGuildSettings } from '../../services/cacheService.js';
import pg from 'pg';
import crypto from 'crypto';

const { Pool } = pg;
const router = Router();

// Supabase Pool helper (same as BackupService)
let supabasePool = null;
const getSupabasePool = () => {
  if (supabasePool) return supabasePool;
  
  if (config.supabase.connectionString) {
    try {
      supabasePool = new Pool({
        connectionString: config.supabase.connectionString,
        ssl: { rejectUnauthorized: false }
      });
    } catch (err) {
      console.error('Admin: Failed to connect to Supabase:', err);
    }
  }
  return supabasePool;
};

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
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }

    res.status(401).json({ error: 'Invalid token' });
  }
};

// Helper: verify password using scrypt
const verifyPassword = (inputPassword, storedHash, storedSalt) => {
  return new Promise((resolve, reject) => {
    crypto.scrypt(inputPassword, storedSalt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      // Timing-safe comparison to prevent timing attacks
      const inputHex = derivedKey.toString('hex');
      if (inputHex.length !== storedHash.length) {
        return resolve(false);
      }
      resolve(crypto.timingSafeEqual(Buffer.from(inputHex, 'utf8'), Buffer.from(storedHash, 'utf8')));
    });
  });
};

// Simple brute-force protection (in-memory, resets on restart)
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

// Admin Login — validates against Supabase admin_users table
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  // Check brute-force lockout
  const attempts = loginAttempts.get(email) || { count: 0, lockedUntil: 0 };
  if (attempts.lockedUntil > Date.now()) {
    return res.status(429).json({ error: 'Too many failed attempts. Try again later.' });
  }

  try {
    const pool = getSupabasePool();
    if (!pool) {
      console.error('Admin login: No database connection available');
      return res.status(500).json({ error: 'Database unavailable' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, password_salt, is_active FROM admin_users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      // Track failed attempt even for unknown email (constant-time leak prevention)
      attempts.count += 1;
      if (attempts.count >= MAX_ATTEMPTS) {
        attempts.lockedUntil = Date.now() + LOCKOUT_MS;
        loginAttempts.set(email, { count: 0, lockedUntil: attempts.lockedUntil });
        console.warn(`⚠️ Admin login locked for ${email} — ${MAX_ATTEMPTS} failed attempts`);
      } else {
        loginAttempts.set(email, attempts);
      }
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const admin = result.rows[0];
    if (!admin.is_active) {
      return res.status(403).json({ error: 'Account is disabled' });
    }

    const passwordValid = await verifyPassword(password, admin.password_hash, admin.password_salt);
    if (!passwordValid) {
      // Track failed attempt
      attempts.count += 1;
      if (attempts.count >= MAX_ATTEMPTS) {
        attempts.lockedUntil = Date.now() + LOCKOUT_MS;
        loginAttempts.set(email, { count: 0, lockedUntil: attempts.lockedUntil });
        console.warn(`⚠️ Admin login locked for ${email} — ${MAX_ATTEMPTS} failed attempts`);
      } else {
        loginAttempts.set(email, attempts);
      }
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Clear failed attempts on success
    loginAttempts.delete(email);

    const token = jwt.sign(
      { role: 'admin', email: admin.email, adminId: admin.id },
      config.jwt.secret,
      { expiresIn: '1d' }
    );
    return res.json({ token });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({ error: 'Login failed' });
  }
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
    const allSettings = await GuildSettings.find({}, 'welcomeEnabled aiWelcomeEnabled moderation').lean();
    let activeModulesCount = 0;
    allSettings.forEach(s => {
      if (s.welcomeEnabled) activeModulesCount++;
      if (s.aiWelcomeEnabled) activeModulesCount++;
      if (s.moderation?.enabled) activeModulesCount++;
    });

    const client = getClient();
    const systemStatus = client?.ws?.status === 0 ? '100%' : 'Degraded';

    // Fetch Backup Statistics from Supabase (or MongoDB fallback)
    let totalBackups = 0;
    let recentBackups = 0;
    let totalBackupSize = 0;
    let backupsByType = { manual: 0, scheduled: 0 };

    try {
      const pool = getSupabasePool();
      if (pool) {
        // Query Supabase for backup stats
        const backupStatsResult = await pool.query(`
          SELECT 
            COUNT(*) as total,
            SUM(size) as total_size,
            COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as recent_count,
            COUNT(CASE WHEN type = 'manual' THEN 1 END) as manual_count,
            COUNT(CASE WHEN type = 'scheduled' THEN 1 END) as scheduled_count
          FROM backups
        `);
        
        if (backupStatsResult.rows.length > 0) {
          const stats = backupStatsResult.rows[0];
          totalBackups = parseInt(stats.total) || 0;
          recentBackups = parseInt(stats.recent_count) || 0;
          totalBackupSize = parseInt(stats.total_size) || 0;
          backupsByType.manual = parseInt(stats.manual_count) || 0;
          backupsByType.scheduled = parseInt(stats.scheduled_count) || 0;
        }
      } else {
        // Fallback to MongoDB
        totalBackups = await Backup.countDocuments();
        recentBackups = await Backup.countDocuments({
          createdAt: { $gte: sevenDaysAgo }
        });
        const sizeAgg = await Backup.aggregate([
          { $group: { _id: null, totalSize: { $sum: '$size' } } }
        ]);
        totalBackupSize = sizeAgg.length > 0 ? sizeAgg[0].totalSize : 0;
        
        backupsByType.manual = await Backup.countDocuments({ type: 'manual' });
        backupsByType.scheduled = await Backup.countDocuments({ type: 'scheduled' });
      }
    } catch (backupError) {
      console.error('Failed to fetch backup stats:', backupError);
      // Continue without backup stats
    }

    res.json({
      totalServers,
      totalUsers,
      activity,
      newUsers: newUsers.length,
      newServers,
      systemStatus,
      activeModules: activeModulesCount,
      serverTrend: `${serverTrend} from last week`,
      userTrend: `${userTrend} growth`,
      // Backup statistics
      backups: {
        total: totalBackups,
        recent: recentBackups,
        totalSize: totalBackupSize,
        byType: backupsByType
      }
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
    
    // Fetch ALL guild settings from MongoDB (no limit)
    const dbServers = await GuildSettings.find({}, 'guildId welcomeEnabled aiWelcomeEnabled moderation billing usage')
      .lean();

    // Fetch backup counts per guild
    const backupCounts = new Map();
    try {
      const pool = getSupabasePool();
      if (pool) {
        const backupCountResult = await pool.query(`
          SELECT guild_id, COUNT(*) as count
          FROM backups
          GROUP BY guild_id
        `);
        backupCountResult.rows.forEach(row => {
          backupCounts.set(row.guild_id, parseInt(row.count));
        });
      } else {
        // Fallback to MongoDB
        const backupAgg = await Backup.aggregate([
          { $group: { _id: '$guildId', count: { $sum: 1 } } }
        ]);
        backupAgg.forEach(item => {
          backupCounts.set(item._id, item.count);
        });
      }
    } catch (backupError) {
      console.error('Failed to fetch backup counts:', backupError);
    }

    // Create a Set of guild IDs from database for quick lookup
    const dbGuildIds = new Set(dbServers.map(s => s.guildId));
    
    // Map DB settings with live guild data and backup counts
    const servers = dbServers.map(dbServer => {
      const guild = client.guilds.cache.get(dbServer.guildId);
      return {
        ...dbServer,
        name: guild?.name || 'Unknown Server',
        icon: guild?.iconURL() || null,
        memberCount: guild?.memberCount || 0,
        ownerId: guild?.ownerId || null,
        joinedAt: guild?.joinedAt || null,
        backupCount: backupCounts.get(dbServer.guildId) || 0,
        planMeta: getPlanMeta(dbServer)
      };
    });

    // Add servers that are in bot's cache but not in database yet
    client.guilds.cache.forEach(guild => {
      if (!dbGuildIds.has(guild.id)) {
        servers.push({
          _id: null, // No database entry yet
          guildId: guild.id,
          name: guild.name,
          icon: guild.iconURL() || null,
          memberCount: guild.memberCount || 0,
          ownerId: guild.ownerId || null,
          joinedAt: guild.joinedAt || null,
          welcomeEnabled: false,
          aiWelcomeEnabled: false,
          moderation: { enabled: false },
          backupCount: backupCounts.get(guild.id) || 0,
          planMeta: getPlanMeta({ billing: { plan: 'free' }, usage: {} })
        });
      }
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

// Get All Backups (Admin Overview)
router.get('/backups', requireAdmin, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const pool = getSupabasePool();
    
    if (pool) {
      // Fetch from Supabase
      const result = await pool.query(`
        SELECT 
          id as "_id",
          guild_id as "guildId",
          name,
          created_by as "createdBy",
          created_at as "createdAt",
          size,
          type,
          'supabase' as "storageType"
        FROM backups
        ORDER BY created_at DESC
        LIMIT $1
      `, [limit]);
      
      res.json(result.rows);
    } else {
      // Fallback to MongoDB
      const backups = await Backup.find({})
        .select('-data')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      
      res.json(backups);
    }
  } catch (error) {
    console.error('Fetch backups error:', error);
    res.status(500).json({ error: 'Failed to fetch backups' });
  }
});

// Delete Backup (Admin)
router.delete('/backups/:backupId', requireAdmin, async (req, res) => {
  const { backupId } = req.params;
  try {
    await BackupService.deleteBackup(backupId);
    res.json({ message: 'Backup deleted successfully' });
  } catch (error) {
    console.error('Delete backup error:', error);
    res.status(500).json({ error: 'Failed to delete backup' });
  }
});

// Pricing: list server plans with usage
router.get('/plans/servers', requireAdmin, async (req, res) => {
  try {
    const client = getClient();
    const settingsList = await GuildSettings.find({}, 'guildId billing usage').lean();
    const settingsMap = new Map(settingsList.map((s) => [s.guildId, s]));

    const guildIds = new Set([
      ...settingsList.map((s) => s.guildId),
      ...Array.from(client.guilds.cache.keys()),
    ]);

    const rows = Array.from(guildIds).map((guildId) => {
      const guild = client.guilds.cache.get(guildId);
      const settings = settingsMap.get(guildId) || { guildId, billing: { plan: 'free' }, usage: {} };
      const meta = getPlanMeta(settings);

      return {
        guildId,
        name: guild?.name || 'Unknown Server',
        icon: guild?.iconURL() || null,
        memberCount: guild?.memberCount || 0,
        ownerId: guild?.ownerId || null,
        joinedAt: guild?.joinedAt || null,
        billing: settings.billing || { plan: 'free', provider: 'none', status: 'inactive' },
        usage: settings.usage || {},
        planMeta: meta,
      };
    });

    rows.sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0));
    res.json(rows);
  } catch (error) {
    console.error('Fetch plan servers error:', error);
    res.status(500).json({ error: 'Failed to fetch pricing servers' });
  }
});

// Pricing: update a server plan
router.patch('/plans/:guildId', requireAdmin, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { plan, status, provider, overrideReason, patreonMemberId } = req.body || {};

    const normalizedPlan = normalizePlan(plan);
    let settings = await getGuildSettingsFull(guildId);

    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    if (!settings.billing) settings.billing = {};
    settings.billing.plan = normalizedPlan;
    settings.billing.status = status || 'active';
    settings.billing.provider = provider || 'manual';
    settings.billing.overrideBy = req.admin?.email || 'admin';
    settings.billing.overrideReason = overrideReason || 'Manual admin override';
    settings.billing.overrideAt = new Date();
    settings.billing.lastSyncAt = new Date();
    settings.billing.patreonMemberId = patreonMemberId || settings.billing.patreonMemberId || null;

    // Keep backwards compatibility for any old checks
    settings.premium = normalizedPlan !== 'free';

    await settings.save();
    invalidateGuildSettings(guildId);

    res.json({
      guildId,
      billing: settings.billing,
      planMeta: getPlanMeta(settings),
    });
  } catch (error) {
    console.error('Update server plan error:', error);
    res.status(500).json({ error: 'Failed to update server plan' });
  }
});

// Pricing: reset a feature trial for a server
router.patch('/plans/:guildId/trials', requireAdmin, async (req, res) => {
  try {
    const { guildId } = req.params;
    const featureKey = String(req.body?.featureKey || '').trim();

    if (!featureKey) {
      return res.status(400).json({ error: 'featureKey is required' });
    }

    let settings = await getGuildSettingsFull(guildId);
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    if (!settings.billing) settings.billing = {};
    if (!settings.billing.trials) settings.billing.trials = {};

    const resetTrial = {
      usedAt: null,
      expiresAt: null,
      usedByUserId: null,
    };
    if (typeof settings.billing.trials.set === 'function') {
      settings.billing.trials.set(featureKey, resetTrial);
    } else {
      settings.billing.trials[featureKey] = resetTrial;
    }

    await settings.save();
    invalidateGuildSettings(guildId);

    res.json({
      guildId,
      featureKey,
      billing: settings.billing,
      planMeta: getPlanMeta(settings),
    });
  } catch (error) {
    console.error('Reset trial error:', error);
    res.status(500).json({ error: 'Failed to reset trial' });
  }
});

// Payments: list intents created from pricing flow
router.get('/payments/intents', requireAdmin, async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 500, 2000);
    const intents = await PaymentIntent.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json(intents);
  } catch (error) {
    console.error('Fetch payment intents error:', error);
    res.status(500).json({ error: 'Failed to fetch payment intents' });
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
