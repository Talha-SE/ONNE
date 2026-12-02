import MistralClient from '@mistralai/mistralai';
import Filter from 'bad-words';
import Sentiment from 'sentiment';
import { config } from '../config/config.js';

const mistral = config.mistral.apiKey ? new MistralClient(config.mistral.apiKey) : null;
const profanityFilter = new Filter();
const sentimentAnalyzer = new Sentiment();

if (!mistral) {
  console.warn('[Mistral] Client not initialized in Moderation Service (only needed for Image Analysis).');
}

const HOMOGLYPH_MAP = {
  '\u0430': 'a', // Cyrillic а
  '\u0435': 'e', // Cyrillic е
  '\u043e': 'o', // Cyrillic о
  '\u0440': 'p', // Cyrillic р
  '\u0441': 'c', // Cyrillic с
  '\u0445': 'x', // Cyrillic х
  '\u0443': 'y', // Cyrillic у
  '\u0456': 'i', // Cyrillic і
  '\u03b1': 'a', // Greek α
  '\u03b5': 'e', // Greek ε
  '\u03bf': 'o', // Greek ο
};

const LEET_MAP = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  '$': 's',
  '!': 'i',
  '+': 't',
};

const STYLE_THRESHOLDS = {
  strict: 0.50,
  balanced: 0.65,
  lenient: 0.80,
};

const SEVERE_TERMS = [
  'kys', 'killyourself', 'unaliveyourself', 'gofuckyourself',
  'retard', 'faggot', 'nigger', 'nigga', 'whore', 'slut', 'cunt',
];

const HARASSMENT_TERMS = [
  'stfu', 'shutup', 'sybau', 'fuckyou', 'smd', 'suckmydick',
  'youresodumb', 'youaretrash', 'youreworthless', 'godie',
  'idiot', 'moron', 'loser', 'bozo', 'clown', 'dumbass',
  'braindead', 'pathetic', 'worthless', 'trash', 'garbage',
];

const SLANG_INSULTS = [
  'goofy', 'cornball', 'delulu', 'skillissue',
  'yourewashed', 'youarewashed', 'urwashed', 'npc', 'ratio', 'cooked',
];

const PASSIVE_AGGRESSIVE_PATTERNS = [
  /\b(use|try using)\s+(your\s+)?brain\b/i,
  /\bnobody\s+(likes|wants|asked)\s+(you|u)\b/i,
  /\beveryone\s+(hates|wishes)\s+(you|u)\b/i,
  /\b(just\s+)?leave\s+the\s+server\b/i,
  /\bdo\s+us\s+(all\s+)?a\s+favor\b/i,
  /\bdelete\s+(your\s+)?(account|discord)\b/i,
];

const GAMING_OR_PLAYFUL_CONTEXT = [
  /\b(gg|good game|wp|well played|clutch|boss|npc in|minecraft|valorant|fortnite|elden ring|roblox|raid boss)\b/i,
  /\b(lol|lmao|haha|hehe|jk|joking|kidding)\b/i,
];

const SAFE_EDU_CONTEXT = [
  'example', 'quoted', 'quote', 'dictionary', 'definition',
  'meaning', 'what does', 'moderation', 'policy', 'lyrics',
];

// Bounded LRU cache (max 1000 entries) to avoid re-computing repeated messages with minimal RAM
const MAX_CACHE_SIZE = 1000;
const analysisCache = new Map();

function mapHomoglyphsAndLeet(text) {
  let out = '';
  for (const ch of text) {
    out += HOMOGLYPH_MAP[ch] || LEET_MAP[ch] || ch;
  }
  return out;
}

