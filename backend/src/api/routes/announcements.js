import { Router } from 'express';
import { ScheduledAnnouncement } from '../../models/ScheduledAnnouncement.js';
import { getClient } from '../../bot/index.js';
import { AnnouncementService } from '../../services/AnnouncementService.js';
import { AnnouncementQueue } from '../../services/AnnouncementQueue.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';
import cron from 'node-cron';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('announcements')];

// Get announcements with pagination + filters
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { status, type, limit = 50, skip = 0 } = req.query;

    const query = { guildId };
    if (status) query.status = status;
    if (type) query.type = type;

    const [announcements, total] = await Promise.all([
      ScheduledAnnouncement.find(query)
        .sort({ createdAt: -1 })
        .skip(Number(skip))
        .limit(Number(limit))
        .lean(),
      ScheduledAnnouncement.countDocuments(query),
    ]);

    res.json({ announcements, total });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

// Get single announcement with audit log
router.get('/:guildId/:id', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const announcement = await ScheduledAnnouncement.findOne({ _id: id, guildId }).lean();
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    res.json(announcement);
  } catch (error) {
    console.error('Error fetching announcement:', error);
    res.status(500).json({ error: 'Failed to fetch announcement' });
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
      repeatInterval = 'none',
      cronExpression = null,
      timezone = 'UTC',
      type = 'announcement',
      mentions = [],
      embed = {},
      crossPost = false,
      templateId = null,
      variables = {},
      recurrence = {},
    } = req.body;

    const targets = channelIds || (req.body.channelId ? [req.body.channelId] : []);
    if (targets.length === 0) return res.status(400).json({ error: 'No channels selected' });

    if (repeatInterval === 'custom' && cronExpression) {
      if (!cron.validate(cronExpression)) {
        return res.status(400).json({ error: 'Invalid cron expression' });
      }
    }

    const announcement = new ScheduledAnnouncement({
      guildId,
      channelIds: targets,
      content,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
      status: scheduledFor ? 'pending' : 'sent',
      repeatInterval,
      cronExpression: repeatInterval === 'custom' ? cronExpression : null,
      timezone,
      type,
      mentions,
      embed: embed || {},
      crossPost,
      templateId,
      variables,
      recurrence: {
        endAfter: recurrence.endAfter || null,
        endBy: recurrence.endBy || null,
        occurrences: 0,
        skipNext: false,
      },
      createdBy: req.user?.id,
    });

    announcement.auditLog.push({
      action: 'created',
      timestamp: new Date(),
      details: { channelIds: targets, repeatInterval },
      status: announcement.status,
    });

    if (!scheduledFor) {
      const client = getClient();
      const success = await AnnouncementService.sendAnnouncement(client, announcement);
      if (!success) announcement.status = 'failed';
    }

    await announcement.save();

    if (announcement.status === 'pending' && repeatInterval !== 'custom') {
      await AnnouncementQueue.schedule(announcement);
    }

    res.json(announcement);
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ error: 'Failed to create announcement' });
  }
});

// Update announcement
router.put('/:guildId/:id', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const update = req.body;

    const announcement = await ScheduledAnnouncement.findOne({ _id: id, guildId });
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });

    const allowedFields = ['content', 'channelIds', 'scheduledFor', 'repeatInterval', 'cronExpression', 'timezone', 'mentions', 'embed', 'crossPost', 'variables', 'recurrence'];
    for (const field of allowedFields) {
      if (update[field] !== undefined) {
        if (field === 'scheduledFor') {
          announcement[field] = new Date(update[field]);
        } else {
          announcement[field] = update[field];
        }
      }
    }

    announcement.updatedBy = req.user?.id;
    announcement.auditLog.push({
      action: 'updated',
      timestamp: new Date(),
      details: update,
      status: announcement.status,
    });

    await announcement.save();

    if (announcement.status === 'pending') {
      await AnnouncementQueue.reschedule(announcement);
    }

    res.json(announcement);
  } catch (error) {
    console.error('Error updating announcement:', error);
    res.status(500).json({ error: 'Failed to update announcement' });
  }
});

// Delete announcement
router.delete('/:guildId/:id', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const result = await ScheduledAnnouncement.findOneAndDelete({ _id: id, guildId });
    if (!result) return res.status(404).json({ error: 'Announcement not found' });

    await AnnouncementQueue.cancel(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
});

