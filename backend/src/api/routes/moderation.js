import { Router } from 'express';
import { ModerationLog } from '../../models/ModerationLog.js';
import { ModerationAppeal } from '../../models/ModerationAppeal.js';
import { ChannelModeration } from '../../models/ChannelModeration.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

// Get moderation statistics
router.get('/:guildId/stats', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { days = 30 } = req.query;
    
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    // Total moderation actions
    const totalActions = await ModerationLog.countDocuments({
      guildId,
      timestamp: { $gte: startDate },
    });

    // Actions by type
    const actionsByType = await ModerationLog.aggregate([
      {
        $match: {
          guildId,
          timestamp: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
        },
      },
    ]);

    // Actions by category
    const actionsByCategory = await ModerationLog.aggregate([
      {
        $match: {
          guildId,
          timestamp: { $gte: startDate },
          'analysis.categories': { $exists: true },
        },
      },
      {
        $unwind: '$analysis.categories',
      },
      {
        $group: {
          _id: '$analysis.categories',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Top flagged users
    const topFlaggedUsers = await ModerationLog.aggregate([
      {
        $match: {
          guildId,
          timestamp: { $gte: startDate },
          action: 'deleted',
        },
      },
      {
        $group: {
          _id: '$userId',
          count: { $sum: 1 },
          avgScore: { $avg: '$analysis.score' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    // Appeal statistics
    const appealStats = await ModerationAppeal.aggregate([
      {
        $match: {
          guildId,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // AI effectiveness
    const aiStats = await ModerationLog.aggregate([
      {
        $match: {
          guildId,
          timestamp: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          falsePositives: {
            $sum: { $cond: [{ $eq: ['$action', 'restored'] }, 1, 0] },
          },
        },
      },
    ]);

    res.json({
      totalActions,
      actionsByType: actionsByType.reduce((acc, curr) => ({ ...acc, [curr._id]: curr.count }), {}),
      actionsByCategory: actionsByCategory.map(c => ({ category: c._id, count: c.count })),
      topFlaggedUsers: topFlaggedUsers.map(u => ({ userId: u._id, count: u.count, avgScore: u.avgScore })),
      appealStats: appealStats.reduce((acc, curr) => ({ ...acc, [curr._id]: curr.count }), {}),
      aiAccuracy: aiStats.length ? (1 - (aiStats[0].falsePositives / aiStats[0].total)) * 100 : 100,
    });
  } catch (error) {
    console.error('Error fetching moderation stats:', error);
    res.status(500).json({ error: 'Failed to fetch moderation stats' });
  }
});



// Review appeal
router.post('/:guildId/appeals/:appealId/review', ...gate, async (req, res) => {
  try {
    const { guildId, appealId } = req.params;
    const { status, reviewNotes } = req.body;

    const appeal = await ModerationAppeal.findOneAndUpdate(
      { _id: appealId, guildId },
      {
        status,
        reviewNotes,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
      },
      { new: true }
    );

    if (!appeal) {
      return res.status(404).json({ error: 'Appeal not found' });
    }

    // TODO: Trigger bot action based on status (e.g., restore message, DM user)

    res.json(appeal);
  } catch (error) {
    console.error('Error reviewing appeal:', error);
    res.status(500).json({ error: 'Failed to review appeal' });
  }
});



// Get moderation logs
router.get('/:guildId/logs', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { page = 1, limit = 50, action, userId } = req.query;

    const query = { guildId };
    if (action) query.action = action;
    if (userId) query.userId = userId;

    const logs = await ModerationLog.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    const total = await ModerationLog.countDocuments(query);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching moderation logs:', error);
    res.status(500).json({ error: 'Failed to fetch moderation logs' });
  }
});

// Get appeals
router.get('/:guildId/appeals', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { status, page = 1, limit = 20 } = req.query;

    const query = { guildId };
    if (status) query.status = status;

    const appeals = await ModerationAppeal.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    const total = await ModerationAppeal.countDocuments(query);

    res.json({
      appeals,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching appeals:', error);
    res.status(500).json({ error: 'Failed to fetch appeals' });
  }
});

// Get channel moderation settings
router.get('/:guildId/channels', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;

    const settings = await ChannelModeration.find({ guildId }).lean();

    res.json(settings);
  } catch (error) {
    console.error('Error fetching channel settings:', error);
    res.status(500).json({ error: 'Failed to fetch channel settings' });
  }
});

// Update channel moderation settings
router.post('/:guildId/channels/:channelId', ...gate, async (req, res) => {
  try {
    const { guildId, channelId } = req.params;
    const updates = req.body;

    let settings = await ChannelModeration.findOne({ guildId, channelId });
    
    if (!settings) {
      settings = new ChannelModeration({ guildId, channelId });
    }

    // Update allowed fields
    const allowedFields = [
      'enabled',
      'moderationStyle',
      'channelType',
      'customThreshold',
      'autoActions',
    ];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        settings[field] = updates[field];
      }
    });

    await settings.save();
    res.json(settings);
  } catch (error) {
    console.error('Error updating channel settings:', error);
    res.status(500).json({ error: 'Failed to update channel settings' });
  }
});

export default router;
