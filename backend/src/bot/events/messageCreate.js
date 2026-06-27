import { Events, AttachmentBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import RelayService from '../../services/RelayService.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { LocalizationService } from '../../services/LocalizationService.js';
import { MessageLog } from '../../models/MessageLog.js';
import { ModerationLog } from '../../models/ModerationLog.js';
import { UserActivity } from '../../models/UserActivity.js';
import { RoleManager } from '../../services/roleManager.js';
import { moderateContent, moderateImage } from '../../services/mistralModeration.js';
import { translateContentBatch } from '../../services/mistralTranslation.js';
import { buildTranslationCard } from '../utils/translationCardBuilder.js';
import { generateRankCard } from '../utils/rankCardGenerator.js';
import { config as botConfig } from '../../config/config.js';
import { consumeTranslation, getFeatureAccess, shouldSendTranslationLimitNotice } from '../../services/planService.js';
import { AICharacterService } from '../../services/AICharacterService.js';
import { AutoPostService } from '../../services/AutoPostService.js';
import { sendBrandedMessage } from '../../services/brandingMessenger.js';
import { getGuildSettingsFull } from '../../services/cacheService.js';

const LANGUAGE_FLAGS = {
  'english': '🇺🇸',
  'spanish': '🇪🇸',
  'french': '🇫🇷',
  'german': '🇩🇪',
  'italian': '🇮🇹',
  'portuguese': '🇵🇹',
  'russian': '🇷🇺',
  'chinese': '🇨🇳',
  'japanese': '🇯🇵',
  'korean': '🇰🇷',
  'arabic': '🇸🇦',
  'hindi': '🇮🇳',
  'dutch': '🇳🇱',
  'turkish': '🇹🇷',
  'polish': '🇵🇱',
  'vietnamese': '🇻🇳',
  'thai': '🇹🇭',
  'indonesian': '🇮🇩',
  'greek': '🇬🇷',
  'swedish': '🇸🇪',
  'norwegian': '🇳🇴',
  'danish': '🇩🇰',
  'finnish': '🇫🇮',
  'afrikaans': '🇿🇦',
  'albanian': '🇦🇱',
  'amharic': '🇪🇹',
  'armenian': '🇦🇲',
  'azerbaijani': '🇦🇿',
  'basque': '🇪🇸',
  'belarusian': '🇧🇾',
  'bengali': '🇧🇩',
  'bosnian': '🇧🇦',
  'bulgarian': '🇧🇬',
  'burmese': '🇲🇲',
  'catalan': '🇪🇸',
  'croatian': '🇭🇷',
  'czech': '🇨🇿',
  'estonian': '🇪🇪',
  'esperanto': '🌍',
  'filipino': '🇵🇭',
  'georgian': '🇬🇪',
  'gujarati': '🇮🇳',
  'haitian creole': '🇭🇹',
  'hausa': '🇳🇬',
  'hebrew': '🇮🇱',
  'hmong': '🏳️',
  'hungarian': '🇭🇺',
  'icelandic': '🇮🇸',
  'igbo': '🇳🇬',
  'irish': '🇮🇪',
  'javanese': '🇮🇩',
  'kannada': '🇮🇳',
  'kazakh': '🇰🇿',
  'khmer': '🇰🇭',
  'kurdish': '🇮🇶',
  'kyrgyz': '🇰🇬',
  'lao': '🇱🇦',
  'latin': '🇻🇦',
  'latvian': '🇱🇻',
  'lithuanian': '🇱🇹',
  'luxembourgish': '🇱🇺',
  'macedonian': '🇲🇰',
  'malagasy': '🇲🇬',
  'malay': '🇲🇾',
  'malayalam': '🇮🇳',
  'maltese': '🇲🇹',
  'maori': '🇳🇿',
  'marathi': '🇮🇳',
  'mongolian': '🇲🇳',
  'nepali': '🇳🇵',
  'pashto': '🇦🇫',
  'persian': '🇮🇷',
  'punjabi': '🇮🇳',
  'romanian': '🇷🇴',
  'samoan': '🇼🇸',
  'serbian': '🇷🇸',
  'shona': '🇿🇼',
  'sindhi': '🇵🇰',
  'sinhala': '🇱🇰',
  'slovak': '🇸🇰',
  'slovenian': '🇸🇮',
  'somali': '🇸🇴',
  'swahili': '🇰🇪',
  'tajik': '🇹🇯',
  'tamil': '🇮🇳',
  'tatar': '🇷🇺',
  'telugu': '🇮🇳',
  'ukrainian': '🇺🇦',
  'urdu': '🇵🇰',
  'uzbek': '🇺🇿',
  'welsh': '🏴󠁧󠁢󠁷󠁬󠁳󠁿',
  'xhosa': '🇿🇦',
  'yiddish': '🇮🇱',
  'yoruba': '🇳🇬',
  'zulu': '🇿🇦'
};

const getFlag = (lang) => {
  const normalized = lang.toLowerCase().trim();
  // Direct match
  if (LANGUAGE_FLAGS[normalized]) return LANGUAGE_FLAGS[normalized];
  
  // Partial match (e.g., "US English" or "Spanish (Spain)")
  for (const [key, flag] of Object.entries(LANGUAGE_FLAGS)) {
    if (normalized.includes(key)) return flag;
  }
  
  return '🌐';
};

function normalizeForSpamChecks(content = '') {
  return String(content)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectTextFloodSpam(content = '') {
  const raw = String(content || '');
  const normalized = normalizeForSpamChecks(raw);
  if (!normalized) return { isSpam: false, reason: '' };

  const tokens = normalized.split(' ').filter(Boolean);
  const totalTokens = tokens.length;
  const uniqueTokens = new Set(tokens).size;
  const uniqueRatio = totalTokens > 0 ? uniqueTokens / totalTokens : 1;

  if (raw.length > 500 && uniqueRatio < 0.45) {
    return { isSpam: true, reason: 'repetitive long message flood' };
  }

  if (totalTokens >= 18) {
    const trigramCounts = new Map();
    for (let i = 0; i <= totalTokens - 3; i += 1) {
      const gram = `${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`;
      trigramCounts.set(gram, (trigramCounts.get(gram) || 0) + 1);
    }
    const maxTrigram = Math.max(0, ...trigramCounts.values());
    if (maxTrigram >= 5) {
      return { isSpam: true, reason: 'repeated phrase loop' };
    }
  }

  if (totalTokens >= 16) {
    const tokenCounts = new Map();
    for (const token of tokens) {
      tokenCounts.set(token, (tokenCounts.get(token) || 0) + 1);
    }
    const topTokenCount = Math.max(0, ...tokenCounts.values());
    const topRatio = topTokenCount / totalTokens;
    if (topRatio >= 0.45) {
      return { isSpam: true, reason: 'repeated token spam' };
    }
  }

  if (/(.)\1{8,}/.test(raw) || /(!|\?){8,}/.test(raw)) {
    return { isSpam: true, reason: 'flood pattern' };
  }

  return { isSpam: false, reason: '' };
}

export const name = Events.MessageCreate;

export async function execute(message) {
  // Ignore bot messages
  if (message.author.bot) {
    return;
  }
  
  // Ignore DMs
  if (!message.guild) {
    return;
  }

  // Check for Cross-Server Bridge Relay
  await RelayService.handleMessage(message);

  try {
    const settings = await getGuildSettingsFull(message.guild.id);
    if (!settings) return;

    const lang = settings?.language || 'en';

    // Log message for analytics

    await MessageLog.create({
      guildId: message.guild.id,
      channelId: message.channel.id,
      userId: message.author.id,
      content: message.content,
      timestamp: new Date(),
    });

    // Track User Activity & Check Rules
    const leveling = settings?.leveling || { 
      enabled: true, 
      xpRate: 1.0, 
      cooldown: 60,
      levelUpChannelId: null,
      levelUpMessage: null,
      noXpChannels: [],
      noXpRoles: []
    };

    // XP Logic
    const levelsAccess = getFeatureAccess(settings || {}, 'levels');
    if (leveling.enabled && levelsAccess.allowed) {
      // Check Ignored Channels
      if (leveling.noXpChannels && leveling.noXpChannels.includes(message.channel.id)) {
        // Skip XP
      } 
      // Check Ignored Roles
      else if (leveling.noXpRoles && message.member && leveling.noXpRoles.some(rId => message.member.roles.cache.has(rId))) {
        // Skip XP
      } 
      else {
        const lastActivity = await UserActivity.findOne({ guildId: message.guild.id, userId: message.author.id });
        
        // XP Cooldown
        const now = new Date();
        const cooldownMs = (leveling.cooldown || 60) * 1000;
        
        if (!lastActivity || !lastActivity.lastMessageAt || (now.getTime() - lastActivity.lastMessageAt.getTime()) > cooldownMs) {
           const baseXp = Math.floor(Math.random() * 11) + 15; // 15-25 XP
           const xpToAdd = Math.floor(baseXp * (leveling.xpRate || 1));

           const activity = await UserActivity.findOneAndUpdate(
             { guildId: message.guild.id, userId: message.author.id },
             { 
               $inc: { messageCount: 1, xp: xpToAdd },
               $set: { lastMessageAt: now }
             },
             { upsert: true, new: true, setDefaultsOnInsert: true }
           );
           
           // Level Calculation (0.1 * sqrt(xp))
           const oldLevel = activity.level;
           const newLevel = Math.floor(0.1 * Math.sqrt(activity.xp));
           
           if (newLevel > oldLevel) {
             activity.level = newLevel;
             await activity.save();
             
             // Level Up Message
            const levelUpMsg = leveling.levelUpMessage || LocalizationService.get('level_up_message_default', lang);
            if (levelUpMsg) {
              const msgContent = levelUpMsg
                .replace('{user}', `<@${message.author.id}>`)
                .replace('{level}', newLevel);
              
              try {
                // Generate Rank Card
                const rank = await UserActivity.countDocuments({ guildId: message.guild.id, xp: { $gt: activity.xp } }) + 1;
                const cardBuffer = await generateRankCard(message.member || message.author, activity, settings, rank);
                const attachment = new AttachmentBuilder(cardBuffer, { name: 'levelup.png' });

                // Create View Leaderboard Button
                const components = [];
                const frontendUrls = botConfig.api.frontendUrl ? botConfig.api.frontendUrl.split(',').map(url => url.trim()) : [];
                const primaryUrl = frontendUrls.find(url => url.startsWith('http'));

                if (primaryUrl) {
                  const leaderboardUrl = `${primaryUrl}/leaderboard/${message.guild.id}`;
                  const row = new ActionRowBuilder()
                    .addComponents(
                      new ButtonBuilder()
                        .setLabel(LocalizationService.get('level_view_leaderboard', lang))
                        .setStyle(ButtonStyle.Link)
                        .setURL(leaderboardUrl)
                    );
                  components.push(row);
                }

                const payload = { content: msgContent, files: [attachment], components };

                if (leveling.levelUpChannelId === 'dm') {
                  await message.author.send(payload).catch(() => {});
                } else if (leveling.levelUpChannelId) {
                  const channel = message.guild.channels.cache.get(leveling.levelUpChannelId);
                  if (channel && channel.isTextBased()) {
                    await channel.send(payload);
                  }
                } else {
                  // Default: Current Channel
                  await message.channel.send(payload);
                }
              } catch (err) {
                console.error('Error sending level up message:', err);
                // Fallback to text only if image fails
                try {
                    if (leveling.levelUpChannelId === 'dm') await message.author.send(msgContent);
                    else if (leveling.levelUpChannelId) {
                        const channel = message.guild.channels.cache.get(leveling.levelUpChannelId);
                        if (channel) await channel.send(msgContent);
                    } else await message.channel.send(msgContent);
                } catch (e) { console.error('Fallback failed:', e); }
              }
            }
           }

           // Evaluate Rules
           if (message.member) {
             await RoleManager.evaluateMessageCountRules(message.guild, message.member, activity.messageCount);
             await RoleManager.evaluateLevelRules(message.guild, message.member, activity.level);
           }
        }
      }
    }

    // Always check time-in-server rules (independent of XP)

    // Role Workflows (Trigger: Message)
    if (settings && settings.roleWorkflowsEnabled && settings.roleWorkflows && settings.roleWorkflows.length > 0) {
      const messageWorkflows = settings.roleWorkflows.filter(w => 
        w.enabled && 
        w.trigger.type === 'message' && 
        message.content.includes(w.trigger.value)
      );

      if (messageWorkflows.length > 0 && message.member) {
        for (const workflow of messageWorkflows) {
          for (const action of workflow.actions) {
            try {
              if (action.type === 'add_role') {
                const role = message.guild.roles.cache.get(action.value);
                if (role) await message.member.roles.add(role);
              } else if (action.type === 'remove_role') {
                const role = message.guild.roles.cache.get(action.value);
                if (role) await message.member.roles.remove(role);
              } else if (action.type === 'send_message') {
                 // Reply in channel or DM? Let's default to reply in channel for message triggers
                 await message.reply(action.value);
              }
            } catch (err) {
              console.error(`Failed to execute action ${action.type} for workflow ${workflow.name}:`, err);
            }
          }
        }
      }
    }

    // Moderation Checks
    if (settings && settings.moderation) {
      // Check Moderation Scope
      const { moderationScope, monitoredChannels } = settings.moderation;
      const isMonitored = moderationScope === 'selected' 
        ? monitoredChannels && monitoredChannels.includes(message.channel.id)
        : true;

      // Only run moderation checks if monitored
      if (isMonitored) {
      const { toxicity, antiSpam, antiLink, badWords } = settings.moderation;
      const helper = {
        sendModLog: async (message, action, reason) => {
          if (settings.modLogChannelId) {
            const modChannel = message.guild.channels.cache.get(settings.modLogChannelId);
            if (modChannel && modChannel.isTextBased()) {
              await sendBrandedMessage(
                modChannel,
                {
                  embeds: [{
                    title: LocalizationService.get('mod_log_title', lang),
                    color: 0xff0000,
                    fields: [
                      { name: LocalizationService.get('mod_log_field_user', lang), value: `<@${message.author.id}>`, inline: true },
                      { name: LocalizationService.get('mod_log_field_action', lang), value: action.toUpperCase(), inline: true },
                      { name: LocalizationService.get('mod_log_field_reason', lang), value: reason, inline: true },
                      { name: LocalizationService.get('mod_log_field_content', lang), value: message.content.substring(0, 1024) }
                    ],
                    timestamp: new Date()
                  }]
                },
                {
                  guildId: message.guild.id,
                  settings,
                  useWebhook: true,
                }
              ).catch(() => null);
            }
          }
        },
        executeAction: async (message, action, reason) => {
          try {
            if (action === 'delete') {
              await message.delete().catch(() => null);
            } else if (action === 'timeout') {
              await message.member.timeout(60 * 60 * 1000, reason); // Default 1 hour
              await message.delete().catch(() => null);
            } else if (action === 'ban') {
              await message.member.ban({ reason });
              await message.delete().catch(() => null);
            } else if (action === 'warn') {
               await message.reply(LocalizationService.get('mod_action_warning', lang, { reason }));
            }
          } catch (e) { console.error('Mod action failed', e); }
        }
      };

      // 1. Anti-Link
      if (antiLink && antiLink.enabled) {
        // Regex to catch:
        // 1. http:// or https:// (with optional www)
        // 2. www.
        // 3. bare domains (google.com) - strict TLD check to avoid false positives
        const urlRegex = /((https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,})|(www\.[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,})|([a-zA-Z0-9]+\.[a-zA-Z]{2,}))/gi;
        
        const links = message.content.match(urlRegex);
        
        if (links && links.length > 0) {
          const isAllowed = links.every(link => {
             const lowerLink = link.toLowerCase();
             // Clean the link to just domain for easier matching? 
             // Or just check if any allowed domain is present in the link string
             return antiLink.allowedDomains.some(domain => {
                const lowerDomain = domain.toLowerCase().trim();
                return lowerLink.includes(lowerDomain);
             });
          });

          if (!isAllowed) {
            const reason = LocalizationService.get('mod_reason_link', lang);
            await helper.executeAction(message, antiLink.action, reason);
            await helper.sendModLog(message, antiLink.action, reason);
            return;
          }
        }
      }

      // 2. Anti-Spam (Mentions & Links Count)
      if (antiSpam && antiSpam.enabled) {
        const mentionCount = message.mentions.users.size + message.mentions.roles.size;
        const urlRegex = /((https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9]+\.[a-zA-Z]{2,}))/gi;
        const linkCount = (message.content.match(urlRegex) || []).length;
        const floodCheck = detectTextFloodSpam(message.content);

        if (mentionCount > antiSpam.maxMentions || linkCount > antiSpam.maxLinks || floodCheck.isSpam) {
           const reasonBase = LocalizationService.get('mod_reason_spam', lang);
           const reason = floodCheck.isSpam ? `${reasonBase}: ${floodCheck.reason}` : reasonBase;
           await helper.executeAction(message, antiSpam.action, reason);
           await helper.sendModLog(message, antiSpam.action, reason);
           return;
        }
      }

      // 3. Bad Words
      if (badWords && badWords.enabled && badWords.words.length > 0) {
        const lowerContent = message.content.toLowerCase();
        const foundBadWord = badWords.words.some(word => lowerContent.includes(word.toLowerCase()));
        
        if (foundBadWord) {
          const reason = LocalizationService.get('mod_reason_bad_word', lang);
          await helper.executeAction(message, badWords.action, reason);
          await helper.sendModLog(message, badWords.action, reason);
          return;
        }
      }

      // 4. AI Toxicity Detection
      if (toxicity && toxicity.enabled) {
        const modResult = await moderateContent(
          message.content,
          message.guild.id,
          message.channel.id
        );
        
        if (modResult.analysis && modResult.analysis.score >= toxicity.threshold) {
          const analysis = modResult.analysis;
          const action = toxicity.action || 'delete';
          const reasonPrefix = LocalizationService.get('mod_reason_toxicity', lang);
          const categoryText = (analysis.categories && analysis.categories.length > 0)
            ? analysis.categories.join(', ')
            : 'toxicity';
          const reason = `${reasonPrefix}: ${categoryText}`;
          
          await helper.executeAction(message, action, reason);
          
          // Log to DB
          await ModerationLog.create({
            guildId: message.guild.id,
            userId: message.author.id,
            channelId: message.channel.id,
            messageId: message.id,
            content: message.content,
            action: action,
            reason: `${reasonPrefix} (${categoryText})`,
            analysis: {
              score: analysis.score,
              categories: analysis.categories,
              severity: analysis.severity,
              explanation: analysis.explanation,
              aiPowered: analysis.aiPowered,
            },
            moderationContext: modResult.context,
            timestamp: new Date(),
          });

          await helper.sendModLog(message, action, reason);
          return;
        }
      }

      // 5. Image Analysis
      const { imageAnalysis } = settings.moderation;
      if (imageAnalysis && imageAnalysis.enabled && message.attachments.size > 0) {
        const image = message.attachments.first();
        // Check if it's an image
        if (image.contentType && image.contentType.startsWith('image/')) {
          const modResult = await moderateImage(
            image.url,
            message.guild.id,
            message.channel.id
          );
          
          if (modResult.analysis && modResult.analysis.score >= imageAnalysis.threshold) {
            const analysis = modResult.analysis;
            const action = imageAnalysis.action || 'delete';
            const reasonPrefix = LocalizationService.get('mod_reason_image', lang);
            const categoryText = (analysis.categories && analysis.categories.length > 0)
              ? analysis.categories.join(', ')
              : 'unsafe_image';
            const reason = `${reasonPrefix}: ${categoryText}`;
            
            await helper.executeAction(message, action, reason);
            
            await ModerationLog.create({
              guildId: message.guild.id,
              userId: message.author.id,
              channelId: message.channel.id,
              messageId: message.id,
              content: `[Image] ${image.url}`,
              action: action,
              reason: `${reasonPrefix} (${categoryText})`,
              analysis: {
                score: analysis.score,
                categories: analysis.categories,
                explanation: analysis.explanation,
                aiPowered: analysis.aiPowered,
              },
              moderationContext: modResult.context,
              timestamp: new Date(),
            });

            await helper.sendModLog(message, action, reason);
            return;
          }
        }
      }
      } // End of isMonitored check
    }

    // 6. AI Translation
    if (settings && settings.moderation && settings.moderation.translation && settings.moderation.translation.enabled) {
      const trans = settings.moderation.translation;
      const isTransChannel = trans.scope === 'all' || (trans.channels && trans.channels.includes(message.channel.id));

      if (isTransChannel && message.content.trim().length > 0) {
        const quota = consumeTranslation(settings, 1);
        if (!quota.allowed) {
          if (shouldSendTranslationLimitNotice(settings)) {
            await message.reply({
              content: `Translation limit reached for the **${quota.plan}** plan. Upgrade here: ${botConfig.api.frontendUrl?.split(',')[0]?.trim() || ''}/pricing`,
              allowedMentions: { repliedUser: false }
            }).catch(() => null);
          }

          await settings.save().catch(() => null);
          return;
        }

        await settings.save().catch(() => null);

        const targetLanguages = trans.targetLanguages && trans.targetLanguages.length > 0 
          ? trans.targetLanguages 
          : (trans.targetLanguage ? [trans.targetLanguage] : ['English']);
        
        try {
          const translations = await translateContentBatch(
            message.content,
            targetLanguages,
            trans.model || 'small'
          );

          const validTranslations = translations.filter(t => {
            if (!t.translated) return false;
            return true;
          });

          if (validTranslations.length > 0) {
            // Build the "no sidebar" translation embed card (like Vulcan bot style)
            const translationCard = buildTranslationCard({
              originalText: message.content,
              translations: validTranslations,
              author: message.author,
              channel: message.channel,
            });

            // Check if embed exceeds the 6000 char field limit
            const embedJson = translationCard.toJSON();
            const totalFieldLen = (embedJson.fields || []).reduce(
              (sum, f) => sum + (f.name?.length || 0) + (f.value?.length || 0), 0
            );

            if (totalFieldLen <= 5800 && embedJson.description.length + totalFieldLen <= 5900) {
              await message.reply({
                embeds: [translationCard],
                allowedMentions: { repliedUser: false }
              }).catch(err => console.error(`[Translation] Reply error:`, err));
            } else {
              // Fallback: If embed is too large, send first N translations as embed
              // and remaining as plain text
              const safeTranslations = [];
              let runningLen = 0;
              for (const t of validTranslations) {
                const fieldLen = (t.lang?.length || 0) + (t.translated?.length || 0);
                if (runningLen + fieldLen > 5500) break;
                safeTranslations.push(t);
                runningLen += fieldLen;
              }

              if (safeTranslations.length > 0) {
                const safeCard = buildTranslationCard({
                  originalText: message.content,
                  translations: safeTranslations,
                  author: message.author,
                  channel: message.channel,
                });
                await message.reply({
                  embeds: [safeCard],
                  allowedMentions: { repliedUser: false }
                }).catch(err => console.error(`[Translation] Reply error:`, err));
              }

              // Send remaining translations as plain text
              const remaining = validTranslations.slice(safeTranslations.length);
              if (remaining.length > 0) {
                const plainText = remaining
                  .map(t => `${getFlag(t.lang)}: ${t.translated}`)
                  .join('\n');
                // Split by lines to respect 2000 char limit
                const lines = plainText.split('\n');
                let currentChunk = '';
                for (const line of lines) {
                  if ((currentChunk + line).length > 1900) {
                    await message.channel.send({
                      content: currentChunk,
                      allowedMentions: { repliedUser: false }
                    }).catch(err => console.error(`[Translation] Chunk error:`, err));
                    currentChunk = '';
                  }
                  currentChunk += line + '\n';
                }
                if (currentChunk.trim()) {
                  await message.channel.send({
                    content: currentChunk,
                    allowedMentions: { repliedUser: false }
                  }).catch(err => console.error(`[Translation] Final chunk error:`, err));
                }
              }
            }
          }
        } catch (err) {
          console.error(`[Translation] Batch error:`, err);
        }
      }
    }

    // 7. AI Character (plan-gated, quota-tracked via Supabase + MongoDB)
    await AICharacterService.tryRespond(message);

    // 8. Auto Post reply handler (replies to AI-generated scheduled posts)
    await AutoPostService.handleAutoReply(message);
  } catch (error) {
    console.error('❌ Error in messageCreate event:', error);
  }
}
