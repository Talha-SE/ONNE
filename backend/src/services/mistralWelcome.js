import Mistral from '@mistralai/mistralai';
import { config } from '../config/config.js';

const mistral = config.mistral.apiKey ? new Mistral(config.mistral.apiKey) : null;

/**
 * Generate a welcome message using Mistral AI
 * @param {Object} member - The Discord member object
 * @param {string} serverName - The name of the server
 * @returns {Promise<string>} The generated welcome message
 */
export async function generateWelcomeMessage(member, serverName) {
  if (!mistral) {
    console.warn('Mistral AI client not initialized (missing API key)');
    return null;
  }

  try {
    const prompt = `You are a friendly and welcoming AI assistant for a Discord server named "${serverName}".
A new member named "${member.user.username}" has just joined.
Generate a short, warm, and engaging welcome message for them.
Do not mention that you are an AI or a bot unless necessary for context, and definitely do not mention "Mistral".
Keep it under 200 characters if possible, or at least concise.
Feel free to use emojis.

User: ${member.user.username}
Server: ${serverName}

Message:`;

    const response = await mistral.chat({
      model: 'mistral-small-latest',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 150,
    });

    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error('Error generating AI welcome message:', error);
    return null;
  }
}

export default {
  generateWelcomeMessage,
};
