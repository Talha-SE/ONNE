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
 * Build a Container V2 translation card (no embed sidebar).
 * Uses Components V2 with type 17 (Container) + type 10 (Text Display).
 *
 * @param {Object} options
 * @param {Array}  options.translations  – Array of { lang, translated } objects
 * @returns {Object} Payload with flags and components
 */
export function buildTranslationCard({ translations }) {
  // Only show each translation — no title, no original text, no footer
  const innerComponents = [];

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

  return {
    flags: 32768, // IS_COMPONENTS_V2
    components: [
      {
        type: 17, // Container (no accent — no sidebar line)
        components: innerComponents,
      },
    ],
  };
}

/**
 * Build a compact Container V2 translation card (single language).
 *
 * @param {Object} options
 * @param {Object} options.translation   – { lang, translated }
 * @returns {Object} Payload with flags and components
 */
export function buildCompactTranslationCard({ translation }) {
  const flag = getFlag(translation.lang);
  const langName = translation.lang.charAt(0).toUpperCase() + translation.lang.slice(1);

  const innerComponents = [
    {
      type: 10,
      content: `${flag} **${langName}**\n${translation.translated}`,
    },
  ];

  return {
    flags: 32768, // IS_COMPONENTS_V2
    components: [
      {
        type: 17, // Container (no accent — no sidebar line)
        components: innerComponents,
      },
    ],
  };
}
