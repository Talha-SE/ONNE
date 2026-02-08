import { Router } from 'express';
import { Birthday } from '../../models/Birthday.js';
import { getClient } from '../../bot/index.js';

const router = Router();

// Get all birthdays for a guild
router.get('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const birthdays = await Birthday.find({ guildId }).sort({ date: 1 });
    res.json(birthdays);
  } catch (error) {
    console.error('Error fetching birthdays:', error);
    res.status(500).json({ error: 'Failed to fetch birthdays' });
  }
});

// Add or update a birthday
router.post('/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { userId, date } = req.body;

    if (!userId || !date) {
      return res.status(400).json({ error: 'User ID and date are required' });
    }

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    let username = 'Unknown User';
    let avatar = null;

    if (guild) {
      try {
        const member = await guild.members.fetch(userId);
        username = member.displayName;
        avatar = member.user.displayAvatarURL();
      } catch (e) {
        // User not in guild or other error
      }
    }

    const birthdayDate = new Date(date);
    const age = new Date().getFullYear() - birthdayDate.getFullYear();

    const birthday = await Birthday.findOneAndUpdate(
      { guildId, userId },
      { 
        username, 
        avatar, 
        date: birthdayDate, 
        age,
        updatedAt: new Date() 
      },
      { upsert: true, new: true }
    );

    res.json(birthday);
  } catch (error) {
    console.error('Error saving birthday:', error);
    res.status(500).json({ error: 'Failed to save birthday' });
  }
});

// Delete a birthday
router.delete('/:guildId/:userId', async (req, res) => {
  try {
    const { guildId, userId } = req.params;
    await Birthday.findOneAndDelete({ guildId, userId });
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting birthday:', error);
    res.status(500).json({ error: 'Failed to delete birthday' });
  }
});

// Get upcoming birthdays (next 30 days)
router.get('/:guildId/upcoming', async (req, res) => {
  try {
    const { guildId } = req.params;
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(today.getDate() + 30);

    const birthdays = await Birthday.find({ guildId });
    
    const upcoming = birthdays.filter(b => {
      const bday = new Date(b.date);
      const thisYearBday = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
      
      // If birthday already passed this year, check next year
      if (thisYearBday < today) {
        thisYearBday.setFullYear(today.getFullYear() + 1);
      }
      
      return thisYearBday <= nextMonth;
    }).sort((a, b) => {
      const bdayA = new Date(a.date);
      const bdayB = new Date(b.date);
      const nextA = new Date(today.getFullYear(), bdayA.getMonth(), bdayA.getDate());
      const nextB = new Date(today.getFullYear(), bdayB.getMonth(), bdayB.getDate());
      if (nextA < today) nextA.setFullYear(today.getFullYear() + 1);
      if (nextB < today) nextB.setFullYear(today.getFullYear() + 1);
      return nextA.getTime() - nextB.getTime();
    });

    res.json(upcoming);
  } catch (error) {
    console.error('Error fetching upcoming birthdays:', error);
    res.status(500).json({ error: 'Failed to fetch upcoming birthdays' });
  }
});

export default router;
