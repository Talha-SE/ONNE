
export const languageOptions = [
  { value: 'en', label: 'English (English)', flagCode: 'us' },
  { value: 'es', label: 'Spanish (Español)', flagCode: 'es' },
  { value: 'fr', label: 'French (Français)', flagCode: 'fr' },
  { value: 'de', label: 'German (Deutsch)', flagCode: 'de' },
  { value: 'pt', label: 'Portuguese (Português)', flagCode: 'pt' },
  { value: 'ru', label: 'Russian (Русский)', flagCode: 'ru' },
  { value: 'ja', label: 'Japanese (日本語)', flagCode: 'jp' },
  { value: 'ko', label: 'Korean (한국어)', flagCode: 'kr' },
  { value: 'zh', label: 'Chinese (中文)', flagCode: 'cn' },
  { value: 'ar', label: 'Arabic (العربية)', flagCode: 'sa' },
  { value: 'tr', label: 'Turkish (Türkçe)', flagCode: 'tr' }
];

export const supportedLanguageCodes = new Set(languageOptions.map((option) => option.value));

export const countryToLanguageMap: Record<string, string> = {
  US: 'en', GB: 'en', CA: 'en', AU: 'en', NZ: 'en', IE: 'en', SG: 'en',
  ES: 'es', MX: 'es', AR: 'es', CL: 'es', CO: 'es', PE: 'es', VE: 'es',
  FR: 'fr', BE: 'fr',
  DE: 'de', AT: 'de', CH: 'de',
  PT: 'pt', BR: 'pt',
  RU: 'ru', UA: 'ru', KZ: 'ru',
  JP: 'ja',
  KR: 'ko',
  CN: 'zh', HK: 'zh', TW: 'zh', MO: 'zh',
  AE: 'ar', SA: 'ar', EG: 'ar', MA: 'ar', DZ: 'ar',
  TR: 'tr'
};

export const normalizeLanguageCode = (code: string | undefined | null) => {
  if (!code) return null;
  const sanitized = code.trim().toLowerCase();
  if (sanitized.startsWith('zh')) return 'zh';
  if (sanitized.startsWith('pt')) return 'pt';
  if (sanitized.startsWith('en')) return 'en';
  if (sanitized.startsWith('es')) return 'es';
  if (sanitized.startsWith('ar')) return 'ar';
  if (sanitized.startsWith('ru')) return 'ru';
  if (sanitized.startsWith('ja')) return 'ja';
  if (sanitized.startsWith('ko')) return 'ko';
  if (sanitized.startsWith('fr')) return 'fr';
  if (sanitized.startsWith('de')) return 'de';
  if (sanitized.startsWith('tr')) return 'tr';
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
