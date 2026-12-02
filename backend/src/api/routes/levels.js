import { Router } from 'express';
import { GuildSettings } from '../../models/GuildSettings.js';
import { UserActivity } from '../../models/UserActivity.js';
import { getClient } from '../../bot/index.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('levels')];

// Get leveling settings
router.get('/:guildId/settings', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = req.guildSettings || await GuildSettings.findOne({ guildId }).lean();
    
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
      settings = settings.toObject();
    }

    res.json(settings.leveling || {
      enabled: true,
      xpRate: 1.0,
      cooldown: 60,
      levelUpChannelId: null,
      levelUpMessage: '🎉 {user}, you just advanced to Level {level}!',
      noXpChannels: [],
      noXpRoles: [],
      rankCard: {
        background: '#23272a',
        overlayOpacity: 0.7,
        textColor: '#ffffff',
        progressBarColor: '#5865F2'
      }
    });
  } catch (error) {
    console.error('Error fetching leveling settings:', error);
    res.status(500).json({ error: 'Failed to fetch leveling settings' });
  }
});

// Update leveling settings
router.post('/:guildId/settings', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = req.body;

    let settings = req.guildSettings || await GuildSettings.findOne({ guildId });
    if (!settings) {
      settings = new GuildSettings({ guildId });
    }

    settings.leveling = {
      ...settings.leveling,
      ...updates
    };

    await settings.save();
    res.json(settings.leveling);
  } catch (error) {
    console.error('Error updating leveling settings:', error);
    res.status(500).json({ error: 'Failed to update leveling settings' });
  }
});

// Get leaderboard
router.get('/:guildId/leaderboard', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { limit = 100, page = 1 } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const leaderboard = await UserActivity.find({ guildId, xp: { $gt: 0 } })
      .sort({ xp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();
      
    const total = await UserActivity.countDocuments({ guildId, xp: { $gt: 0 } });
    
    // Enrich with Discord user data
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    
    const enrichedLeaderboard = await Promise.all(leaderboard.map(async (user) => {
        let username = 'Unknown User';
        let avatar = null;
        let discriminator = '0000';
        
        try {
            const cachedUser = client.users.cache.get(user.userId);
            const cachedMember = guild?.members?.cache?.get(user.userId);
            if (cachedMember) {
                username = cachedMember.displayName;
                avatar = cachedMember.user.displayAvatarURL({ extension: 'png', size: 128 });
                discriminator = cachedMember.user.discriminator;
            } else if (cachedUser) {
                username = cachedUser.username;
                avatar = cachedUser.displayAvatarURL({ extension: 'png', size: 128 });
                discriminator = cachedUser.discriminator;
            } else if (guild) {
                try {
                    const member = await guild.members.fetch(user.userId);
                    username = member.displayName;
                    avatar = member.user.displayAvatarURL({ extension: 'png', size: 128 });
                    discriminator = member.user.discriminator;
                } catch (e) {
                    const discordUser = await client.users.fetch(user.userId);
                    username = discordUser.username;
                    avatar = discordUser.displayAvatarURL({ extension: 'png', size: 128 });
                    discriminator = discordUser.discriminator;
                }
            } else {
                const discordUser = await client.users.fetch(user.userId);
                username = discordUser.username;
                avatar = discordUser.displayAvatarURL({ extension: 'png', size: 128 });
                discriminator = discordUser.discriminator;
            }
        } catch (e) {
            console.error(`Failed to fetch user ${user.userId}:`, e.message);
        }

        return {
            ...user,
            username,
            avatar,
            discriminator
        };
    }));
    
    res.json({
      data: enrichedLeaderboard,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      guildName: guild ? guild.name : 'Unknown Server',
      guildIcon: guild ? guild.iconURL() : null
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
