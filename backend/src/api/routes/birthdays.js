import { Router } from 'express';
import { Birthday } from '../../models/Birthday.js';
import { getClient } from '../../bot/index.js';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('birthdays')];

// Get all birthdays for a guild
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const birthdays = await Birthday.find({ guildId }).sort({ date: 1 }).lean();
    res.json(birthdays);
  } catch (error) {
    console.error('Error fetching birthdays:', error);
    res.status(500).json({ error: 'Failed to fetch birthdays' });
  }
});

// Add or update a birthday
router.post('/:guildId', ...gate, async (req, res) => {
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
router.delete('/:guildId/:userId', ...gate, async (req, res) => {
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
router.get('/:guildId/upcoming', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(today.getDate() + 30);

    const birthdays = await Birthday.find({ guildId }).lean();
    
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

// Send Birthday Collection Message
router.post('/:guildId/collection', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { channelId, embedTitle, embedDescription, buttonText } = req.body;

    if (!channelId) {
      return res.status(400).json({ error: 'Channel ID is required' });
    }

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });

    const channel = guild.channels.cache.get(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });

    const embed = new EmbedBuilder()
      .setTitle(embedTitle || '🎉 Share Your Birthday!')
      .setDescription(embedDescription || 'Click the button below to set your birthday so we can celebrate with you!')
      .setColor('#EC4899') // Pink-500
      .setTimestamp();

    const button = new ButtonBuilder()
      .setCustomId('birthday_set_btn')
      .setLabel(buttonText || 'Set Birthday 🎂')
      .setStyle(ButtonStyle.Primary);

    const row = new ActionRowBuilder().addComponents(button);

    await channel.send({ embeds: [embed], components: [row] });

    res.json({ success: true });
  } catch (error) {
    console.error('Error sending collection message:', error);
    res.status(500).json({ error: 'Failed to send collection message' });
  }
});

export default router;
