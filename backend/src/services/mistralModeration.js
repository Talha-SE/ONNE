import MistralClient from '@mistralai/mistralai';
import { config } from '../config/config.js';

const mistral = config.mistral.apiKey ? new MistralClient(config.mistral.apiKey) : null;

if (!mistral) {
  console.warn('[Mistral] Client not initialized in Moderation Service. API Key missing?');
}

/**
 * Analyze content using Mistral AI for toxicity, spam, and harassment
 * @param {string} content - Message content to analyze
 * @param {Object} context - Additional context (channel type, user history, etc.)
 * @returns {Promise<Object>} Analysis result with rewrite suggestions
 */
export async function analyzeContent(content, context = {}) {
  if (!mistral || !content || content.trim().length === 0) {
    console.warn('[Mistral] AI Moderation Skipped: Missing API Key or Empty Content');
    return {
      isToxic: false,
      score: 0,
      category: 'clean',
      explanation: 'No content to analyze or AI service unavailable',
      rewriteSuggestions: [],
    };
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
    1. Analyze the message for ANY form of toxicity, including subtle insults, passive-aggressiveness, or harmful implications.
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
    const threshold = config.bot.toxicityThreshold || 0.8;
    const isToxic = analysis.score >= threshold;

    return {
      isToxic,
      score: analysis.score,
      categories: analysis.categories || [],
      severity: analysis.severity || 'low',
      category: analysis.categories?.[0] || 'general',
      explanation: analysis.explanation || 'Content flagged for review',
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
  
  const score = (hasToxicWords ? 0.4 : 0) + (hasSpam ? 0.3 : 0) + (hasExcessiveCaps ? 0.2 : 0);
  
  return {
    isToxic: score >= config.bot.toxicityThreshold,
    score,
    categories: hasToxicWords ? ['toxicity'] : hasSpam ? ['spam'] : [],
    severity: score > 0.8 ? 'high' : score > 0.6 ? 'medium' : 'low',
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
    const response = await mistral.chat({
      model: 'pixtral-12b-2409',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyze this image for toxicity, NSFW content, gore, hate symbols, or other harmful material. Respond with JSON: { "isToxic": boolean, "score": number (0-1), "categories": ["nsfw", "gore", "hate_symbol", "safe"], "explanation": "string" }' },
            { type: 'image_url', imageUrl: imageUrl }
          ]
        }
      ],
      temperature: 0.1,
      max_tokens: 500,
    });

    const aiResponse = response.choices[0].message.content;
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    const analysis = JSON.parse(jsonMatch ? jsonMatch[0] : aiResponse);

    return {
      isToxic: analysis.score >= (config.bot.toxicityThreshold || 0.8),
      score: analysis.score,
      categories: analysis.categories || [],
      explanation: analysis.explanation || 'Image flagged for review',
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
