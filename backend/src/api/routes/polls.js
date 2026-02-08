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
    const { question, options, channelId, duration, allowMultiple } = req.body;

    if (!question || !options || options.length < 2 || !channelId) {
      return res.status(400).json({ error: 'Invalid poll data' });
    }

    // Calculate duration for Discord Poll (hours)
    // Allowed: 1, 4, 8, 24, 72 (3 days), 168 (7 days), 336 (14 days)
    let discordDuration = 24; 
    let durationMs = 86400000;

    if (duration === '1h') { discordDuration = 1; durationMs = 3600000; }
    else if (duration === '6h') { discordDuration = 4; durationMs = 14400000; } // Closest to 6
    else if (duration === '12h') { discordDuration = 8; durationMs = 28800000; } // Closest to 12
    else if (duration === '3d') { discordDuration = 72; durationMs = 259200000; }
    else if (duration === '7d') { discordDuration = 168; durationMs = 604800000; }

    // Prepare Poll Object for DB
    const poll = new Poll({
      guildId,
      channelId,
      question,
      options: options.map(opt => ({ text: opt, votes: 0 })), // answerId will be added after sending
      allowMultiple,
      endsAt: new Date(Date.now() + durationMs),
      status: 'active'
    });

    // Send to Discord
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      const channel = guild.channels.cache.get(channelId);
      if (channel && channel.isTextBased()) {
        
        try {
          const message = await channel.send({
            poll: {
              question: { text: question },
              answers: options.map(opt => ({ text: opt })),
              allowMultiselect: allowMultiple,
              duration: discordDuration,
            }
          });
          
          poll.messageId = message.id;

          // Map Discord Answer IDs to our DB Options
          if (message.poll && message.poll.answers) {
            // Discord returns answers in same order we sent them? 
            // Usually yes, but let's map by text to be safe or index if texts are duplicates (Discord allows duplicate texts?)
            // Discord Poll Answers have `id` and `text`.
            
            // Map by index is safest if text is duplicated, but Discord API usually respects order.
            // Let's assume order is preserved.
            message.poll.answers.forEach((ans, index) => {
               if (poll.options[index]) {
                 poll.options[index].answerId = ans.id;
               }
            });
          }
        } catch (discordError) {
          console.error('Discord Poll Error:', discordError);
          // Fallback or Error? If Discord fails, we shouldn't save the poll as valid
          return res.status(500).json({ error: 'Failed to create poll on Discord: ' + discordError.message });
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
