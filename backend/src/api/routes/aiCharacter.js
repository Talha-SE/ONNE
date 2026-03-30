import { Router } from 'express';
import { EmbedBuilder, ChannelType, PermissionFlagsBits } from 'discord.js';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { AICharacterService } from '../../services/AICharacterService.js';
import { getClient } from '../../bot/index.js';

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
          'Quick start:',
          '1. Ask a question in allowed channels.',
          `2. Interaction mode: **${interactionLabel}**.`,
          `3. ${getUsageLine(settings, client.user.id)}`,
          '',
          `Mode profile: **${settings.useCase}** • Tone: **${settings.tone}**`,
        ].join('\n')
      )
      .setFooter({ text: 'Tip: You can fine-tune personality and channels from Dashboard → AI Character.' })
      .setTimestamp(new Date());

    await channel.send({ embeds: [embed] }).catch(() => null);
  } catch (error) {
    console.error('Failed to send AI Character enabled guide:', error);
  }
}

router.get('/:guildId', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const settings = await AICharacterService.getSettings(guildId);
    res.json(settings);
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
