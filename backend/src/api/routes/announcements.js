import { Router } from 'express';
import { ScheduledAnnouncement } from '../../models/ScheduledAnnouncement.js';
import { getClient } from '../../bot/index.js';
import { AnnouncementService } from '../../services/AnnouncementService.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('announcements')];

// Get announcements for a guild
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const announcements = await ScheduledAnnouncement.find({ guildId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(announcements);
  } catch (error) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

// Create/Schedule announcement
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { 
      channelIds, 
      content, 
      scheduledFor, 
      repeatInterval, 
      type, 
      timezone, 
      mentions, 
      embed,
      crossPost 
    } = req.body;

    // Handle both single channelId (legacy) and array of channelIds
    const targets = channelIds || (req.body.channelId ? [req.body.channelId] : []);
    
    if (targets.length === 0) {
        return res.status(400).json({ error: 'No channels selected' });
    }

    const announcement = new ScheduledAnnouncement({
      guildId,
      channelIds: targets,
      content,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(), // If immediate, set to now
      status: scheduledFor ? 'pending' : 'sent', // If scheduled, pending. If immediate, sent.
      repeatInterval: repeatInterval || 'none',
      type: type || 'announcement',
      timezone: timezone || 'UTC',
      mentions: mentions || [],
      embed: embed || {},
      crossPost: crossPost || false,
      createdBy: req.user ? req.user.id : undefined // If auth middleware populates user
    });

    // If immediate, send via service
    if (!scheduledFor) {
      const client = getClient();
      const success = await AnnouncementService.sendAnnouncement(client, announcement);
      if (!success) {
          // Could update status to failed, but for immediate request, maybe just log?
          // We still save it as 'sent' (or maybe 'failed') for history.
          announcement.status = 'failed';
      }
    }

    await announcement.save();
    res.json(announcement);
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ error: 'Failed to create announcement' });
  }
});

// Delete announcement
router.delete('/:guildId/:id', ...gate, async (req, res) => {
    try {
        const { guildId, id } = req.params;
        const result = await ScheduledAnnouncement.findOneAndDelete({ _id: id, guildId });
        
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
router.get('/:guildId/stats', ...gate, async (req, res) => {
    try {
        const { guildId } = req.params;
        const stats = await ScheduledAnnouncement.aggregate([
            { $match: { guildId, status: 'sent' } },
            {
                $group: {
                    _id: null,
                    totalViews: { $sum: '$engagementStats.views' },
                    totalClicks: { $sum: '$engagementStats.clicks' },
                    totalReactions: { $sum: '$engagementStats.reactions' },
                    totalReplies: { $sum: '$engagementStats.replies' },
                    count: { $sum: 1 }
                }
            }
        ]);
        
        res.json(stats[0] || { totalViews: 0, totalClicks: 0, totalReactions: 0, totalReplies: 0, count: 0 });
    } catch (error) {
        console.error('Error fetching announcement stats:', error);
        res.status(500).json({ error: 'Failed to fetch announcement stats' });
    }
});

export default router;
