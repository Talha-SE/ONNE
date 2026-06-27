import { EmbedBuilder } from 'discord.js';

// Language → Flag mapping (extended set)
const LANGUAGE_FLAGS = {
  'english': '🇺🇸', 'spanish': '🇪🇸', 'french': '🇫🇷', 'german': '🇩🇪',
  'italian': '🇮🇹', 'portuguese': '🇵🇹', 'russian': '🇷🇺', 'chinese': '🇨🇳',
  'japanese': '🇯🇵', 'korean': '🇰🇷', 'arabic': '🇸🇦', 'hindi': '🇮🇳',
  'dutch': '🇳🇱', 'turkish': '🇹🇷', 'polish': '🇵🇱', 'vietnamese': '🇻🇳',
  'thai': '🇹🇭', 'indonesian': '🇮🇩', 'greek': '🇬🇷', 'swedish': '🇸🇪',
  'norwegian': '🇳🇴', 'danish': '🇩🇰', 'finnish': '🇫🇮', 'czech': '🇨🇿',
  'romanian': '🇷🇴', 'hungarian': '🇭🇺', 'ukrainian': '🇺🇦', 'hebrew': '🇮🇱',
  'bengali': '🇧🇩', 'tamil': '🇮🇳', 'telugu': '🇮🇳', 'marathi': '🇮🇳',
  'urdu': '🇵🇰', 'swahili': '🇹🇿', 'persian': '🇮🇷', 'malay': '🇲🇾',
  'tagalog': '🇵🇭', 'slovak': '🇸🇰', 'croatian': '🇭🇷', 'bulgarian': '🇧🇬',
  'serbian': '🇷🇸', 'slovenian': '🇸🇮', 'lithuanian': '🇱🇹', 'latvian': '🇱🇻',
  'estonian': '🇪🇪', 'afrikaans': '🇿🇦', 'albanian': '🇦🇱', 'basque': '🇪🇸',
  'catalan': '🇪🇸', 'galician': '🇪🇸', 'icelandic': '🇮🇸', 'irish': '🇮🇪',
  'welsh': '🇬🇧', 'maltese': '🇲🇹', 'georgian': '🇬🇪', 'armenian': '🇦🇲',
  'kazakh': '🇰🇿', 'uzbek': '🇺🇿', 'kyrgyz:': '🇰🇬', 'nepali': '🇳🇵',
  'sinhala': '🇱🇰', 'khmer': '🇰🇭', 'lao': '🇱🇦', 'burmese': '🇲🇲',
  'mongolian': '🇲🇳', 'tibetan': '🇨🇳', 'amharic': '🇪🇹', 'yoruba': '🇳🇬',
  'igbo': '🇳🇬', 'hausa': '🇳🇬', 'zulu': '🇿🇦', 'xhosa': '🇿🇦',
};

/**
 * Get flag emoji for a language name
 */
export function getFlag(lang) {
  if (!lang) return '🌐';
  return LANGUAGE_FLAGS[lang.toLowerCase().trim()] || '🌐';
}

/**
 * Build a "no sidebar" translation embed card.
 * Style: dark embed with no colored left bar, clean fields, footer with timestamp.
 *
 * @param {Object} options
 * @param {string} options.originalText  – The original message text (truncated for display)
 * @param {Array}  options.translations  – Array of { lang, translated } objects
 * @param {Object} options.author        – Discord User object of the message author
 * @param {Object} [options.channel]     – Discord Channel object (optional)
 * @returns {EmbedBuilder}
 */
export function buildTranslationCard({ originalText, translations, author, channel }) {
  // Truncate original text for display
  const maxOriginalLen = 120;
  const displayOriginal = originalText.length > maxOriginalLen
    ? originalText.substring(0, maxOriginalLen) + '…'
    : originalText;

  const embed = new EmbedBuilder()
    // ⚠️ NO .setColor() — this removes the colored left sidebar,
    // giving the clean "no vertical line" look like the Vulcan bot card.
    .setTitle('🌐 Translations')
    .setDescription(`> ${displayOriginal}`)
    .setTimestamp();

  // Add each translation as a clean field
  for (const t of translations) {
    const flag = getFlag(t.lang);
    const langName = t.lang.charAt(0).toUpperCase() + t.lang.slice(1);
    const translatedText = t.translated.length > 300
      ? t.translated.substring(0, 300) + '…'
      : t.translated;

    embed.addFields({
      name: `${flag} ${langName}`,
      value: translatedText,
      inline: false,
    });
  }

  // Footer: like the Vulcan bot's "Stock Change in - 10 hours ago"
  const footerParts = [];
  if (author) footerParts.push(`Requested by ${author.username}`);
  if (channel) footerParts.push(`#${channel.name}`);

  if (footerParts.length > 0) {
    embed.setFooter({ text: footerParts.join(' • ') });
  }

  return embed;
}

/**
 * Build a compact single-line translation card (for single language).
 * Same no-sidebar style but more compact.
 *
 * @param {Object} options
 * @param {string} options.originalText
 * @param {Object} options.translation   – { lang, translated }
 * @param {Object} options.author
 * @returns {EmbedBuilder}
 */
export function buildCompactTranslationCard({ originalText, translation, author }) {
  const maxLen = 200;
  const displayOriginal = originalText.length > maxLen
    ? originalText.substring(0, maxLen) + '…'
    : originalText;

  const flag = getFlag(translation.lang);
  const langName = translation.lang.charAt(0).toUpperCase() + translation.lang.slice(1);

  const embed = new EmbedBuilder()
    .setTitle(`${flag} ${langName} Translation`)
    .setDescription(`> ${displayOriginal}\n\n**Translation:**\n${translation.translated}`)
    .setTimestamp();

  if (author) {
    embed.setFooter({ text: `Translated for ${author.username}` });
  }

  return embed;
}
