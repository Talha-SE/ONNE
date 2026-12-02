import { Router } from 'express';
import { Poll } from '../../models/Poll.js';
import { getClient } from '../../bot/index.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('polls')];

// Get active poll limits for a guild (1 for free, 5 for paid)
router.get('/:guildId/limits', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { PollService } = await import('../../services/PollService.js');
    const limits = await PollService.getServerPollLimits(guildId);
    res.json(limits);
  } catch (error) {
    console.error('Error fetching poll limits:', error);
    res.status(500).json({ error: 'Failed to fetch poll limits' });
  }
});

// Get polls for a guild
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const polls = await Poll.find({ guildId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(polls);
  } catch (error) {
    console.error('Error fetching polls:', error);
    res.status(500).json({ error: 'Failed to fetch polls' });
  }
});

// Create a new poll
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { 
      question, 
      options, 
      channelId, 
      duration, 
      type, 
      description,
      settings 
    } = req.body;

    if (!question || !options || options.length < 2 || !channelId) {
      return res.status(400).json({ error: 'Invalid poll data' });
    }

    const client = getClient();
    // Use PollService to create poll (handles recurrence logic centrally)
    // We import PollService first
    const { PollService } = await import('../../services/PollService.js');
    
    const poll = await PollService.createPoll(client, guildId, req.body);

    res.json(poll);
  } catch (error) {
    if (error.code === 'POLL_LIMIT_REACHED') {
      return res.status(403).json({
        error: error.message,
        code: 'POLL_LIMIT_REACHED',
        ...error.details,
      });
    }
    console.error('Error creating poll:', error);
    res.status(500).json({ error: 'Failed to create poll' });
  }
});

// Delete poll
router.delete('/:guildId/:id', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const result = await Poll.findOneAndDelete({ _id: id, guildId });
    
    if (!result) {
      return res.status(404).json({ error: 'Poll not found for this guild' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting poll:', error);
    res.status(500).json({ error: 'Failed to delete poll' });
  }
});

export default router;
