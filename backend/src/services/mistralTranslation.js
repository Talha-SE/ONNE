import MistralClient from '@mistralai/mistralai';
import { config } from '../config/config.js';

const mistral = config.mistral.apiKey ? new MistralClient(config.mistral.apiKey) : null;

if (!mistral) {
  console.warn('[Mistral] Client not initialized. API Key missing?');
}

/**
 * Translate content into multiple languages using a single Mistral AI call
 * @param {string} content - Text to translate
 * @param {string[]} targetLanguages - Array of target languages
 * @param {string} modelSize - small, medium, large
 * @returns {Promise<Object[]>} Array of { lang, translated } objects
 */
export async function translateContentBatch(content, targetLanguages, modelSize = 'small') {
  console.log(`[Translation] Request: "${content.substring(0, 50)}..." to [${targetLanguages.join(', ')}]`);
  
  if (!mistral || !content || !targetLanguages || targetLanguages.length === 0) {
    console.warn('[Translation] Skipped: Invalid input or missing Mistral client');
    return [];
  }

  const modelMap = {
    'small': 'open-mistral-7b',      // Changed from mistral-small-latest (paid) to open-mistral-7b (free tier friendly)
    'medium': 'open-mixtral-8x7b',   // Changed to open-mixtral-8x7b
    'large': 'mistral-large-latest'  // Keep large as is
  };

  const model = modelMap[modelSize] || 'open-mistral-7b';

  try {
    const prompt = `You are a professional translator. Task: Translate the exact meaning of the input text into these languages: ${targetLanguages.join(', ')}.

STRICT INSTRUCTIONS:
1. Return ONLY a valid JSON array of objects.
2. Each object must have "lang" (language name) and "translated" (translated text).
3. ACCURACY IS PARAMOUNT. Do NOT add polite phrases, conversational filler, or extra context.
4. If the input is short (e.g., "yeas", "hi"), translate it directly and simply (e.g., "yes", "hello"). Do NOT expand it into a full sentence like "Sure, let's proceed".
5. If the target language is the same as the source, return the text with corrected grammar/spelling only.
6. NO Markdown, NO code blocks. Just the raw JSON string.
7. You MUST provide a translation for EVERY target language requested, even if it matches the source language.

Input Text: "${content.substring(0, 5000)}"`;

    const response = await mistral.chat({
      model: model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    });

    let resultText = response.choices[0].message.content.trim();
    
    // Sometimes models wrap JSON in code blocks despite instructions
    if (resultText.includes('```')) {
      resultText = resultText.replace(/```json|```/g, '').trim();
    }

    try {
      // Robust JSON extraction: Find the first '[' and last ']'
      const firstBracket = resultText.indexOf('[');
      const lastBracket = resultText.lastIndexOf(']');
      
      if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
        resultText = resultText.substring(firstBracket, lastBracket + 1);
      }

      // Sanitize: JSON.parse fails on literal newlines inside string values.
      // We find all string literals (content between double quotes) and escape literal newlines within them.
      const sanitizedText = resultText.replace(/"((?:[^"\\]|\\.)*)"/g, (match, p1) => {
        // Replace literal newlines, carriage returns, and tabs with their escaped versions
        const escaped = p1
          .replace(/\n/g, '\\n')
          .replace(/\r/g, '\\r')
          .replace(/\t/g, '\\t');
        return `"${escaped}"`;
      });

      const parsed = JSON.parse(sanitizedText);
      const translations = Array.isArray(parsed) ? parsed : (parsed.translations || parsed.results || []);
      
      return translations.map(t => ({
        lang: t.lang || t.language || 'Unknown',
        translated: t.translated || t.text || t.content || ''
      }));
    } catch (parseError) {
      console.error('Failed to parse Mistral batch translation JSON. Error:', parseError.message);
      console.error('Raw result preview:', resultText.substring(0, 100) + '...');
      return [];
    }

  } catch (error) {
    console.error('Mistral AI batch translation error:', error);
    if (error.response) {
       console.error('Mistral API Response:', error.response.status, error.response.data);
    }
    return [];
  }
}

export default {
  translateContentBatch
};
