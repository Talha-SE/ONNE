import { EmbedBuilder, time, TimestampStyles } from 'discord.js';
import { getGuildBranding, sendBrandedMessage } from './brandingMessenger.js';
import { ScheduledAnnouncement } from '../models/ScheduledAnnouncement.js';
import { formatInTimeZone, toZonedTime, fromZonedTime } from 'date-fns-tz';
import { addDays, addWeeks, addMonths, parseISO } from 'date-fns';
import cron from 'node-cron';
import { createRequire } from 'module';
// Mistral AI import - commented out since file doesn't exist
// import MistralAI from './mistralService.js';

const require = createRequire(import.meta.url);
let cronParser = null;

try {
  cronParser = require('cron-parser');
} catch {
  cronParser = null;
}

const MAX_SENT_MESSAGES = 500;
const RETRY_BACKOFF_MS = [60000, 300000, 900000]; // 1min, 5min, 15min

export const AnnouncementService = {

  /**
   * Replace template variables in content string
   */
  processTemplate(content, variables = {}, guild = null) {
    let processed = content;
    const now = new Date();

    const defaultVars = {
      '{{guild.name}}': guild?.name || 'Server',
      '{{guild.id}}': guild?.id || '',
      '{{current_date}}': now.toLocaleDateString(),
      '{{current_time}}': now.toLocaleTimeString(),
      '{{timestamp}}': Math.floor(now.getTime() / 1000),
      '{{discord_timestamp}}': time(now, TimestampStyles.ShortDateTime),
    };

    const allVars = { ...defaultVars, ...variables };
    for (const [key, value] of Object.entries(allVars)) {
      processed = processed.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
    }
    return processed;
  },

  /**
   * Calculate next run using proper timezone handling
   */
  calculateNextRun(currentScheduledFor, interval, timezone = 'UTC', cronExpression = null) {
    if (interval === 'custom' && cronExpression) {
      return this.calculateNextCronRun(cronExpression, timezone, currentScheduledFor);
    }

    const zonedDate = toZonedTime(currentScheduledFor, timezone);
    let nextZoned;

    switch (interval) {
      case 'daily':
        nextZoned = addDays(zonedDate, 1);
        break;
      case 'weekly':
        nextZoned = addWeeks(zonedDate, 1);
        break;
      case 'monthly': {
        nextZoned = addMonths(zonedDate, 1);
        break;
      }
      default:
        return null;
    }

    return fromZonedTime(nextZoned, timezone);
  },

  /**
   * Calculate next run from cron expression
   */
  calculateNextCronRun(cronExpression, timezone = 'UTC', fromDate = new Date()) {
    if (!cron.validate(cronExpression)) return null;

    if (!cronParser) {
      console.warn('cron-parser is unavailable, skipping cron next-run calculation');
      return null;
    }

    try {
      const parseExpression = cronParser.parseExpression || cronParser.default?.parseExpression;
      if (typeof parseExpression !== 'function') {
        return null;
      }

      const interval = parseExpression(cronExpression, {
        currentDate: fromDate,
        tz: timezone,
      });
      const next = interval.next();
      const nextDate = typeof next?.toDate === 'function' ? next.toDate() : new Date(next);
      return Number.isFinite(nextDate.getTime()) ? nextDate : null;
    } catch (error) {
      console.error('Failed to calculate next cron run:', error.message);
      return null;
    }
  },

  /**
   * Send announcement with retry logic and rate limit handling
   */
  async sendAnnouncement(client, announcement, isRetry = false) {
    try {
      const guild = client.guilds.cache.get(announcement.guildId);
      if (!guild) {
        this.logAudit(announcement, 'send_failed', 'Guild not found', 'failed');
        return this.handleFailure(announcement, 'Guild not found');
      }

      const content = this.processTemplate(
        announcement.content || '',
        announcement.variables?.toObject?.() || announcement.variables || {},
        guild
      );

      const mentionPrefix = (announcement.mentions && announcement.mentions.length > 0)
        ? announcement.mentions.map((id) => {
            if (id.startsWith('@')) return id;
            return `<@&${id}>`;
          }).join(' ')
        : '';

      const embedData = announcement.embed || {};
      const useEmbed = embedData.title || embedData.description || embedData.image || embedData.footer || embedData.color;

      const payload = {};

      if (useEmbed) {
        const embedBuilder = new EmbedBuilder();
        if (embedData.title) embedBuilder.setTitle(this.processTemplate(embedData.title, announcement.variables?.toObject?.() || {}, guild));
        const description = this.processTemplate(embedData.description || content, announcement.variables?.toObject?.() || {}, guild);
        if (description) embedBuilder.setDescription(description);
        if (embedData.color) embedBuilder.setColor(embedData.color);
        if (embedData.image) embedBuilder.setImage(embedData.image);
        if (embedData.thumbnail) embedBuilder.setThumbnail(embedData.thumbnail);
        if (embedData.footer) embedBuilder.setFooter({ text: this.processTemplate(embedData.footer, announcement.variables?.toObject?.() || {}, guild) });
        if (embedData.author?.name) {
          embedBuilder.setAuthor({
            name: embedData.author.name,
            iconURL: embedData.author.iconURL,
            url: embedData.author.url,
          });
        }
        if (embedData.fields?.length) {
          embedBuilder.addFields(embedData.fields.map(f => ({
            name: this.processTemplate(f.name, announcement.variables?.toObject?.() || {}, guild),
            value: this.processTemplate(f.value, announcement.variables?.toObject?.() || {}, guild),
            inline: f.inline,
          })));
        }
        payload.embeds = [embedBuilder];
        if (mentionPrefix) payload.content = mentionPrefix;
      } else {
        payload.content = mentionPrefix
          ? `${mentionPrefix}${content ? `\n${content}` : ''}`
          : content;
      }

      if (!announcement.engagementStats) {
        announcement.engagementStats = { views: 0, clicks: 0, reactions: 0, replies: 0, uniqueViewers: 0 };
      }

      const branding = await getGuildBranding(announcement.guildId);
      const sentMessages = [];

      const sendPromises = announcement.channelIds.map(async (channelId) => {
        const channel = guild.channels.cache.get(channelId);
        if (!channel || !channel.isTextBased()) return false;

        try {
          const msg = await sendBrandedMessage(
            channel,
            payload,
            {
              guildId: announcement.guildId,
              settings: { branding },
              useWebhook: true,
            }
          );

          sentMessages.push({
            channelId,
            messageId: msg.id,
            reactions: 0,
            sentAt: new Date(),
            engagement: { views: 0, clicks: 0, reactions: 0, replies: 0 },
          });

          if (announcement.crossPost && channel.type === 5) {
            try {
              await msg.crosspost();
            } catch (err) {
              console.warn(`Failed to crosspost in ${channelId}:`, err.message);
            }
          }
          return true;
        } catch (err) {
          if (err.code === 429) {
            console.warn(`Rate limited for channel ${channelId}, will retry`);
            return 'rate_limited';
          }
          console.error(`Failed to send to channel ${channelId}:`, err.message);
          return false;
        }
      });

      const results = await Promise.all(sendPromises);
      const rateLimited = results.includes('rate_limited');

      if (!Array.isArray(announcement.sentMessages)) {
        announcement.sentMessages = [];
      }
      announcement.sentMessages.push(...sentMessages);

      if (announcement.sentMessages.length > MAX_SENT_MESSAGES) {
        announcement.sentMessages = announcement.sentMessages.slice(-MAX_SENT_MESSAGES);
      }

      if (rateLimited && !isRetry) {
        return this.scheduleRetry(announcement, 'Rate limited');
      }

      if (results.some(r => r === true)) {
        announcement.retryConfig.retryCount = 0;
        this.logAudit(announcement, 'sent', { channels: sentMessages.length }, 'sent');
        return true;
      }

      return this.handleFailure(announcement, 'No messages sent successfully');

    } catch (error) {
      console.error(`Error sending announcement ${announcement._id}:`, error);
      return this.handleFailure(announcement, error.message);
    }
  },

  /**
   * Handle failure with retry logic
   */
  async handleFailure(announcement, errorMsg) {
    const retryConfig = announcement.retryConfig || { maxRetries: 3, retryCount: 0, retryDelayMs: 60000 };
    announcement.retryConfig.retryCount = (retryConfig.retryCount || 0) + 1;
    announcement.retryConfig.lastRetryAt = new Date();

    if (announcement.retryConfig.retryCount <= retryConfig.maxRetries) {
      const delayMs = RETRY_BACKOFF_MS[Math.min(announcement.retryConfig.retryCount - 1, RETRY_BACKOFF_MS.length - 1)];
      announcement.scheduledFor = new Date(Date.now() + delayMs);
      this.logAudit(announcement, 'retry_scheduled', { error: errorMsg, attempt: announcement.retryConfig.retryCount, delayMs }, 'pending');
      await announcement.save();
      return false;
    }

    announcement.status = 'failed';
    this.logAudit(announcement, 'failed_permanently', { error: errorMsg, attempts: announcement.retryConfig.retryCount }, 'failed');
    await announcement.save();
    return false;
  },

  /**
   * Schedule retry with exponential backoff
   */
  async scheduleRetry(announcement, reason) {
    const retryConfig = announcement.retryConfig || { maxRetries: 3, retryCount: 0, retryDelayMs: 60000 };
    announcement.retryConfig.retryCount = (retryConfig.retryCount || 0) + 1;
    announcement.retryConfig.lastRetryAt = new Date();

    if (announcement.retryConfig.retryCount <= retryConfig.maxRetries) {
      const delayMs = RETRY_BACKOFF_MS[Math.min(announcement.retryConfig.retryCount - 1, RETRY_BACKOFF_MS.length - 1)];
      announcement.scheduledFor = new Date(Date.now() + delayMs);
      this.logAudit(announcement, 'retry_scheduled', { reason, attempt: announcement.retryConfig.retryCount }, 'pending');
      await announcement.save();
      return false;
    }

    announcement.status = 'failed';
    this.logAudit(announcement, 'failed_permanently', { reason, attempts: announcement.retryConfig.retryCount }, 'failed');
    await announcement.save();
    return false;
  },

  /**
   * Log audit entry
   */
  logAudit(announcement, action, details, status) {
    if (!Array.isArray(announcement.auditLog)) {
      announcement.auditLog = [];
    }
    announcement.auditLog.push({
      action,
      timestamp: new Date(),
      details,
      status,
    });
    if (announcement.auditLog.length > 100) {
      announcement.auditLog = announcement.auditLog.slice(-100);
    }
  },

  /**
   * Process recurring announcement after send
   */
  async processRecurring(announcement) {
    if (announcement.repeatInterval === 'none' && !announcement.cronExpression) {
      announcement.status = 'sent';
      await announcement.save();
      return;
    }

    if (announcement.recurrence.skipNext) {
      announcement.recurrence.skipNext = false;
    }

    if (announcement.recurrence.endAfter && announcement.recurrence.occurrences >= announcement.recurrence.endAfter) {
      announcement.status = 'sent';
      this.logAudit(announcement, 'recurrence_ended', { reason: 'max_occurrences_reached' }, 'sent');
      await announcement.save();
      return;
    }

    if (announcement.recurrence.endBy && new Date() >= announcement.recurrence.endBy) {
      announcement.status = 'sent';
      this.logAudit(announcement, 'recurrence_ended', { reason: 'end_date_reached' }, 'sent');
      await announcement.save();
      return;
    }

    announcement.recurrence.occurrences = (announcement.recurrence.occurrences || 0) + 1;
    const nextRun = this.calculateNextRun(
      announcement.scheduledFor,
      announcement.repeatInterval,
      announcement.timezone,
      announcement.cronExpression
    );

    if (nextRun) {
      announcement.scheduledFor = nextRun;
      await announcement.save();
    } else {
      announcement.status = 'sent';
      await announcement.save();
    }
  },

  /**
   * Generate AI-enhanced announcement content using Mistral
   */
  async generateAIContent(prompt, guildContext = {}) {
    try {
      // Try to dynamically import Mistral if available
      let MistralAI = null;
      try {
        const mistralModule = await import('./mistralModeration.js');
        MistralAI = mistralModule.default || mistralModule;
      } catch (e) {
        // Mistral not available, return prompt as-is
        console.warn('Mistral AI not available for content generation');
        return prompt;
      }

      if (!MistralAI || !MistralAI.getInstance) {
        return prompt;
      }

      const mistral = await MistralAI.getInstance();
      const systemPrompt = `You are an expert Discord community manager. Generate engaging announcement content based on the user's request. Keep it concise, engaging, and appropriate for a Discord server named "${guildContext.name || 'Server'}". Use Discord markdown formatting.`;

      const response = await mistral.chat({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      return response.choices[0]?.message?.content || prompt;
    } catch (error) {
      console.error('AI content generation failed:', error);
      return prompt;
    }
  },

  /**
   * Get announcement templates
   */
  getTemplates() {
    return [
      { id: 'welcome', name: 'Welcome Message', content: 'Welcome to {{guild.name}}! 🎉 We are excited to have you here.' },
      { id: 'event', name: 'Event Announcement', content: '📅 **Upcoming Event**\n\nJoin us for an exciting event! Details TBA.' },
      { id: 'maintenance', name: 'Maintenance Notice', content: '🔧 **Scheduled Maintenance**\n\nWe will be performing maintenance on {{current_date}}. Expect brief downtime.' },
      { id: 'poll', name: 'Poll Reminder', content: '📊 Don\'t forget to vote in our latest poll! Your voice matters.' },
      { id: 'milestone', name: 'Milestone Celebration', content: '🎊 **Milestone Reached!**\n\nWe\'ve hit a new milestone! Thank you to all our members.' },
      { id: 'rules', name: 'Rules Reminder', content: '📜 Please make sure to read our server rules to keep our community safe and fun!' },
    ];
  }
};
