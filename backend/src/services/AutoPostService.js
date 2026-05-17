import Mistral from '@mistralai/mistralai';
import { EmbedBuilder } from 'discord.js';
import { config } from '../config/config.js';
import { AutoTask } from '../models/AutoTask.js';
import { sendBrandedMessage } from './brandingMessenger.js';
import { GuildSettings } from '../models/GuildSettings.js';
import { getFeatureAccess } from './planService.js';

const mistral = config.mistral.apiKey ? new Mistral(config.mistral.apiKey) : null;

const TONE_INSTRUCTIONS = {
  casual: 'Keep it relaxed, conversational, and friendly. Use natural language like talking to friends.',
  professional: 'Maintain a polished, respectful tone. Be clear and well-structured.',
  fun: 'Be energetic, playful, and entertaining. Use humor and excitement naturally.',
  educational: 'Be informative and helpful. Explain concepts clearly and encourage learning.',
  engaging: 'Be thought-provoking and interactive. Ask questions and encourage participation.',
};

function buildPostPrompt(task) {
  const ai = task.aiConfig || {};
  const toneInstr = TONE_INSTRUCTIONS[ai.tone] || TONE_INSTRUCTIONS.casual;
  const targetRole = ai.targetRoleId ? `<@&${ai.targetRoleId}>` : '';

  return [
    `You are an AI community engagement assistant for a Discord server.`,
    `Your job is to generate a message that engages the community and sparks conversation.`,
    ``,
    `## Guidelines`,
    `- Keep your message concise (under 300 words, ideally 2-4 short paragraphs)`,
    `- Be natural and human-like — avoid sounding like a robot`,
    `- Don't use emojis excessively (1-2 max if at all)`,
    `- ${toneInstr}`,
    `- Don't use markdown headings or complex formatting`,
    `- Write in a way that encourages replies and discussion`,
    ``,
    ai.topic ? `## Topic\nFocus on this topic: ${ai.topic}` : '',
    ai.contextDetails ? `## Server Context\n${ai.contextDetails}` : '',
    targetRole ? `\n## Target Audience\nThis message is directed at: ${targetRole}` : '',
    ``,
    `## Message`,
  ].filter(Boolean).join('\n');
}

function buildReplyPrompt(task, originalMessage, conversationHistory) {
  const ai = task.aiConfig || {};
  const toneInstr = TONE_INSTRUCTIONS[ai.tone] || TONE_INSTRUCTIONS.casual;
  const maxLen = ai.maxResponseLength || 300;

  return [
    `You are an AI community assistant having a conversation in a Discord server.`,
    `You previously posted this message:`,
    `---`,
    originalMessage,
    `---`,
    ``,
    conversationHistory.length > 0 ? [
      `## Conversation so far`,
      ...conversationHistory.map(m =>
        `${m.authorId === m.botId ? 'You' : 'Member'}: ${m.content}`
      ),
    ].join('\n') : '',
    ``,
    `## Guidelines`,
    `- Keep your reply concise (1-3 sentences, under ${maxLen} characters)`,
    `- Be natural and human-like — like a real person chatting`,
    `- Don't be overly formal or robotic`,
    `- Stay on topic and be relevant to the conversation`,
    `- Don't repeat yourself or the original message`,
    `- Don't use excessive formatting or emojis`,
    `- ${toneInstr}`,
    ``,
    `## Your reply`,
  ].filter(Boolean).join('\n');
}

