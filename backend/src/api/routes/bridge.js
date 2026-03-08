import express from 'express';
import bridgeService from '../../services/BridgeService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get Profile status
router.get('/profile/:guildId', authenticateToken, async (req, res) => {
  try {
    const profile = await bridgeService.getProfile(req.params.guildId);
    res.json({ optedIn: !!profile, profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Opt-In
router.post('/opt-in', authenticateToken, async (req, res) => {
  try {
    const { guildId, guildName, category, audienceSize, safetySettings } = req.body;
    const profile = await bridgeService.optIn(guildId, guildName, {
      category,
      audienceSize,
      safetySettings
    });
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create Event
router.post('/events', authenticateToken, async (req, res) => {
  try {
    const { guildId, guildName, ...eventData } = req.body;
    const event = await bridgeService.createEvent(guildId, guildName, eventData);
    res.json(event);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Events
router.get('/events', authenticateToken, async (req, res) => {
  try {
    const { guildId, category } = req.query;
    const events = await bridgeService.getEvents(guildId, { category });
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Matches (Smart Matching)
router.get('/matches', authenticateToken, async (req, res) => {
  try {
    const { guildId, category } = req.query;
    const matches = await bridgeService.findMatches(guildId, category);
    res.json(matches);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
