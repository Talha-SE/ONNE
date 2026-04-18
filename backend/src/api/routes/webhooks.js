import express from 'express';
import { Webhook } from '@top-gg/sdk';
import { config } from '../../config/config.js';
import { getClient } from '../../bot/index.js';
import { VoteRewardsService } from '../../services/VoteRewardsService.js';

const router = express.Router();

// Only initialize webhook listener if auth is configured
let webhookListener;
if (config.topgg.webhookAuth) {
  const webhook = new Webhook(config.topgg.webhookAuth);
  webhookListener = webhook.listener(async (vote) => {
    const rawUser = vote?.user || vote?.data?.user?.platform_id || vote?.data?.user?.id || 'unknown';
    console.log(`[Top.gg] Vote payload received for user ${rawUser}`);

    try {
      const client = getClient();
      if (!client) {
        console.warn('[Top.gg] Discord client unavailable while processing vote payload.');
        return;
      }

      const result = await VoteRewardsService.handleTopggWebhookVote(vote, client);
      if (result.awarded) {
        console.log(
          `[Top.gg] Vote confirmed | guild=${result.guildId} user=${result.userId} points=${result.points} type=${result.voteType}`
        );
      } else {
        console.log(`[Top.gg] Vote not awarded | reason=${result.reason} guild=${result.guildId || 'n/a'}`);
      }
    } catch (error) {
      console.error('Error handling Top.gg vote:', error);
    }
  });
}

router.post('/topgg', (req, res, next) => {
  if (!webhookListener) {
    return res.status(503).json({ error: 'Webhook not configured' });
  }
  webhookListener(req, res, next);
});

export default router;
