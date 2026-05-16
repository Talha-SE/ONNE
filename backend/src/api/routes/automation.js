import { Router } from 'express';
import { AutoTask } from '../../models/AutoTask.js';
import { getClient } from '../../bot/index.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';
import cron from 'node-cron';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('automation')];

router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const tasks = await AutoTask.find({ guildId }).sort({ createdAt: -1 }).lean();
    res.json({ tasks });
  } catch (error) {
    console.error('Error fetching auto tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const { name, channelId, messageContent, cronExpression, enabled, timezone } = req.body;

    if (!name?.trim()) return res.status(400).json({ error: 'Task name is required' });
    if (!channelId) return res.status(400).json({ error: 'Channel is required' });
    if (!messageContent?.trim()) return res.status(400).json({ error: 'Message content is required' });
    if (!cronExpression?.trim()) return res.status(400).json({ error: 'Cron expression is required' });

    if (!cron.validate(cronExpression)) {
      return res.status(400).json({ error: 'Invalid cron expression' });
    }

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return res.status(404).json({ error: 'Guild not found in bot cache' });

    const channel = guild.channels.cache.get(channelId);
    if (!channel) return res.status(400).json({ error: 'Channel not found in this server' });

    const task = await AutoTask.create({
      guildId,
      name: name.trim(),
      channelId,
      messageContent: messageContent.trim(),
      cronExpression: cronExpression.trim(),
      enabled: enabled !== false,
      timezone: timezone || 'UTC',
      createdBy: req.user?.id || null,
    });

    res.status(201).json({ task });
  } catch (error) {
    console.error('Error creating auto task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

router.get('/:guildId/:taskId', ...gate, async (req, res) => {
  try {
    const { guildId, taskId } = req.params;
    const task = await AutoTask.findOne({ _id: taskId, guildId }).lean();
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ task });
  } catch (error) {
    console.error('Error fetching auto task:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

router.put('/:guildId/:taskId', ...gate, async (req, res) => {
  try {
    const { guildId, taskId } = req.params;
    const { name, channelId, messageContent, cronExpression, enabled, timezone } = req.body;

    const existing = await AutoTask.findOne({ _id: taskId, guildId });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    if (name !== undefined && !name?.trim()) return res.status(400).json({ error: 'Task name cannot be empty' });

    if (cronExpression && !cron.validate(cronExpression)) {
      return res.status(400).json({ error: 'Invalid cron expression' });
    }

    if (channelId) {
      const client = getClient();
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return res.status(404).json({ error: 'Guild not found in bot cache' });
      const channel = guild.channels.cache.get(channelId);
      if (!channel) return res.status(400).json({ error: 'Channel not found in this server' });
      existing.channelId = channelId;
    }

    if (name !== undefined) existing.name = name.trim();
    if (messageContent !== undefined) existing.messageContent = messageContent.trim();
    if (cronExpression !== undefined) existing.cronExpression = cronExpression.trim();
    if (enabled !== undefined) existing.enabled = enabled;
    if (timezone !== undefined) existing.timezone = timezone;

    await existing.save();
    res.json({ task: existing.toObject() });
  } catch (error) {
    console.error('Error updating auto task:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

router.delete('/:guildId/:taskId', ...gate, async (req, res) => {
  try {
    const { guildId, taskId } = req.params;
    const task = await AutoTask.findOneAndDelete({ _id: taskId, guildId });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (error) {
    console.error('Error deleting auto task:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

router.patch('/:guildId/:taskId/toggle', ...gate, async (req, res) => {
  try {
    const { guildId, taskId } = req.params;
    const task = await AutoTask.findOne({ _id: taskId, guildId });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    task.enabled = !task.enabled;
    await task.save();
    res.json({ task: task.toObject() });
  } catch (error) {
    console.error('Error toggling auto task:', error);
    res.status(500).json({ error: 'Failed to toggle task' });
  }
});

router.post('/:guildId/:taskId/test', ...gate, async (req, res) => {
  try {
    const { guildId, taskId } = req.params;
    const task = await AutoTask.findOne({ _id: taskId, guildId });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return res.status(404).json({ error: 'Guild not found in bot cache' });

    const channel = guild.channels.cache.get(task.channelId);
    if (!channel) return res.status(400).json({ error: 'Channel not found' });

    await channel.send(task.messageContent);

    res.json({ message: 'Test message sent successfully' });
  } catch (error) {
    console.error('Error testing auto task:', error);
    res.status(500).json({ error: 'Failed to send test message. Check bot permissions.' });
  }
});

export default router;
