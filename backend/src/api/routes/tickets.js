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
    res.json(tickets);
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
      const channel = guild.channels.cache.get(ticket.channelId);
      if (channel) {
        // Trigger the close logic via deletion or simulating the event
        // Ideally, we reuse the close logic. For now, we'll just delete the channel and update DB.
        // But we want the transcript! 
        // We can't easily reuse the interaction logic here without refactoring.
        // Let's just do a basic close: Update DB, Delete Channel.
        // Transcript might be missed if we don't fetch messages here.
        
        try {
           // Fetch messages for transcript (Simplified version)
           let messages = await channel.messages.fetch({ limit: 100 });
           messages = messages.reverse();
           
           const transcriptData = messages.map(m => ({
            authorId: m.author.id,
            authorTag: m.author.tag,
            content: m.content,
            timestamp: m.createdTimestamp,
            embeds: m.embeds,
            attachments: m.attachments.map(a => a.url)
          }));

          ticket.transcript = transcriptData;
          
          // Try to DM user
          try {
            const opener = await client.users.fetch(ticket.openerId);
            if (opener) {
              await opener.send({ 
                content: `Your ticket **${channel.name}** in **${guild.name}** has been closed by an admin via Dashboard.`,
                files: [{
                  attachment: Buffer.from(messages.map(m => `[${new Date(m.createdTimestamp).toLocaleString()}] ${m.author.tag}: ${m.content}`).join('\n')),
                  name: `transcript-${channel.name}.txt`
                }]
              });
            }
          } catch (e) {}

          await channel.delete();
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

    // Get Channel
    const channel = guild.channels.cache.get(channelId);
    if (!channel || channel.type !== ChannelType.GuildText) {
      return res.status(400).json({ error: 'Invalid text channel' });
    }

    // Create Embed
    const embed = new EmbedBuilder()
      .setTitle(embedTitle || 'Open a Ticket')
      .setDescription(embedDescription || 'Click the button below to open a support ticket.')
      .setColor(embedColor || '#5865F2');

    // Create Button
    // We'll generate a temporary ID, but we will save the panel first to get the _id
    // Actually, we need the _id for the customId: `ticket_create_${panel._id}`
    
    // So save to DB first (without messageId)
    const panel = new TicketPanel({
      guildId,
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

    if (buttonEmoji) {
      button.setEmoji(buttonEmoji);
    }

    const row = new ActionRowBuilder().addComponents(button);

    // Send Message
    const message = await sendBrandedMessage(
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
