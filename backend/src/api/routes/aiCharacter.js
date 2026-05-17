import { Router } from 'express';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ChannelType, PermissionFlagsBits } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { AICharacterService } from '../../services/AICharacterService.js';
import { getClient } from '../../bot/index.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { getPlanMeta, canConsumeAIMessage } from '../../services/planService.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

function getUsageLine(settings, clientUserId) {
  const mentionExample = `<@${clientUserId}> can you help me?`;
  const replyExample = 'Reply to an AI Character message to continue the conversation.';
  const prefixExample = `${settings.prefix || '!ai'} help me set up tickets`;

  switch (settings.interactionMode) {
    case 'mention_only':
      return `Use mentions only: ${mentionExample}`;
    case 'reply_only':
      return replyExample;
    case 'prefix':
      return `Use prefix commands: ${prefixExample}`;
    case 'all':
      return `You can use mention, reply, or prefix. Example: ${prefixExample}`;
    default:
      return `Use mention or reply. Example: ${mentionExample}`;
  }
}

function getUsageSteps(settings, clientUserId) {
  const mentionExample = `<@${clientUserId}> summarize today's updates`;
  const prefixKey = settings.prefix || '!ai';
  const prefixExample = `${prefixKey} hey`;

  const lines = [
    `1. Mention: tag the bot, like ${mentionExample}`,
    '2. Reply: reply directly to the bot message.',
    `3. Prefix: use ${prefixKey} first, then type your message, like ${prefixExample}`,
  ];

  if (settings.interactionMode === 'mention_only') {
    return lines.slice(0, 1).join('\n');
  }
  if (settings.interactionMode === 'reply_only') {
    return lines.slice(1, 2).join('\n');
  }
  if (settings.interactionMode === 'prefix') {
    return lines.slice(2, 3).join('\n');
  }
  if (settings.interactionMode === 'mention_or_reply') {
    return lines.slice(0, 2).join('\n');
  }

  return lines.join('\n');
}

function getScopeText(settings) {
  if (settings.channelScope === 'selected') {
    const count = Array.isArray(settings.channels) ? settings.channels.length : 0;
    return `Selected channels only (${count} configured).`;
  }
  return 'All accessible text channels.';
}

function canSendInChannel(channel, botUserId) {
  if (!channel || !channel.isTextBased()) return false;
  if (channel.type === ChannelType.GuildForum || channel.type === ChannelType.GuildCategory) return false;
  const perms = channel.permissionsFor?.(botUserId);
  return perms?.has(PermissionFlagsBits.ViewChannel) && perms?.has(PermissionFlagsBits.SendMessages);
}

async function resolveGuideChannel(guild, settings, botUserId) {
  const preferredIds = [];
  if (settings.channelScope === 'selected' && Array.isArray(settings.channels)) {
    preferredIds.push(...settings.channels);
  }
  if (guild.systemChannelId) preferredIds.push(guild.systemChannelId);
  if (guild.rulesChannelId) preferredIds.push(guild.rulesChannelId);
  if (guild.publicUpdatesChannelId) preferredIds.push(guild.publicUpdatesChannelId);

  for (const id of preferredIds) {
    const ch = guild.channels.cache.get(id) || await guild.channels.fetch(id).catch(() => null);
    if (canSendInChannel(ch, botUserId)) return ch;
  }

  const fallback = guild.channels.cache
    .filter((ch) => canSendInChannel(ch, botUserId))
    .sort((a, b) => (a.rawPosition ?? 0) - (b.rawPosition ?? 0))
    .first();

  return fallback || null;
}

async function sendEnabledGuide(guildId, settings) {
  try {
    const client = getClient();
    const guild = client?.guilds?.cache?.get(guildId) || await client?.guilds?.fetch(guildId).catch(() => null);
    if (!guild || !client?.user?.id) return;

    const channel = await resolveGuideChannel(guild, settings, client.user.id);
    if (!channel) return;

    const interactionLabel =
      settings.interactionMode === 'all'
        ? 'Mention + Reply + Prefix'
        : settings.interactionMode === 'mention_or_reply'
          ? 'Mention or Reply'
          : settings.interactionMode === 'mention_only'
            ? 'Mention Only'
            : settings.interactionMode === 'reply_only'
              ? 'Reply Only'
              : 'Prefix';

    const embed = new EmbedBuilder()
      .setColor(0x22d3ee)
      .setTitle('AI Character is now active')
      .setDescription(
        [
          `**${settings.characterName}** is now enabled for this server.`,
          '',
          'How to use it:',
          getUsageSteps(settings, client.user.id),
          '',
          'Quick example: tag the bot, reply to it, or use the prefix command depending on your mode.',
        ].join('\n')
      )
      .addFields(
        {
          name: 'Interaction Mode',
          value: interactionLabel,
          inline: true,
        },
        {
          name: 'Where It Works',
          value: getScopeText(settings),
          inline: true,
        },
        {
          name: 'Behavior Profile',
          value: `Role: ${settings.useCase}\nTone: ${settings.tone}`,
          inline: true,
        },
      )
      .setFooter({ text: 'Admins can fine-tune settings in Dashboard > AI Character.' })
      .setTimestamp(new Date());

    const buttonRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`ai_character_tutorial_${guildId}_public_start`)
        .setLabel('Tutorial')
        .setStyle(ButtonStyle.Secondary)
    );

    await sendBrandedMessage(
      channel,
      { embeds: [embed], components: [buttonRow] },
      {
        guildId,
        useWebhook: false,
      }
    ).catch(() => null);
  } catch (error) {
    console.error('Failed to send AI Character enabled guide:', error);
  }
}

router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const settings = await AICharacterService.getSettings(guildId);

    let planMeta = null;
    let quota = null;
    try {
      const guildSettings = await GuildSettings.findOne({ guildId }).lean();
      if (guildSettings) {
        planMeta = getPlanMeta(guildSettings);
        quota = canConsumeAIMessage(guildSettings, 0);
      }
    } catch (e) {
      console.error('Failed to load plan meta for AI character:', e);
    }

    res.json({
      ...settings,
      planMeta,
      quota,
    });
  } catch (error) {
    console.error('Error fetching AI character settings:', error);
    res.status(500).json({ error: 'Failed to fetch AI character settings' });
  }
});

router.post('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const previous = await AICharacterService.getSettings(guildId);
    const settings = await AICharacterService.saveSettings(guildId, req.body || {});

    if (!previous?.enabled && settings?.enabled) {
      sendEnabledGuide(guildId, settings);
    }

    res.json(settings);
  } catch (error) {
    console.error('Error updating AI character settings:', error);
    res.status(500).json({ error: 'Failed to save AI character settings' });
  }
});

export default router;
