import { Router } from 'express';
import { PermissionFlagsBits } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import { getClient } from '../../bot/index.js';
import { PaymentIntent } from '../../models/PaymentIntent.js';
import { PATREON_MEMBERSHIP_URL } from '../../config/pricing.js';

const router = Router();

const isValidPlan = (planId) => ['free', 'starter', 'growth', 'pro'].includes(String(planId || '').toLowerCase());

router.post('/intent', authenticateToken, async (req, res) => {
  try {
    const {
      planId,
      planName,
      amount,
      billingCycle,
      patreonUrl,
      selectedServers,
    } = req.body || {};

    const normalizedPlan = String(planId || '').toLowerCase();
    if (!isValidPlan(normalizedPlan)) {
      return res.status(400).json({ error: 'Invalid plan selected' });
    }

    if (!Array.isArray(selectedServers) || selectedServers.length === 0) {
      return res.status(400).json({ error: 'At least one server must be selected' });
    }

    const uniqueByGuild = new Map();
    selectedServers.forEach((server) => {
      const guildId = String(server?.guildId || server?.id || '').trim();
      const name = String(server?.name || '').trim();
      const icon = server?.icon ? String(server.icon) : null;
      if (guildId && name) {
        uniqueByGuild.set(guildId, { guildId, name, icon });
      }
    });

    const normalizedServers = Array.from(uniqueByGuild.values());
    if (normalizedServers.length === 0) {
      return res.status(400).json({ error: 'No valid server selected' });
    }

    const client = getClient();
    if (!client) {
      return res.status(503).json({ error: 'Bot client not ready' });
    }

    const userGuildIds = new Set((req.user?.guilds || []).map((id) => String(id)));
    const invalidGuilds = [];

    for (const server of normalizedServers) {
      if (!userGuildIds.has(server.guildId)) {
        invalidGuilds.push(server.guildId);
        continue;
      }

      const guild = client.guilds.cache.get(server.guildId);
      if (!guild) {
        invalidGuilds.push(server.guildId);
        continue;
      }

      try {
        const member = await guild.members.fetch(req.user.id);
        const canManage =
          member?.permissions?.has(PermissionFlagsBits.ManageGuild) ||
          member?.permissions?.has(PermissionFlagsBits.Administrator);
        if (!canManage) {
          invalidGuilds.push(server.guildId);
        }
      } catch (err) {
        invalidGuilds.push(server.guildId);
      }
    }

    if (invalidGuilds.length > 0) {
      return res.status(403).json({
        error: 'You do not have access to one or more selected servers',
        invalidGuilds,
      });
    }

    const intent = await PaymentIntent.create({
      userId: req.user.id,
      username: req.user.username || `user_${req.user.id}`,
      planId: normalizedPlan,
      planName: String(planName || normalizedPlan).trim(),
      amount: Number(amount || 0),
      billingCycle: billingCycle === 'yearly' ? 'yearly' : 'monthly',
      patreonUrl: String(patreonUrl || PATREON_MEMBERSHIP_URL),
      selectedServers: normalizedServers,
      ipAddress: req.ip || null,
      userAgent: req.get('user-agent') || null,
      status: 'redirected',
    });

    res.json({
      success: true,
      intentId: intent._id,
      redirectUrl: intent.patreonUrl,
      createdAt: intent.createdAt,
    });
  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

export default router;
