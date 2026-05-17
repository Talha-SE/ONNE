import { Router } from 'express';
import { RoleRule } from '../../models/RoleRule.js';
import { getClient } from '../../bot/index.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

// Get role rules
router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const rules = await RoleRule.find({ guildId }).sort({ priority: -1 }).lean();
    res.json(rules);
  } catch (error) {
    console.error('Error fetching role rules:', error);
    res.status(500).json({ error: 'Failed to fetch role rules' });
  }
});

// Create role rule
router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const rule = new RoleRule({
      guildId,
      ...req.body
    });

    await rule.save();

    // Handle Workflow Setup (Reaction or Button)
    if (rule.type === 'workflow') {
      const { workflowType, channelId, messageId, emoji, buttonLabel } = rule.requirements;
      const client = getClient();
      const guild = client.guilds.cache.get(guildId);

      if (guild && channelId) {
        const channel = guild.channels.cache.get(channelId);
        
        if (channel && channel.isTextBased()) {
          // --- Reaction Role Setup ---
          if (workflowType === 'reaction' && messageId && emoji) {
            try {
              const message = await channel.messages.fetch(messageId).catch(() => null);
              if (message) {
                await message.react(emoji).catch(err => console.error('Failed to react:', err));
              }
            } catch (err) {
              console.error('Error setting up reaction role:', err);
            }
          }

          // --- Button Role Setup ---
          if (workflowType === 'button' && buttonLabel) {
             try {
               const row = new ActionRowBuilder()
                 .addComponents(
                   new ButtonBuilder()
                     .setCustomId(`role_btn_${rule._id}`)
                     .setLabel(buttonLabel)
                     .setStyle(ButtonStyle.Primary) // Default to Primary
                 );

               const sentMessage = await channel.send({
                 content: `Click the button below to get the **${rule.name}** role!`,
                 components: [row]
               });

               // Update rule with the message ID (optional, but good for tracking)
               rule.requirements.messageId = sentMessage.id;
               await rule.save();
             } catch (err) {
               console.error('Error setting up button role:', err);
             }
          }
        }
      }
    }

    res.status(201).json(rule);
  } catch (error) {
    console.error('Error creating role rule:', error);
    res.status(500).json({ error: 'Failed to create role rule' });
  }
});

// Update role rule
router.put('/:guildId/:id', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const rule = await RoleRule.findOneAndUpdate(
      { _id: id, guildId },
      req.body,
      { new: true }
    );

    if (!rule) {
      return res.status(404).json({ error: 'Role rule not found' });
    }

    res.json(rule);
  } catch (error) {
    console.error('Error updating role rule:', error);
    res.status(500).json({ error: 'Failed to update role rule' });
  }
});

// Delete role rule
router.delete('/:guildId/:id', ...gate, async (req, res) => {
  try {
    const { guildId, id } = req.params;
    const result = await RoleRule.deleteOne({ _id: id, guildId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Role rule not found' });
    }

    res.json({ message: 'Role rule deleted' });
  } catch (error) {
    console.error('Error deleting role rule:', error);
    res.status(500).json({ error: 'Failed to delete role rule' });
  }
});

export default router;
