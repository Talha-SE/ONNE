import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { getClient } from '../../bot/index.js';
import { VoteRewardsService } from '../../services/VoteRewardsService.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const data = await VoteRewardsService.getDashboardData(getClient(), req.params.guildId);
    res.json(data);
  } catch (error) {
    console.error('Get voting dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch voting dashboard' });
  }
});

router.post('/:guildId/campaign', ...gate, async (req, res) => {
  try {
    const { channelId, reminderIntervalHours, enabled = true, sendNow = true } = req.body || {};
    const result = await VoteRewardsService.saveCampaign({
      client: getClient(),
      guildId: req.params.guildId,
      channelId,
      reminderIntervalHours,
      enabled: !!enabled,
      sendNow: Boolean(sendNow),
      userId: req.user?.id || null,
    });
    res.json(result);
  } catch (error) {
    console.error('Save voting campaign error:', error);
    res.status(error.status || 500).json({
      error: error.message || 'Failed to save campaign',
      code: error.code || null,
    });
  }
});

router.post('/:guildId/campaign/send', ...gate, async (req, res) => {
  try {
    const result = await VoteRewardsService.sendCardNow({
      client: getClient(),
      guildId: req.params.guildId,
    });
    res.json(result);
  } catch (error) {
    console.error('Send vote card error:', error);
    res.status(error.status || 500).json({
      error: error.message || 'Failed to send vote card',
      code: error.code || null,
    });
  }
});

router.post('/:guildId/redeem', ...gate, async (req, res) => {
  try {
    const optionId = String(req.body?.optionId || '').trim();
    if (!optionId) {
      return res.status(400).json({ error: 'optionId is required' });
    }

    const result = await VoteRewardsService.redeem({
      client: getClient(),
      guildId: req.params.guildId,
      optionId,
      userId: req.user?.id || null,
    });
    res.json(result);
  } catch (error) {
    console.error('Redeem vote points error:', error);
    res.status(error.status || 500).json({
      error: error.message || 'Failed to redeem points',
      code: error.code || null,
    });
  }
});

export default router;
