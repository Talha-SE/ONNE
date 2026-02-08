import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Check, X, ChevronDown, Loader2, MapPin } from 'lucide-react';
import clsx from 'clsx';

// --- Constants & Helpers ---

const languageOptions = [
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

const supportedLanguageCodes = new Set(languageOptions.map((option) => option.value));

const countryToLanguageMap: Record<string, string> = {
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

const normalizeLanguageCode = (code: string | undefined | null) => {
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

const resolveLanguageFromIpwho = (geoData: any) => {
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

const resolveLanguageFromNavigator = () => {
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

// --- Component ---

export default function LanguageSettings() {
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        return localStorage.getItem('user-language') || 'en';
      }
    } catch (e) { console.error(e); }
    return 'en';
  });

  const [autoDetectEnabled, setAutoDetectEnabled] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        return localStorage.getItem('auto-detect-enabled') !== 'false';
      }
    } catch (e) { console.error(e); }
    return true;
  });

  const [pendingLanguage, setPendingLanguage] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);

  // Listen for external changes (e.g. from Detector)
  useEffect(() => {
    const handleLanguageChange = (e: CustomEvent) => {
      setSelectedLanguage(e.detail);
    };
    window.addEventListener('language-change', handleLanguageChange as EventListener);
    return () => window.removeEventListener('language-change', handleLanguageChange as EventListener);
  }, []);

  const detectLanguage = useCallback(async () => {
    if (!autoDetectEnabled) return;

    setIsDetecting(true);
    try {
      // 1. Try IP Geolocation
      const response = await fetch('https://ipwho.is/');
      if (!response.ok) throw new Error('IP detection failed');
      
      const data = await response.json();
      const detectedFromIp = resolveLanguageFromIpwho(data);

      if (detectedFromIp && detectedFromIp !== selectedLanguage) {
        setPendingLanguage(detectedFromIp);
        setIsDetecting(false);
        return;
      }

      // 2. Fallback to Navigator if IP yielded nothing or same language
      const detectedFromNav = resolveLanguageFromNavigator();
      if (detectedFromNav && detectedFromNav !== selectedLanguage) {
         // Optionally confirm for navigator too, or just auto-switch? 
         // User asked for "using ip to identify location... make sure it is working... ask for confirmation"
         // We will only confirm if it changes.
         setPendingLanguage(detectedFromNav);
      }

    } catch (error) {
      console.error('Language detection failed:', error);
      // Fallback
      const detectedFromNav = resolveLanguageFromNavigator();
      if (detectedFromNav && detectedFromNav !== selectedLanguage) {
         setPendingLanguage(detectedFromNav);
      }
    } finally {
      setIsDetecting(false);
    }
  }, [autoDetectEnabled, selectedLanguage]);

  useEffect(() => {
    if (autoDetectEnabled) {
      detectLanguage();
    } else {
      setPendingLanguage(null);
    }
  }, [autoDetectEnabled, detectLanguage]);

  const handleManualChange = (val: string) => {
    setSelectedLanguage(val);
    setPendingLanguage(null);
    localStorage.setItem('user-language', val);
    localStorage.setItem('language-approved', 'true');

    // Notify Detector
    window.dispatchEvent(new CustomEvent('language-change', { detail: val }));

    if (val === 'en') {
        // Clear Google Translate cookie
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + window.location.hostname;
        window.location.reload();
    }
  };

  const confirmLanguage = () => {
    if (pendingLanguage) {
      handleManualChange(pendingLanguage);
    }
  };

  const dismissConfirmation = () => {
    setPendingLanguage(null);
  };

  const toggleAutoDetect = () => {
    const newState = !autoDetectEnabled;
    setAutoDetectEnabled(newState);
    localStorage.setItem('auto-detect-enabled', String(newState));
    // Notify Detector
    window.dispatchEvent(new CustomEvent('auto-detect-change', { detail: newState }));
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm transition-shadow hover:shadow-md p-6">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-lg dark:text-white">Dashboard Language</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Manage language preferences and auto-detection</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
             <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Auto-detect</label>
             <button 
               onClick={toggleAutoDetect}
               className={clsx(
                 "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
                 autoDetectEnabled ? "bg-indigo-600" : "bg-gray-200 dark:bg-gray-700"
               )}
             >
               <span className={clsx(
                 "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                 autoDetectEnabled ? "translate-x-6" : "translate-x-1"
               )} />
             </button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="w-full sm:w-1/2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Current Language
                </label>
                <div className="relative">
                    <select
                        value={selectedLanguage}
                        onChange={(e) => handleManualChange(e.target.value)}
                        className="block w-full rounded-lg border-gray-300 border dark:border-gray-600 bg-white dark:bg-slate-900 py-2.5 pl-3 pr-10 text-base focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm dark:text-white appearance-none"
                    >
                        {languageOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                        <ChevronDown className="h-4 w-4" />
                    </div>
                </div>
            </div>

            <div className="w-full sm:w-1/2">
               {isDetecting ? (
                 <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-gray-700">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                    <span className="text-sm text-gray-500 dark:text-gray-400">Detecting location...</span>
                 </div>
               ) : autoDetectEnabled && (
                 <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-gray-700">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        Location-based detection active
                    </span>
                 </div>
               )}
            </div>
        </div>

        <AnimatePresence>
          {pendingLanguage && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-lg p-4 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-indigo-900 dark:text-indigo-100 font-medium">
                    We detected you're in a region where <span className="font-bold">{languageOptions.find(o => o.value === pendingLanguage)?.label}</span> is spoken.
                  </p>
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-1">
                    Would you like to switch your dashboard language?
                  </p>
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      onClick={confirmLanguage}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-md transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Switch to {languageOptions.find(o => o.value === pendingLanguage)?.label}
                    </button>
                    <button
                      onClick={dismissConfirmation}
                      className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 text-xs font-medium rounded-md transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Keep Current
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
