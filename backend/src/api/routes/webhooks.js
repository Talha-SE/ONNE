import express from 'express';
import { Webhook } from '@top-gg/sdk';
import { config } from '../../config/config.js';
import { getClient } from '../../bot/index.js';

const router = express.Router();

// Only initialize webhook listener if auth is configured
let webhookListener;
if (config.topgg.webhookAuth) {
  const webhook = new Webhook(config.topgg.webhookAuth);
  webhookListener = webhook.listener(async (vote) => {
    console.log(`🎉 Top.gg Vote received from user ${vote.user}`);
    
    try {
      const client = getClient();
      if (client) {
        // Fetch user to confirm existence and maybe DM
        const user = await client.users.fetch(vote.user).catch(() => null);
        
        if (user) {
          console.log(`User ${user.tag} voted!`);
          
          // Example: DM the user
          // await user.send("Thanks for voting for Onne! 💖").catch(() => {});
          
          // Here you would typically add currency or give a role
          // e.g. await addVoteReward(vote.user);
        }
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
