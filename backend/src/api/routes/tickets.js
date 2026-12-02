import { Router } from 'express';
import { TicketPanel } from '../../models/TicketPanel.js';
import { Ticket } from '../../models/Ticket.js';
import { getClient } from '../../bot/index.js';
import { ActionRowBuilder, ButtonBuilder, EmbedBuilder, ButtonStyle, ChannelType } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { requireFeature } from '../middleware/featureAccess.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' }), requireFeature('tickets')];

// Get all ticket panels for a guild
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const panels = await TicketPanel.find({ guildId }).sort({ createdAt: -1 }).lean();
    res.json(panels);
  } catch (error) {
    console.error('Error fetching ticket panels:', error);
    res.status(500).json({ error: 'Failed to fetch ticket panels' });
  }
});

// Get active tickets for a guild
router.get('/:guildId/active', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const tickets = await Ticket.find({ guildId, status: 'Open' }).sort({ createdAt: -1 }).lean();

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (!guild || tickets.length === 0) {
      return res.json(tickets);
    }

    const active = [];
    const staleIds = [];

    for (const t of tickets) {
      const ch = guild.channels.cache.get(t.channelId);
      if (ch) {
        active.push({ ...t, channelName: ch.name });
      } else {
        staleIds.push(t._id);
      }
    }

    if (staleIds.length > 0) {
      await Ticket.updateMany(
        { _id: { $in: staleIds } },
        { $set: { status: 'Closed', closedAt: new Date() } }
      ).catch(() => {});
    }

    res.json(active);
  } catch (error) {
    console.error('Error fetching active tickets:', error);
    res.status(500).json({ error: 'Failed to fetch active tickets' });
  }
});

// Force close a ticket from dashboard
router.post('/:guildId/close/:ticketId', ...gate, async (req, res) => {
  try {
    const { guildId, ticketId } = req.params;
    const ticket = await Ticket.findOne({ _id: ticketId, guildId });
    
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (ticket.status === 'Closed') {
      return res.status(400).json({ error: 'Ticket is already closed' });
    }

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      const channel =
        guild.channels.cache.get(ticket.channelId) ||
        (await guild.channels.fetch(ticket.channelId).catch(() => null));
      if (channel) {
        try {
          // Optionally DM a lightweight summary of recent messages without storing in MongoDB
          const recent = await channel.messages.fetch({ limit: 50 }).catch(() => null);
          if (recent && recent.size > 0) {
            const lines = [...recent.values()]
              .reverse()
              .filter(m => m.content || m.attachments.size > 0)
              .map(m => `[${new Date(m.createdTimestamp).toISOString()}] ${m.author.tag}: ${m.content || '[attachment]'}`);

            if (lines.length > 0) {
              const opener = await client.users.fetch(ticket.openerId).catch(() => null);
              if (opener) {
                await opener.send({
                  content: `Your ticket **${channel.name}** in **${guild.name}** has been closed by an admin via Dashboard.`,
                  files: [{
                    attachment: Buffer.from(lines.join('\n')),
                    name: `transcript-${channel.name}.txt`,
                  }],
                }).catch(() => {});
              }
            }
          }

          await channel.delete().catch(() => {});
        } catch (err) {
          console.error('Error cleaning up discord ticket:', err);
        }
      }
    }

    ticket.status = 'Closed';
    ticket.closedAt = new Date();
    await ticket.save();

    res.json({ message: 'Ticket closed successfully' });

  } catch (error) {
    console.error('Error closing ticket:', error);
    res.status(500).json({ error: 'Failed to close ticket' });
  }
});

// Create a new ticket panel
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const {
      name,
      channelId,
      embedTitle,
      embedDescription,
      embedColor,
      buttonText,
      buttonEmoji,
      buttonStyle,
      supportRoleId,
      ticketCategory,
      namingScheme,
      welcomeMessage
    } = req.body;

    // Validate required fields
    if (!channelId || !name) {
      return res.status(400).json({ error: 'Name and Channel ID are required' });
    }

    // Get Discord Client and Guild
    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    // Get Channel (supports Text and Announcement channels)
    const channel =
      guild.channels.cache.get(channelId) ||
      (await guild.channels.fetch(channelId).catch(() => null));
    if (!channel || (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement)) {
      return res.status(400).json({ error: 'Invalid text channel' });
    }

    // Create Embed
    const embed = new EmbedBuilder()
      .setTitle(embedTitle || 'Open a Ticket')
      .setDescription(embedDescription || 'Click the button below to open a support ticket.')
      .setColor(embedColor || '#5865F2');

    const panel = new TicketPanel({
      guildId,
      name,
      channelId,
      embedTitle,
      embedDescription,
      embedColor,
      buttonText,
      buttonEmoji: buttonEmoji || '🎫',
      buttonStyle,
      supportRoleId,
      ticketCategory,
      namingScheme,
      welcomeMessage
    });

    const savedPanel = await panel.save();

    // Map string style to Enum
    let styleEnum = ButtonStyle.Primary;
    switch (buttonStyle) {
      case 'Secondary': styleEnum = ButtonStyle.Secondary; break;
      case 'Success': styleEnum = ButtonStyle.Success; break;
      case 'Danger': styleEnum = ButtonStyle.Danger; break;
    }

    const button = new ButtonBuilder()
      .setCustomId(`ticket_create_${savedPanel._id}`)
      .setLabel(buttonText || 'Open Ticket')
      .setStyle(styleEnum);

    if (buttonEmoji && buttonEmoji.trim()) {
      try {
        button.setEmoji(buttonEmoji.trim());
      } catch {
        // Ignore invalid emoji string
      }
    }

    const row = new ActionRowBuilder().addComponents(button);

    // Send Message to selected channel (rollback DB if Discord send fails)
    let message;
    try {
      message = await sendBrandedMessage(
        channel,
        {
          embeds: [embed],
          components: [row]
        },
        {
          guildId,
          useWebhook: false,
        }
      );
    } catch (sendErr) {
      try {
        message = await channel.send({ embeds: [embed], components: [row] });
      } catch (fallbackErr) {
        await TicketPanel.deleteOne({ _id: savedPanel._id }).catch(() => {});
        throw fallbackErr;
      }
    }

    // Update panel with messageId
    savedPanel.messageId = message.id;
    await savedPanel.save();

    res.status(201).json(savedPanel);

  } catch (error) {
    console.error('Error creating ticket panel:', error);
    res.status(500).json({ error: 'Failed to create ticket panel' });
  }
});

// Delete a ticket panel
router.delete('/:guildId/:panelId', ...gate, async (req, res) => {
  try {
    const { guildId, panelId } = req.params;
    const panel = await TicketPanel.findOne({ _id: panelId, guildId });

    if (!panel) {
      return res.status(404).json({ error: 'Ticket panel not found' });
    }

    // Try to delete the message from Discord
    try {
      const client = getClient();
      const guild = client.guilds.cache.get(guildId);
      if (guild) {
        const channel = guild.channels.cache.get(panel.channelId);
        if (channel) {
          const message = await channel.messages.fetch(panel.messageId).catch(() => null);
          if (message) {
            await message.delete();
          }
        }
      }
    } catch (discordError) {
      console.error('Error deleting discord message:', discordError);
      // Continue to delete from DB even if Discord deletion fails
    }

    await TicketPanel.deleteOne({ _id: panelId });
    res.json({ message: 'Ticket panel deleted successfully' });

  } catch (error) {
    console.error('Error deleting ticket panel:', error);
    res.status(500).json({ error: 'Failed to delete ticket panel' });
  }
});

export default router;
