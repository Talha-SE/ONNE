
export const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
  { value: 'ru', label: 'Русский' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'zh-CN', label: '中文 (简体)' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'ur', label: 'اردو' },
  { value: 'ar', label: 'العربية' }
];

export const supportedLanguageCodes = new Set(languageOptions.map((option) => option.value));

export const countryToLanguageMap: Record<string, string> = {
  US: 'en', GB: 'en', CA: 'en', AU: 'en', NZ: 'en', IE: 'en', SG: 'en',
  IN: 'hi', PK: 'ur', BD: 'hi',
  ES: 'es', MX: 'es', AR: 'es', CL: 'es', CO: 'es', PE: 'es', VE: 'es',
  FR: 'fr', BE: 'fr',
  DE: 'de', AT: 'de', CH: 'de',
  IT: 'it',
  PT: 'pt', BR: 'pt',
  RU: 'ru', UA: 'ru', KZ: 'ru',
  JP: 'ja',
  KR: 'ko',
  CN: 'zh-CN', HK: 'zh-CN', TW: 'zh-CN', MO: 'zh-CN',
  AE: 'ar', SA: 'ar', EG: 'ar', MA: 'ar', DZ: 'ar'
};

export const normalizeLanguageCode = (code: string | undefined | null) => {
  if (!code) return null;
  const sanitized = code.trim().toLowerCase();
  if (sanitized.startsWith('zh')) return 'zh-CN';
  if (sanitized.startsWith('pt')) return 'pt';
  if (sanitized.startsWith('en')) return 'en';
  if (sanitized.startsWith('es')) return 'es';
  if (sanitized.startsWith('hi')) return 'hi';
  if (sanitized.startsWith('ur')) return 'ur';
  if (sanitized.startsWith('ar')) return 'ar';
  if (sanitized.startsWith('ru')) return 'ru';
  if (sanitized.startsWith('ja')) return 'ja';
  if (sanitized.startsWith('ko')) return 'ko';
  if (sanitized.startsWith('fr')) return 'fr';
  if (sanitized.startsWith('de')) return 'de';
  if (sanitized.startsWith('it')) return 'it';
  return sanitized;
};

export const resolveLanguageFromIpwho = (geoData: any) => {
  if (!geoData) return null;
  const { country_code: countryCode } = geoData;

  if (countryCode) {
    const normalizedCountry = countryCode.toUpperCase();
    const mappedLanguage = countryToLanguageMap[normalizedCountry];
    if (mappedLanguage && supportedLanguageCodes.has(mappedLanguage)) {
      return mappedLanguage;
    }
  }
  return null;
};

export const resolveLanguageFromNavigator = () => {
  if (typeof navigator === 'undefined') return null;
  const sources = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
    (navigator as any).userLanguage
  ].filter(Boolean);

  for (const source of sources) {
    const normalized = normalizeLanguageCode(source);
    if (normalized && supportedLanguageCodes.has(normalized)) return normalized;
  }
  return null;
};