export const AutoPostService = {

  async generatePostContent(task) {
    if (!mistral) return null;

    try {
      const systemMsg = buildPostPrompt(task);

      const response = await mistral.chat({
        model: 'mistral-small-latest',
        temperature: task.aiConfig?.tone === 'fun' ? 0.8 :
                     task.aiConfig?.tone === 'educational' ? 0.4 :
                     task.aiConfig?.tone === 'professional' ? 0.5 : 0.7,
        messages: [
          { role: 'system', content: systemMsg },
          { role: 'user', content: 'Generate the message now.' },
        ],
      });

      let text = response?.choices?.[0]?.message?.content;
      if (!text || typeof text !== 'string') return null;

      if (typeof text === 'object' && text.content) {
        text = text.content;
      }

      text = text.trim();
      if (!text) return null;

      if (text.length > 1900) {
        text = text.slice(0, 1897).trim() + '...';
      }

      return text;
    } catch (error) {
      console.error('[AutoPost] Content generation failed:', error);
      return null;
    }
  },

  async handleReply(message, task) {
    if (!mistral || !task.aiConfig?.replyEnabled) return false;
    if (!task.aiConfig) return false;

    try {
      const referencedMsg = await message.channel.messages.fetch(message.reference.messageId);
      const originalContent = referencedMsg.content || '[Embedded content]';

      const conversationHistory = [];
      let cursor = referencedMsg;
      while (cursor.reference?.messageId && conversationHistory.length < 6) {
        try {
          const prev = await message.channel.messages.fetch(cursor.reference.messageId);
          if (prev.author.id === message.client.user.id || prev.author.id === message.author.id) {
            conversationHistory.unshift({
              authorId: prev.author.id,
              botId: message.client.user.id,
              content: prev.content || '[Embedded content]',
            });
          }
          cursor = prev;
        } catch {
          break;
        }
      }

      const replyPrompt = buildReplyPrompt(task, originalContent, conversationHistory);
      const userText = message.content.replace(/<@!?\d+>/g, '').trim() || '[interaction]';

      const response = await mistral.chat({
        model: 'mistral-small-latest',
        temperature: 0.65,
        messages: [
          { role: 'system', content: replyPrompt },
          ...conversationHistory.map(m => ({
            role: m.authorId === message.client.user.id ? 'assistant' : 'user',
            content: m.content,
          })),
          { role: 'user', content: userText },
        ],
      });

      let text = response?.choices?.[0]?.message?.content;
      if (!text) return false;

      if (typeof text === 'object' && text.content) {
        text = text.content;
      }

      text = text.trim();
      if (!text) return false;

      const maxLen = task.aiConfig?.maxResponseLength || 300;
      if (text.length > maxLen) {
        text = text.slice(0, maxLen - 3).trim() + '...';
      }

      const embed = new EmbedBuilder()
        .setColor(0x22d3ee)
        .setDescription(text)
        .setTimestamp(new Date())
        .setFooter({ text: 'Auto Post · reply to continue' });

      await sendBrandedMessage(
        message.channel,
        {
          embeds: [embed],
          allowedMentions: { repliedUser: true },
          reply: {
            messageReference: message.id,
            failIfNotExists: false,
          },
        },
        {
          guildId: message.guild.id,
          useWebhook: false,
        }
      );

      await AutoTask.updateOne(
        { _id: task._id },
        {
          $inc: { replyCount: 1 },
          $set: { lastReplyAt: new Date() },
        }
      );

      return true;
    } catch (error) {
      console.error('[AutoPost] Reply handling failed:', error);
      return false;
    }
  },

  async handleAutoReply(message) {
    if (!mistral || message.author.bot || !message.guild) return;
    if (!message.reference?.messageId) return;

    const guildSettings = await GuildSettings.findOne({ guildId: message.guild.id });
    if (!guildSettings) return;

    const access = getFeatureAccess(guildSettings, 'automation');
    if (!access.allowed) return;

    const isReplyToBot = await (async () => {
      try {
        const refMsg = await message.channel.messages.fetch(message.reference.messageId).catch(() => null);
        return refMsg?.author?.id === message.client.user.id;
      } catch {
        return false;
      }
    })();

    if (!isReplyToBot) return;

    const tasks = await AutoTask.find({
      guildId: message.guild.id,
      taskType: { $in: ['ai_post', 'ai_discussion'] },
      enabled: true,
      'aiConfig.replyEnabled': true,
    }).lean();

    for (const task of tasks) {
      const handled = await this.handleReply(message, task);
      if (handled) return;
    }
  },

};
