import { Router } from 'express';
import { Announcement } from '../../models/Announcement.js';
import { getClient } from '../../bot/index.js';

const router = Router();

// Get announcements for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const announcements = await Announcement.find({ guildId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(announcements);
  } catch (error) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

// Create/Schedule announcement
router.post('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { channelIds, content, scheduledFor } = req.body;

    // Handle both single channelId (legacy) and array of channelIds
    const targets = channelIds || (req.body.channelId ? [req.body.channelId] : []);
    
    if (targets.length === 0) {
        return res.status(400).json({ error: 'No channels selected' });
    }

    const createdAnnouncements = [];

    for (const channelId of targets) {
        const announcement = new Announcement({
          guildId,
          channelId,
          content,
          scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
          status: scheduledFor ? 'scheduled' : 'sent',
          sentAt: scheduledFor ? null : new Date(),
        });

        // If immediate, send via bot
        if (!scheduledFor) {
          const client = getClient();
          const guild = client.guilds.cache.get(guildId);
          if (guild) {
            const channel = guild.channels.cache.get(channelId);
            if (channel && channel.isTextBased()) {
              await channel.send(content);
              announcement.status = 'sent';
            }
          }
        }

        await announcement.save();
        createdAnnouncements.push(announcement);
    }

    // Return the first one or a summary
    res.json(createdAnnouncements[0]);
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ error: 'Failed to create announcement' });
  }
});

// Delete announcement
router.delete('/:guildId/:id', async (req, res) => {
    try {
        const { guildId, id } = req.params;
        const result = await Announcement.findOneAndDelete({ _id: id, guildId });
        
        if (!result) {
            return res.status(404).json({ error: 'Announcement not found for this guild' });
        }
        
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting announcement:', error);
        res.status(500).json({ error: 'Failed to delete announcement' });
    }
});

// Get engagement stats
router.get('/:guildId/stats', async (req, res) => {
    try {
        const { guildId } = req.params;
        const stats = await Announcement.aggregate([
            { $match: { guildId, status: 'sent' } },
            {
                $group: {
                    _id: null,
                    totalViews: { $sum: '$stats.views' },
                    totalClicks: { $sum: '$stats.clicks' },
                    totalReactions: { $sum: '$stats.reactions' },
                    count: { $sum: 1 }
                }
            }
        ]);
        
        res.json(stats[0] || { totalViews: 0, totalClicks: 0, totalReactions: 0, count: 0 });
    } catch (error) {
        console.error('Error fetching announcement stats:', error);
        res.status(500).json({ error: 'Failed to fetch announcement stats' });
    }
});

export default router;
