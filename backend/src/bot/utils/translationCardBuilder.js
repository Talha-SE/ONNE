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

// Container V2 accent color (soft blue)
const ACCENT_COLOR = 0x5865F2;

/**
 * Get flag emoji for a language name
 */
export function getFlag(lang) {
  if (!lang) return '🌐';
  return LANGUAGE_FLAGS[lang.toLowerCase().trim()] || '🌐';
}

/**
 * Build a Container V2 translation card (no embed sidebar).
 * Uses Components V2 with type 17 (Container) + type 10 (Text Display).
 *
 * @param {Object} options
 * @param {string} options.originalText  – The original message text (truncated for display)
 * @param {Array}  options.translations  – Array of { lang, translated } objects
 * @param {Object} options.author        – Discord User object of the message author
 * @param {Object} [options.channel]     – Discord Channel object (optional)
 * @returns {Object} Payload with flags and components
 */
export function buildTranslationCard({ originalText, translations, author, channel }) {
  const maxOriginalLen = 120;
  const displayOriginal = originalText.length > maxOriginalLen
    ? originalText.substring(0, maxOriginalLen) + '…'
    : originalText;

  const innerComponents = [
    { type: 10, content: `**🌐 Translations**` },
    { type: 10, content: `> ${displayOriginal}` },
  ];

  // Separator between original and translations
  innerComponents.push({ type: 14, spacing: 1, divider: true });

  // Each translation as a Text Display block
  for (const t of translations) {
    const flag = getFlag(t.lang);
    const langName = t.lang.charAt(0).toUpperCase() + t.lang.slice(1);
    const translatedText = t.translated.length > 300
      ? t.translated.substring(0, 300) + '…'
      : t.translated;

    innerComponents.push({
      type: 10,
      content: `${flag} **${langName}**\n${translatedText}`,
    });
  }

  // Footer text
  const footerParts = [];
  if (author) footerParts.push(`Requested by ${author.username}`);
  if (channel) footerParts.push(`#${channel.name}`);
  if (footerParts.length > 0) {
    innerComponents.push({ type: 14, spacing: 1, divider: true });
    innerComponents.push({
      type: 10,
      content: `-# ${footerParts.join(' • ')}`,
    });
  }

  return {
    flags: 32768, // IS_COMPONENTS_V2
    components: [
      {
        type: 17, // Container
        accent_color: ACCENT_COLOR,
        components: innerComponents,
      },
    ],
  };
}

/**
 * Build a compact Container V2 translation card (single language).
 *
 * @param {Object} options
 * @param {string} options.originalText
 * @param {Object} options.translation   – { lang, translated }
 * @param {Object} options.author
 * @returns {Object} Payload with flags and components
 */
export function buildCompactTranslationCard({ originalText, translation, author }) {
  const maxLen = 200;
  const displayOriginal = originalText.length > maxLen
    ? originalText.substring(0, maxLen) + '…'
    : originalText;

  const flag = getFlag(translation.lang);
  const langName = translation.lang.charAt(0).toUpperCase() + translation.lang.slice(1);

  const innerComponents = [
    { type: 10, content: `${flag} **${langName} Translation**` },
    { type: 10, content: `> ${displayOriginal}` },
    { type: 14, spacing: 1, divider: true },
    { type: 10, content: `**Translation:**\n${translation.translated}` },
  ];

  if (author) {
    innerComponents.push({ type: 14, spacing: 1, divider: true });
    innerComponents.push({
      type: 10,
      content: `-# Translated for ${author.username}`,
    });
  }

  return {
    flags: 32768, // IS_COMPONENTS_V2
    components: [
      {
        type: 17, // Container
        accent_color: ACCENT_COLOR,
        components: innerComponents,
      },
    ],
  };
}
