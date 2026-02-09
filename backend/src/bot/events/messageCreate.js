import { Events, AttachmentBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { GuildSettings } from '../../models/GuildSettings.js';
import { MessageLog } from '../../models/MessageLog.js';
import { ModerationLog } from '../../models/ModerationLog.js';
import { UserActivity } from '../../models/UserActivity.js';
import { RoleManager } from '../../services/roleManager.js';
import { moderateContent, moderateImage } from '../../services/mistralModeration.js';
import { translateContentBatch } from '../../services/mistralTranslation.js';
import { generateRankCard } from '../utils/rankCardGenerator.js';
import { config as botConfig } from '../../config/config.js';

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

export const name = Events.MessageCreate;

export async function execute(message) {
  console.log(`[DEBUG] RAW Message received: ${message.content} from ${message.author?.tag} (Bot: ${message.author?.bot})`);

  // Ignore bot messages
  if (message.author.bot) {
    console.log('[DEBUG] Ignoring bot message');
    return;
  }
  
  // Ignore DMs
  if (!message.guild) {
    console.log('[DEBUG] Ignoring DM');
    return;
  }

  console.log(`[DEBUG] Processing message in guild ${message.guild.name} (${message.guild.id})`);

  try {
    const settings = await GuildSettings.findOne({ guildId: message.guild.id });
    if (!settings) console.log(`[DEBUG] No settings found for guild ${message.guild.id}`);
    else console.log(`[DEBUG] Settings found. Translation enabled: ${settings.moderation?.translation?.enabled}`);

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
      levelUpMessage: '🎉 {user}, you just advanced to Level {level}!',
      noXpChannels: [],
      noXpRoles: []
    };

    // XP Logic
    if (leveling.enabled) {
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
            if (leveling.levelUpMessage) {
              const msgContent = leveling.levelUpMessage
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
                        .setLabel('View Leaderboard')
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
              await modChannel.send({
                embeds: [{
                  title: '🛡️ Auto-Moderation Action',
                  color: 0xff0000,
                  fields: [
                    { name: 'User', value: `<@${message.author.id}>`, inline: true },
                    { name: 'Action', value: action.toUpperCase(), inline: true },
                    { name: 'Reason', value: reason, inline: true },
                    { name: 'Content', value: message.content.substring(0, 1024) }
                  ],
                  timestamp: new Date()
                }]
              }).catch(() => null);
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
               await message.reply(`⚠️ **Warning**: ${reason}`);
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
            await helper.executeAction(message, antiLink.action, 'Link Policy Violation');
            await helper.sendModLog(message, antiLink.action, 'Link Policy Violation');
            return;
          }
        }
      }

      // 2. Anti-Spam (Mentions & Links Count)
      if (antiSpam && antiSpam.enabled) {
        const mentionCount = message.mentions.users.size + message.mentions.roles.size;
        const urlRegex = /((https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9]+\.[a-zA-Z]{2,}))/gi;
        const linkCount = (message.content.match(urlRegex) || []).length;

        if (mentionCount > antiSpam.maxMentions || linkCount > antiSpam.maxLinks) {
           await helper.executeAction(message, antiSpam.action, 'Spam Detection');
           await helper.sendModLog(message, antiSpam.action, 'Spam Detection');
           return;
        }
      }

      // 3. Bad Words
      if (badWords && badWords.enabled && badWords.words.length > 0) {
        const lowerContent = message.content.toLowerCase();
        const foundBadWord = badWords.words.some(word => lowerContent.includes(word.toLowerCase()));
        
        if (foundBadWord) {
          await helper.executeAction(message, badWords.action, 'Prohibited Language');
          await helper.sendModLog(message, badWords.action, 'Prohibited Language');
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
        
        if (!modResult.allowed && modResult.analysis && modResult.analysis.score >= toxicity.threshold) {
          const analysis = modResult.analysis;
          const action = toxicity.action || 'delete';
          
          await helper.executeAction(message, action, `AI Toxicity: ${analysis.categories.join(', ')}`);
          
          // Log to DB
          await ModerationLog.create({
            guildId: message.guild.id,
            userId: message.author.id,
            channelId: message.channel.id,
            messageId: message.id,
            content: message.content,
            action: action,
            reason: `AI Toxicity Detection (${analysis.categories.join(', ')})`,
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

          await helper.sendModLog(message, action, `AI Toxicity: ${analysis.categories.join(', ')}`);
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
          
          if (!modResult.allowed && modResult.analysis && modResult.analysis.score >= imageAnalysis.threshold) {
            const analysis = modResult.analysis;
            const action = imageAnalysis.action || 'delete';
            
            await helper.executeAction(message, action, `AI Image Analysis: ${analysis.categories.join(', ')}`);
            
            await ModerationLog.create({
              guildId: message.guild.id,
              userId: message.author.id,
              channelId: message.channel.id,
              messageId: message.id,
              content: `[Image] ${image.url}`,
              action: action,
              reason: `AI Image Analysis (${analysis.categories.join(', ')})`,
              analysis: {
                score: analysis.score,
                categories: analysis.categories,
                explanation: analysis.explanation,
                aiPowered: analysis.aiPowered,
              },
              moderationContext: modResult.context,
              timestamp: new Date(),
            });

            await helper.sendModLog(message, action, `AI Image Analysis: ${analysis.categories.join(', ')}`);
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
        // Log for debugging
        console.log(`[Translation] Processing batch translation in ${message.guild.id}.`);

        const targetLanguages = trans.targetLanguages && trans.targetLanguages.length > 0 
          ? trans.targetLanguages 
          : (trans.targetLanguage ? [trans.targetLanguage] : ['English']);
        
        console.log(`[Translation] Target languages:`, targetLanguages);

        try {
          const translations = await translateContentBatch(
            message.content,
            targetLanguages,
            trans.model || 'small'
          );

          console.log(`[Translation] Received ${translations.length} translations.`);

          const validTranslations = translations.filter(t => {
            if (!t.translated) return false;
            
            const original = message.content.toLowerCase().trim();
            const translated = t.translated.toLowerCase().trim();
            
            // Skip if identical and very short
            if (original === translated && original.length < 4) {
              return false;
            }

            return true;
          });

          if (validTranslations.length > 0) {
            const replyContent = validTranslations
              .map(t => `${getFlag(t.lang)}: ${t.translated}`)
              .join('\n');

            // Discord has a 2000 character limit for messages.
            // If the translation exceeds this, we need to split it.
            if (replyContent.length <= 2000) {
              await message.reply({
                content: replyContent,
                allowedMentions: { repliedUser: false }
              }).catch(err => console.error(`[Translation] Reply error:`, err));
            } else {
              // Split by lines to keep translations intact if possible
              const lines = replyContent.split('\n');
              let currentChunk = '';
              
              for (const line of lines) {
                if ((currentChunk + line).length > 1900) { // Safety margin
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
        } catch (err) {
          console.error(`[Translation] Batch error:`, err);
        }
      }
    }
  } catch (error) {
    console.error('❌ Error in messageCreate event:', error);
  }
}
