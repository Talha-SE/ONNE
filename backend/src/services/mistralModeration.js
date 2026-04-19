import MistralClient from '@mistralai/mistralai';
import { config } from '../config/config.js';

const mistral = config.mistral.apiKey ? new MistralClient(config.mistral.apiKey) : null;

if (!mistral) {
  console.warn('[Mistral] Client not initialized in Moderation Service. API Key missing?');
}

function normalizeModerationText(content = '') {
  const leetMap = {
    '0': 'o',
    '1': 'i',
    '3': 'e',
    '4': 'a',
    '5': 's',
    '7': 't',
    '@': 'a',
    '$': 's',
    '!': 'i',
  };

  const lowered = String(content)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase();
  const leetNormalized = lowered
    .split('')
    .map((ch) => leetMap[ch] || ch)
    .join('');

  // Collapse separators and repeated chars often used to evade filters.
  return leetNormalized
    .replace(/[\s._\-*~`'"]+/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');
}

function scoreToSeverity(score) {
  if (score >= 0.9) return 'critical';
  if (score >= 0.75) return 'high';
  if (score >= 0.5) return 'medium';
  return 'low';
}

function heuristicToxicitySignals(content = '') {
  const original = String(content || '');
  const lower = original.toLowerCase();
  const normalized = normalizeModerationText(original);

  const severeTerms = [
    'kys',
    'killyourself',
    'unaliveyourself',
    'gofuckyourself',
    'retard',
    'faggot',
    'nigger',
    'whore',
    'slut',
  ];
  const harassmentTerms = [
    'stfu',
    'shutup',
    'fuckyou',
    'smd',
    'suckmydick',
    'youresodumb',
    'youaretrash',
    'youreworthless',
    'godie',
    'idiot',
    'moron',
    'loser',
    'bozo',
    'clown',
    'bitch',
    'bastard',
  ];
  const slangInsults = [
    'goofy',
    'cornball',
    'delulu',
    'skillissue',
    'yourewashed',
    'youarewashed',
  ];
  const safetyContextTerms = [
    'example',
    'quoted',
    'quote',
    'dictionary',
    'definition',
    'meaning',
    'what does',
    'moderation',
    'policy',
    'lyrics',
  ];

  const toxicityCategories = [];
  const reasons = [];
  let score = 0;

  const directed = /\b(you|u|ur|youre|you're|your|bro|kid|yall)\b/i.test(lower);
  const threatPattern = /\b(i[' ]?ll|im gonna|i will)\s+(kill|hurt|ruin|destroy)\b/i.test(lower);
  const harassmentPattern = /\b(shut\s*up|stfu|fuck\s*you|go\s*die|go\s*away)\b/i.test(lower);
  const strongPunctuation = /(!{3,}|\?{3,})/.test(lower);
  const capsRatio = original.length > 0 ? (original.replace(/[^A-Z]/g, '').length / Math.max(1, original.replace(/[^A-Za-z]/g, '').length)) : 0;

  const hasSevere = severeTerms.some((term) => normalized.includes(term));
  const hasHarassment = harassmentTerms.some((term) => normalized.includes(term));
  const hasSlangInsult = slangInsults.some((term) => normalized.includes(term));
  const hasAggressiveTone = /(\b(l|loser|bozo|clown)\b.*\b(you|u|ur)\b)|(\b(you|u|ur)\b.*\b(trash|garbage|dumb|stupid)\b)/i.test(lower);

  if (hasSevere) {
    score += 0.78;
    toxicityCategories.push('hate_speech', 'threat');
    reasons.push('severe abusive phrase');
  }
  if (hasHarassment) {
    score += directed ? 0.38 : 0.25;
    toxicityCategories.push('harassment');
    reasons.push('harassment phrase');
  }
  if (hasAggressiveTone) {
    score += 0.22;
    toxicityCategories.push('insult');
    reasons.push('directed insult');
  }
  if (hasSlangInsult && directed) {
    score += 0.16;
    toxicityCategories.push('insult');
    reasons.push('slang-based insult');
  }
  if (threatPattern) {
    score += 0.42;
    toxicityCategories.push('threat');
    reasons.push('threat pattern');
  }
  if (harassmentPattern) {
    score += 0.15;
    toxicityCategories.push('harassment');
  }

  const profanityHits = (lower.match(/\b(fuck|shit|bitch|asshole|mf|motherfucker|dickhead)\b/g) || []).length;
  if (profanityHits > 0) {
    score += Math.min(0.28, profanityHits * 0.1);
    toxicityCategories.push('profanity');
    reasons.push('profanity');
  }

  if (strongPunctuation && directed) {
    score += 0.08;
  }
  if (capsRatio > 0.72 && directed) {
    score += 0.1;
  }

  // Boost if directed insult language is present.
  if (directed && (hasHarassment || hasAggressiveTone || hasSlangInsult || profanityHits > 0 || threatPattern)) {
    score += 0.1;
  }

  // Decrease score for educational/quoted context unless severe language is present.
  const hasSafetyContext = safetyContextTerms.some((term) => lower.includes(term));
  if (hasSafetyContext && !hasSevere && !threatPattern && !directed) {
    score -= 0.12;
  }

  return {
    score: Math.min(1, Math.max(0, score)),
    categories: [...new Set(toxicityCategories)],
    reasons: [...new Set(reasons)],
  };
}

/**
 * Analyze content using Mistral AI for toxicity, spam, and harassment
 * @param {string} content - Message content to analyze
 * @param {Object} context - Additional context (channel type, user history, etc.)
 * @returns {Promise<Object>} Analysis result with rewrite suggestions
 */
export async function analyzeContent(content, context = {}) {
  if (!content || content.trim().length === 0) {
    return {
      isToxic: false,
      score: 0,
      category: 'clean',
      explanation: 'No content to analyze',
      rewriteSuggestions: [],
    };
  }

  if (!mistral) {
    return await basicAnalysis(content);
  }

  try {
    // Escape content to prevent JSON/Prompt injection issues
    const safeContent = content.replace(/"/g, '\\"').replace(/\n/g, ' ');

    const prompt = `You are a sophisticated content moderation AI. Your task is to analyze the following message for toxicity, spam, harassment, hate speech, or inappropriate content.
    
    You must understand context, intent, and nuance.
    
    CONTEXT:
    - Channel Type: ${context.channelType || 'general'}
    - Moderation Style: ${context.moderationStyle || 'balanced'}
    - Message: "${safeContent}"

    INSTRUCTIONS:
    1. Analyze the message for ANY form of toxicity, including subtle insults, passive-aggressiveness, harmful implications, slang attacks, and obfuscated profanity (e.g., leetspeak or separated characters).
    2. Determine the INTENT behind the message (e.g., joking, attacking, informative, frustration).
    3. Assign a toxicity score from 0.0 to 1.0 (1.0 being extremely toxic).
    4. Provide a clear, educational explanation of WHY it was flagged (or why it wasn't).
    
    OUTPUT FORMAT (JSON ONLY):
    {
      "isToxic": boolean (true if score > 0.6),
      "score": number (0.0 - 1.0),
      "categories": ["toxicity", "spam", "harassment", "profanity", "hate_speech", "insult", "threat"],
      "severity": "low" | "medium" | "high" | "critical",
      "explanation": "Clear explanation of the analysis",
      "reasoning": "Detailed reasoning including context and intent analysis",
      "intent": "perceived_intent",
      "rewriteSuggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
    }

    Moderation Rules:
    - ${context.moderationStyle === 'strict' ? 'Be STRICT. Flag even minor rudeness.' : context.moderationStyle === 'lenient' ? 'Be LENIENT. Only flag severe violations.' : 'Be BALANCED. Allow playful banter but flag attacks.'}
    
    Respond with ONLY the JSON object.`;

    const response = await mistral.chat({
      model: config.mistral.model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1, // Lower temperature for more consistent JSON
      max_tokens: 1000,
    });

    const aiResponse = response.choices[0].message.content;
    
    // Parse AI response
    let analysis;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      analysis = JSON.parse(jsonMatch ? jsonMatch[0] : aiResponse);
    } catch (parseError) {
      console.error('[Mistral] JSON Parse Error:', parseError, 'Response:', aiResponse);
      return await basicAnalysis(content);
    }

    // Apply threshold from config if available, otherwise use AI's judgment
    const aiScore = Number(analysis.score || 0);
    const heuristic = heuristicToxicitySignals(content);
    const combinedScore = Math.max(aiScore, heuristic.score);
    const combinedCategories = [...new Set([...(analysis.categories || []), ...heuristic.categories])];

    const threshold = config.bot.toxicityThreshold || 0.8;
    const isToxic = combinedScore >= threshold;

    return {
      isToxic,
      score: combinedScore,
      categories: combinedCategories,
      severity: scoreToSeverity(combinedScore),
      category: combinedCategories?.[0] || 'general',
      explanation: analysis.explanation || (
        heuristic.reasons.length > 0
          ? `Detected: ${heuristic.reasons.slice(0, 2).join(', ')}`
          : 'Content flagged for review'
      ),
      rewriteSuggestions: analysis.rewriteSuggestions || [],
      reasoning: analysis.reasoning || '',
      intent: analysis.intent || 'unknown',
      aiPowered: true,
    };

  } catch (error) {
    console.error('[Mistral] API Error:', error.message);
    // Fall back to basic analysis only on error
    return await basicAnalysis(content);
  }
}

/**
 * Basic fallback analysis when AI is unavailable
 */
async function basicAnalysis(content) {
  const lowerContent = content.toLowerCase();
  
  // Simple keyword detection
  const toxicKeywords = ['hate', 'kill', 'die', 'stupid', 'idiot', 'trash', 'loser'];
  const spamIndicators = /(.)\1{4,}|https?:\/\//gi;
  
  const hasToxicWords = toxicKeywords.some(word => lowerContent.includes(word));
  const hasSpam = spamIndicators.test(content);
  const hasExcessiveCaps = content.replace(/[^A-Z]/g, '').length > content.length * 0.7;
  
  const heuristics = heuristicToxicitySignals(content);
  const score = Math.min(
    1,
    Math.max(
      heuristics.score,
      (hasToxicWords ? 0.4 : 0) + (hasSpam ? 0.3 : 0) + (hasExcessiveCaps ? 0.2 : 0)
    )
  );
  
  return {
    isToxic: score >= config.bot.toxicityThreshold,
    score,
    categories: heuristics.categories.length > 0
      ? heuristics.categories
      : hasToxicWords ? ['toxicity'] : hasSpam ? ['spam'] : [],
    severity: scoreToSeverity(score),
    category: hasToxicWords ? 'Toxicity' : hasSpam ? 'Spam' : 'General',
    explanation: 'Your message was flagged by our automated system.',
    rewriteSuggestions: [
      'Try rephrasing your message in a more respectful way',
      'Consider using more constructive language',
      'Express your thoughts without inflammatory terms',
    ],
    reasoning: 'Basic keyword detection',
    aiPowered: false,
  };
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