function normalizeModerationText(content = '') {
  const cleaned = String(content)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase();

  const deobfuscated = mapHomoglyphsAndLeet(cleaned);

  const spaced = deobfuscated
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const collapsed = deobfuscated
    .replace(/[^a-z0-9]/g, '')
    .replace(/(.)\1+/g, '$1');

  const collapsedDouble = deobfuscated
    .replace(/[^a-z0-9]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');

  return { lower: cleaned, spaced, collapsed, collapsedDouble };
}

function countMatchingTerms(norm, terms) {
  let hits = 0;
  for (const term of terms) {
    if (norm.collapsed.includes(term) || norm.collapsedDouble.includes(term)) {
      hits++;
    }
  }
  return hits;
}

function scoreToSeverity(score) {
  if (score >= 0.9) return 'critical';
  if (score >= 0.75) return 'high';
  if (score >= 0.5) return 'medium';
  return 'low';
}

function heuristicToxicitySignals(content = '') {
  const raw = String(content || '').trim();
  if (!raw) {
    return { score: 0, categories: [], reasons: [], norm: null };
  }

  const norm = normalizeModerationText(raw);
  const categories = new Set();
  const reasons = [];
  let score = 0;

  const directed =
    /\b(you|u|ur|youre|you're|your|bro|kid|pal|buddy|yall|<@!?\d+>)\b/i.test(norm.lower) ||
    /\b(you|u|ur|bro|kid)\b/i.test(norm.spaced);
  const selfDirected = /\b(i am|im|i'm)\s+(so\s+)?(dumb|stupid|an idiot|washed|trash|bad)\b/i.test(norm.spaced);

  const threatPattern = /\b(i[' ]?ll|im gonna|i will|gonna)\s+(kill|hurt|ruin|destroy|dox|swat|find)\b/i.test(norm.spaced);
  const harassmentPattern = /\b(shut\s*up|stfu|sybau|fuck\s*you|go\s*die|go\s*away|kill\s*your\s*self)\b/i.test(norm.spaced);

  const severeHits = countMatchingTerms(norm, SEVERE_TERMS);
  const harassmentHits = countMatchingTerms(norm, HARASSMENT_TERMS);
  const slangHits = countMatchingTerms(norm, SLANG_INSULTS);
  const hasSevere = severeHits > 0;
  const hasHarassment = harassmentHits > 0;
  const hasSlangInsult = slangHits > 0;
  const hasPassiveAggressive = PASSIVE_AGGRESSIVE_PATTERNS.some((re) => re.test(norm.spaced));
  const hasAggressiveTone =
    /(\b(l|loser|bozo|clown)\b.*\b(you|u|ur)\b)|(\b(you|u|ur)\b.*\b(trash|garbage|dumb|stupid|braindead|worthless)\b)/i.test(
      norm.spaced
    );

  if (hasSevere) {
    score += 0.88;
    categories.add('hate_speech');
    categories.add('threat');
    reasons.push('severe abusive/self-harm phrase');
  }

  if (threatPattern) {
    score += 0.55;
    categories.add('threat');
    reasons.push('threat pattern');
  }

  if (hasHarassment && !selfDirected) {
    const base = directed ? 0.48 : 0.30;
    const multiBonus = Math.min(0.24, (harassmentHits - 1) * 0.18);
    score += base + multiBonus;
    categories.add('harassment');
    reasons.push('harassment phrase');
  }

  if (harassmentPattern) {
    score += 0.25;
    categories.add('harassment');
  }

  if (hasPassiveAggressive) {
    score += 0.68;
    categories.add('harassment');
    reasons.push('passive-aggressive attack');
  }

  if (hasAggressiveTone && !selfDirected) {
    score += 0.35;
    categories.add('insult');
    reasons.push('directed insult');
  }

  if (hasSlangInsult && directed && !selfDirected) {
    const base = 0.66;
    const multiBonus = Math.min(0.20, (slangHits - 1) * 0.12);
    score += base + multiBonus;
    categories.add('insult');
    reasons.push('directed slang insult');
  }

  // Check bad-words on both deobfuscated spaced words and raw text
  const words = norm.spaced.split(/\s+/).filter(Boolean);
  const profaneWords = words.filter((w) => profanityFilter.isProfane(w));
  const hasProfanity = profaneWords.length > 0 || profanityFilter.isProfane(raw);
  if (hasProfanity) {
    const count = Math.max(1, profaneWords.length);
    score += directed ? Math.min(0.45, count * 0.22) : Math.min(0.25, count * 0.12);
    categories.add('profanity');
    reasons.push('profanity');
  }

  // Only negative sentiment contributes to toxicity (positive excitement is never penalized)
  const sent = sentimentAnalyzer.analyze(norm.spaced);
  if (sent.score < 0) {
    score += Math.min(0.25, Math.abs(sent.score) * 0.05);
  }

  // Aggressive caps / punctuation when directed or negative
  const letters = raw.replace(/[^A-Za-z]/g, '');
  const capsRatio = letters.length >= 10 ? raw.replace(/[^A-Z]/g, '').length / letters.length : 0;
  const strongPunctuation = /(!{3,}|\?{3,})/.test(raw);
  if (capsRatio > 0.72 && (directed || sent.score < 0)) {
    score += 0.12;
    reasons.push('aggressive caps');
  }
  if (strongPunctuation && directed && sent.score < 0) {
    score += 0.08;
  }

  // Safe context dampeners (gaming banter, self-deprecation, educational/quoted context)
  const isGamingOrPlayful = GAMING_OR_PLAYFUL_CONTEXT.some((re) => re.test(norm.spaced));
  const isEducational = SAFE_EDU_CONTEXT.some((term) => norm.lower.includes(term));

  if (!threatPattern && !hasPassiveAggressive) {
    if (isEducational && !directed) {
      score -= 0.45;
    } else if (isGamingOrPlayful && !hasSevere) {
      score -= 0.25;
    } else if (selfDirected && !hasSevere) {
      score -= 0.30;
    }
  }

  return {
    score: Math.min(1, Math.max(0, Number(score.toFixed(3)))),
    categories: [...categories],
    reasons: [...new Set(reasons)],
    norm,
  };
}

/**
 * Analyze message content locally for toxicity, spam, slang, obfuscated profanity, and harassment (zero AI tokens).
 * @param {string} content - Message content to analyze
 * @param {Object} context - Additional context (channel type, moderationStyle, etc.)
 * @returns {Promise<Object>} Analysis result
 */
export async function analyzeContent(content, context = {}) {
  if (!content || content.trim().length === 0) {
    return {
      isToxic: false,
      score: 0,
      categories: [],
      severity: 'low',
      category: 'clean',
      explanation: 'No content to analyze',
      rewriteSuggestions: [],
      reasoning: '',
      intent: 'clean',
      aiPowered: false,
    };
  }

  const style = context.moderationStyle || 'balanced';
  const threshold = context.threshold ?? STYLE_THRESHOLDS[style] ?? config.bot.toxicityThreshold ?? 0.65;
  const norm = normalizeModerationText(content);
  const cacheKey = `${style}:${threshold}:${norm.collapsedDouble}`;

  if (analysisCache.has(cacheKey)) {
    return analysisCache.get(cacheKey);
  }

  const heuristic = heuristicToxicitySignals(content);
  const score = heuristic.score;
  const isToxic = score >= threshold;
  const categories = heuristic.categories;

  const result = {
    isToxic,
    score,
    categories,
    severity: scoreToSeverity(score),
    category: categories[0] || (isToxic ? 'toxicity' : 'clean'),
    explanation:
      heuristic.reasons.length > 0
        ? `Detected: ${heuristic.reasons.join(', ')}`
        : isToxic
          ? 'Content flagged by automated moderation'
          : 'Message is clean',
    rewriteSuggestions: isToxic
      ? [
          'Try rephrasing your message in a more respectful way',
          'Focus on the topic instead of personal remarks',
        ]
      : [],
    reasoning: heuristic.reasons.length > 0 ? `Local rule match: ${heuristic.reasons.join(', ')}` : 'Clean',
    intent: isToxic ? (categories.includes('threat') ? 'threatening' : 'hostile') : 'normal',
    aiPowered: false,
  };

  if (analysisCache.size >= MAX_CACHE_SIZE) {
    const firstKey = analysisCache.keys().next().value;
    analysisCache.delete(firstKey);
  }
  analysisCache.set(cacheKey, result);

  return result;
}

/**
 * Get moderation context for a channel
 */
export async function getModerationContext(guildId, channelId) {
  try {
    const { ChannelModeration } = await import('../models/ChannelModeration.js');
    const channelSettings = await ChannelModeration.findOne({ guildId, channelId });
    
    return {
      channelType: channelSettings?.channelType || 'general',
      moderationStyle: channelSettings?.moderationStyle || 'balanced',
      enabled: channelSettings?.enabled ?? true,
    };
  } catch (error) {
    return {
      channelType: 'general',
      moderationStyle: 'balanced',
      enabled: true,
    };
  }
}

/**
 * Check if content passes moderation for a specific channel
 */
export async function moderateContent(content, guildId, channelId) {
  const context = await getModerationContext(guildId, channelId);
  
  if (!context.enabled) {
    return {
      allowed: true,
      reason: 'Moderation disabled for this channel',
    };
  }

  const analysis = await analyzeContent(content, context);
  
  return {
    allowed: !analysis.isToxic,
    analysis,
    context,
  };
}

/**
 * Analyze image using Mistral AI (Pixtral)
 */
export async function analyzeImage(imageUrl, context = {}) {
  if (!mistral || !imageUrl) {
    return {
      isToxic: false,
      score: 0,
      categories: [],
      explanation: 'No image to analyze',
    };
  }

  try {
    const promptText = 'Analyze this image for toxicity, NSFW content, gore, hate symbols, or other harmful material. Respond with JSON: { "isToxic": boolean, "score": number (0-1), "categories": ["nsfw", "gore", "hate_symbol", "safe"], "explanation": "string" }';

    // Different Mistral API/client versions expect slightly different image payload shapes.
    const imageChunkVariants = [
      { type: 'image_url', image_url: { image_url: imageUrl } },
      { type: 'image_url', image_url: imageUrl },
      { type: 'image_url', imageUrl: imageUrl },
    ];

    let response = null;
    let lastError = null;

    for (const imageChunk of imageChunkVariants) {
      try {
        response = await mistral.chat({
          model: 'pixtral-12b-2409',
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: promptText },
                imageChunk,
              ],
            },
          ],
          temperature: 0.1,
          max_tokens: 500,
        });
        break;
      } catch (error) {
        lastError = error;
        const statusCode = error?.statusCode || error?.status;
        const message = String(error?.message || '');
        const isPayloadValidationError = statusCode === 422 || /status:\s*422|validation|field required|extra inputs/i.test(message);

        if (!isPayloadValidationError) {
          throw error;
        }
      }
    }

    if (!response && lastError) {
      throw lastError;
    }

    const content = response?.choices?.[0]?.message?.content;
    const aiResponse = Array.isArray(content)
      ? content
          .map((chunk) => {
            if (typeof chunk === 'string') return chunk;
            if (typeof chunk?.text === 'string') return chunk.text;
            if (typeof chunk?.content === 'string') return chunk.content;
            return '';
          })
          .filter(Boolean)
          .join('\n')
      : String(content || '');

    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    const analysis = JSON.parse(jsonMatch ? jsonMatch[0] : aiResponse);
    const score = Number(analysis?.score || 0);

    return {
      isToxic: score >= (config.bot.toxicityThreshold || 0.8),
      score: Number.isFinite(score) ? score : 0,
      categories: Array.isArray(analysis?.categories) ? analysis.categories : [],
      explanation: typeof analysis?.explanation === 'string' ? analysis.explanation : 'Image flagged for review',
      aiPowered: true,
    };
  } catch (error) {
    console.error('Mistral AI image analysis error:', error);
    return { isToxic: false, score: 0, categories: ['error'], explanation: 'AI analysis failed' };
  }
}

export async function moderateImage(imageUrl, guildId, channelId) {
  const context = await getModerationContext(guildId, channelId);
  
  if (!context.enabled) {
    return {
      allowed: true,
      reason: 'Moderation disabled for this channel',
    };
  }

  const analysis = await analyzeImage(imageUrl, context);
  
  return {
    allowed: !analysis.isToxic,
    analysis,
    context,
  };
}

export default {
  analyzeContent,
  getModerationContext,
  moderateContent,
  analyzeImage,
  moderateImage,
};
