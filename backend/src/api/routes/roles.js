import { Router } from 'express';
import { RoleRule } from '../../models/RoleRule.js';
import { getClient } from '../../bot/index.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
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

// Create a Reaction Role panel (posts a clean embed or attaches to an existing message) and bulk-inserts rules
router.post('/:guildId/reaction-panel', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const {
      mode = 'post_new',
      channelId,
      messageId: existingMessageId,
      title = 'Choose Your Roles',
      description = 'React below to assign or remove a role.',
      exclusive = false,
      pairs = [],
    } = req.body;

    if (!channelId) {
      return res.status(400).json({ error: 'Channel is required' });
    }

    const validPairs = Array.isArray(pairs)
      ? pairs.filter((p) => p?.emoji?.trim() && p?.roleId?.trim())
      : [];

    if (validPairs.length === 0) {
      return res.status(400).json({ error: 'At least one emoji-role pair is required' });
    }

    const client = getClient();
    const guild = client.guilds.cache.get(guildId);
    if (!guild) {
      return res.status(404).json({ error: 'Bot is not in this server' });
    }

    const channel = guild.channels.cache.get(channelId);
    if (!channel || !channel.isTextBased()) {
      return res.status(400).json({ error: 'Selected channel is not a valid text channel' });
    }

    let targetMessage = null;

    if (mode === 'existing_message') {
      if (!existingMessageId) {
        return res.status(400).json({ error: 'Message ID is required when attaching to an existing message' });
      }
      targetMessage = await channel.messages.fetch(existingMessageId.trim()).catch(() => null);
      if (!targetMessage) {
        return res.status(404).json({ error: 'Could not find that message in the selected channel' });
      }
    } else {
      const lines = validPairs.map((p) => `${p.emoji.trim()}  —  <@&${p.roleId.trim()}>`);
      const embed = new EmbedBuilder()
        .setTitle(String(title || 'Choose Your Roles').slice(0, 256))
        .setDescription(`${String(description || '').trim()}\n\n${lines.join('\n')}`.trim())
        .setColor(0xec4899)
        .setFooter({
          text: exclusive
            ? 'Single-choice • Reacting swaps your previous role'
            : 'Multi-choice • React to add, un-react to remove',
        });

      targetMessage = await channel.send({ embeds: [embed] });
    }

    // Add reactions sequentially so Discord displays them in the exact order configured
    for (const pair of validPairs) {
      await targetMessage.react(pair.emoji.trim()).catch((err) => {
        console.warn(`Failed to react with ${pair.emoji} on ${targetMessage.id}:`, err.message);
      });
    }

    const docs = validPairs.map((pair, idx) => ({
      guildId,
      name: `Reaction ${pair.emoji.trim()}`,
      roleId: pair.roleId.trim(),
      type: 'workflow',
      priority: validPairs.length - idx,
      requirements: {
        workflowType: 'reaction',
        channelId,
        messageId: targetMessage.id,
        emoji: pair.emoji.trim(),
        exclusive: Boolean(exclusive),
      },
      temporary: false,
      durationDays: 0,
    }));

    const createdRules = await RoleRule.insertMany(docs);

    res.status(201).json({
      messageId: targetMessage.id,
      channelId,
      rules: createdRules,
    });
  } catch (error) {
    console.error('Error creating reaction role panel:', error);
    res.status(500).json({ error: error.message || 'Failed to create reaction role panel' });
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
