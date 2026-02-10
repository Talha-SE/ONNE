import { Router } from 'express';
import { Poll } from '../../models/Poll.js';
import { getClient } from '../../bot/index.js';

const router = Router();

// Get polls for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const polls = await Poll.find({ guildId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(polls);
  } catch (error) {
    console.error('Error fetching polls:', error);
    res.status(500).json({ error: 'Failed to fetch polls' });
  }
});

// Create a new poll
router.post('/:guildId', async (req, res) => {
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

    // Calculate end date
    let durationMs = 86400000; // Default 24h
    if (duration === '1h') durationMs = 3600000;
    else if (duration === '6h') durationMs = 21600000;
    else if (duration === '12h') durationMs = 43200000;
    else if (duration === '3d') durationMs = 259200000;
    else if (duration === '7d') durationMs = 604800000;

    const poll = new Poll({
      guildId,
      channelId,
      question,
      description,
      type: type || 'poll',
      options: options.map(opt => ({ text: opt, votes: 0, voters: [] })),
      settings: settings || { allowMultiple: false },
      endsAt: new Date(Date.now() + durationMs),
      status: 'active'
    });

    // Send to Discord
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      const channel = guild.channels.cache.get(channelId);
      if (channel && channel.isTextBased()) {
        const isDecision = type === 'decision';
        const embed = {
          title: `${isDecision ? '⚖️ DECISION: ' : '📊 '}${question}`,
          description: [
            description ? `**Context:**\n${description}\n` : '',
            options.map((opt, i) => `${i + 1}️⃣ ${opt}`).join('\n\n'),
            settings?.weighted ? '\n⚖️ **Weighted Voting Active**' : '',
            settings?.anonymous ? '\n🕵️ **Anonymous Voting**' : ''
          ].join('\n'),
          color: isDecision ? 0xf59e0b : 0x3b82f6, // Orange for decision, Blue for poll
          footer: { text: `Ends at ${poll.endsAt.toLocaleString()}` },
          timestamp: new Date(),
        };
        
        const message = await channel.send({ embeds: [embed] });
        poll.messageId = message.id;

        // Add reactions for voting
        for (let i = 0; i < options.length; i++) {
          await message.react(`${i + 1}️⃣`);
        }
      }
    }

    await poll.save();
    res.json(poll);
  } catch (error) {
    console.error('Error creating poll:', error);
    res.status(500).json({ error: 'Failed to create poll' });
  }
});

// Delete poll
router.delete('/:guildId/:id', async (req, res) => {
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
