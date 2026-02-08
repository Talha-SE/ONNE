import Filter from 'bad-words';
import Sentiment from 'sentiment';
import { config } from '../config/config.js';

const filter = new Filter();
const sentiment = new Sentiment();

/**
 * Detect toxicity in a message
 * @param {string} content - Message content to analyze
 * @returns {Promise<Object>} Toxicity analysis result
 */
export async function detectToxicity(content) {
  if (!content || content.trim().length === 0) {
    return {
      isToxic: false,
      score: 0,
      category: 'clean',
      explanation: 'No content to analyze',
    };
  }

  const analysis = {
    isToxic: false,
    score: 0,
    category: 'clean',
    explanation: '',
    details: {},
  };

  try {
    // Check for profanity
    const hasProfanity = filter.isProfane(content);
    let profanityScore = 0;

    if (hasProfanity) {
      const words = content.toLowerCase().split(/\s+/);
      const profaneWords = words.filter(word => filter.isProfane(word));
      profanityScore = Math.min(profaneWords.length / words.length, 1);
      
      analysis.details.profanity = {
        detected: true,
        count: profaneWords.length,
      };
    }

    // Analyze sentiment
    const sentimentResult = sentiment.analyze(content);
    const sentimentScore = sentimentResult.score;
    const normalizedSentiment = Math.abs(sentimentScore) / 10; // Normalize to 0-1
    
    analysis.details.sentiment = {
      score: sentimentScore,
      comparative: sentimentResult.comparative,
      tokens: sentimentResult.tokens,
    };

    // Check for aggressive patterns
    const aggressivePatterns = [
      /\bkill\s+(your)?self\b/i,
      /\bdie\b/i,
      /\bhate\s+you\b/i,
      /\bstupid\b/i,
      /\bidiot\b/i,
      /\bloser\b/i,
      /\bloser\b/i,
      /\bshut\s+up\b/i,
      /!!!{2,}/,
      /[A-Z]{5,}/, // All caps
    ];

    const aggressiveMatches = aggressivePatterns.filter(pattern => pattern.test(content));
    const aggressiveScore = Math.min(aggressiveMatches.length / 3, 1);

    analysis.details.aggressive = {
      detected: aggressiveMatches.length > 0,
      matchCount: aggressiveMatches.length,
    };

    // Calculate overall toxicity score
    const weights = {
      profanity: 0.4,
      sentiment: 0.3,
      aggressive: 0.3,
    };

    analysis.score = 
      (profanityScore * weights.profanity) +
      (normalizedSentiment * weights.sentiment) +
      (aggressiveScore * weights.aggressive);

    // Determine if toxic based on threshold
    analysis.isToxic = analysis.score >= config.bot.toxicityThreshold;

    // Categorize and explain
    if (analysis.isToxic) {
      if (profanityScore > 0.3) {
        analysis.category = 'Profanity';
        analysis.explanation = 'Your message contains inappropriate language or profanity that violates our community guidelines.';
      } else if (sentimentScore < -3) {
        analysis.category = 'Negative/Hostile';
        analysis.explanation = 'Your message has a very negative or hostile tone that may be harmful to others.';
      } else if (aggressiveScore > 0.3) {
        analysis.category = 'Aggressive Language';
        analysis.explanation = 'Your message contains aggressive or threatening language that is not acceptable.';
      } else {
        analysis.category = 'General Toxicity';
        analysis.explanation = 'Your message was flagged for potentially toxic content.';
      }
    } else {
      analysis.explanation = 'Message appears to be appropriate.';
    }

  } catch (error) {
    console.error('Error in toxicity detection:', error);
    // Fail open - don't block messages on errors
    return {
      isToxic: false,
      score: 0,
      category: 'error',
      explanation: 'Analysis error',
    };
  }

  return analysis;
}

/**
 * Get toxicity statistics for a guild
 * @param {string} guildId - Guild ID
 * @param {Date} startDate - Start date for stats
 * @returns {Promise<Object>} Toxicity statistics
 */
export async function getToxicityStats(guildId, startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)) {
  // This would query a ToxicityLog model if we were storing toxic message data
  // For now, return placeholder
  return {
    totalDetections: 0,
    categories: {},
    trend: [],
  };
}