// Pause/Resume announcement
router.patch('/:guildId/:id/toggle-pause', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const announcement = await ScheduledAnnouncement.findOne({ _id: id, guildId });
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });

    announcement.status = announcement.status === 'paused' ? 'pending' : 'paused';
    announcement.auditLog.push({
      action: announcement.status === 'paused' ? 'paused' : 'resumed',
      timestamp: new Date(),
      details: {},
      status: announcement.status,
    });

    await announcement.save();

    if (announcement.status === 'pending') {
      await AnnouncementQueue.reschedule(announcement);
    } else {
      await AnnouncementQueue.cancel(id);
    }

    res.json(announcement);
  } catch (error) {
    console.error('Error toggling pause:', error);
    res.status(500).json({ error: 'Failed to toggle pause' });
  }
});

// Skip next occurrence
router.patch('/:guildId/:id/skip-next', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const announcement = await ScheduledAnnouncement.findOne({ _id: id, guildId });
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });

    announcement.recurrence.skipNext = true;
    announcement.auditLog.push({
      action: 'skip_next',
      timestamp: new Date(),
      details: {},
      status: announcement.status,
    });

    await announcement.save();
    res.json(announcement);
  } catch (error) {
    console.error('Error skipping next:', error);
    res.status(500).json({ error: 'Failed to skip next occurrence' });
  }
});

// Get engagement stats (enhanced)
router.get('/:guildId/stats', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { period = 'all' } = req.query;

    const match = { guildId, status: 'sent' };
    if (period === '30d') {
      match.createdAt = { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
    } else if (period === '7d') {
      match.createdAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    }

    const stats = await ScheduledAnnouncement.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$engagementStats.views' },
          totalClicks: { $sum: '$engagementStats.clicks' },
          totalReactions: { $sum: '$engagementStats.reactions' },
          totalReplies: { $sum: '$engagementStats.replies' },
          totalUniqueViewers: { $sum: '$engagementStats.uniqueViewers' },
          count: { $sum: 1 },
          avgViews: { $avg: '$engagementStats.views' },
          avgReactions: { $avg: '$engagementStats.reactions' },
        }
      }
    ]);

    const typeBreakdown = await ScheduledAnnouncement.aggregate([
      { $match: match },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]);

    res.json({
      ...(stats[0] || { totalViews: 0, totalClicks: 0, totalReactions: 0, totalReplies: 0, totalUniqueViewers: 0, count: 0, avgViews: 0, avgReactions: 0 }),
      typeBreakdown: typeBreakdown.reduce((acc, t) => ({ ...acc, [t._id]: t.count }), {}),
    });
  } catch (error) {
    console.error('Error fetching announcement stats:', error);
    res.status(500).json({ error: 'Failed to fetch announcement stats' });
  }
});

// Get calendar events (for calendar view)
router.get('/:guildId/calendar', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { start, end } = req.query;

    const query = { guildId, status: { $in: ['pending', 'paused', 'sent'] } };
    if (start && end) {
      query.scheduledFor = { $gte: new Date(start), $lte: new Date(end) };
    }

    const announcements = await ScheduledAnnouncement.find(query)
      .select('_id content scheduledFor repeatInterval status type channelIds')
      .lean();

    const events = announcements.map(a => ({
      id: a._id,
      title: a.content.substring(0, 50) + (a.content.length > 50 ? '...' : ''),
      start: a.scheduledFor,
      end: new Date(new Date(a.scheduledFor).getTime() + 30 * 60000),
      status: a.status,
      type: a.type,
      repeatInterval: a.repeatInterval,
      channelCount: a.channelIds?.length || 0,
    }));

    res.json(events);
  } catch (error) {
    console.error('Error fetching calendar:', error);
    res.status(500).json({ error: 'Failed to fetch calendar events' });
  }
});

// Get templates
router.get('/templates/list', ...gate, async (req, res) => {
  res.json(AnnouncementService.getTemplates());
});

// AI content generation
router.post('/:guildId/ai-generate', ...gate, async (req, res) => {
  try {
    const { prompt, guildContext = {} } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt required' });

    const content = await AnnouncementService.generateAIContent(prompt, guildContext);
    res.json({ content });
  } catch (error) {
    console.error('Error generating AI content:', error);
    res.status(500).json({ error: 'Failed to generate content' });
  }
});

// Get audit log for announcement
router.get('/:guildId/:id/audit', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const announcement = await ScheduledAnnouncement.findOne({ _id: id, guildId })
      .select('auditLog')
      .lean();
    if (!announcement) return res.status(404).json({ error: 'Not found' });
    res.json(announcement.auditLog || []);
  } catch (error) {
    console.error('Error fetching audit log:', error);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

// Get queue status
router.get('/queue/status', authenticateToken, async (req, res) => {
  try {
    const status = await AnnouncementQueue.getQueueStatus();
    res.json(status);
  } catch (error) {
    console.error('Error fetching queue status:', error);
    res.status(500).json({ error: 'Failed to fetch queue status' });
  }
});

export default router;
