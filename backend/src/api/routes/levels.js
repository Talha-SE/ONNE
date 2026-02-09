import { Router } from 'express';
import { GuildSettings } from '../../models/GuildSettings.js';
import { UserActivity } from '../../models/UserActivity.js';
import { getClient } from '../../bot/index.js';

const router = Router();

// Get leveling settings
router.get('/:guildId/settings', async (req, res) => {
  try {
    const { guildId } = req.params;
    let settings = await GuildSettings.findOne({ guildId });
    
    if (!settings) {
      settings = new GuildSettings({ guildId });
      await settings.save();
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
router.post('/:guildId/settings', async (req, res) => {
  try {
    const { guildId } = req.params;
    const updates = req.body;

    let settings = await GuildSettings.findOne({ guildId });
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
router.get('/:guildId/leaderboard', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { limit = 100, page = 1 } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const leaderboard = await UserActivity.find({ guildId, xp: { $gt: 0 } })
      .sort({ xp: -1 })
      .skip(skip)
      .limit(parseInt(limit));
      
    const total = await UserActivity.countDocuments({ guildId, xp: { $gt: 0 } });
    
    // Enrich with Discord user data (optional, or let frontend fetch)
    // We'll return IDs and let frontend/bot handle display
    
    res.json({
      data: leaderboard,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
