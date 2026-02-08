import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Check, X, Loader2 } from 'lucide-react';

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

const resolveLanguageFromGeo = (geoData: any) => {
  if (!geoData) return null;
  const { country_code: countryCode, languages } = geoData;

  if (countryCode) {
    const normalizedCountry = countryCode.toUpperCase();
    const mappedLanguage = countryToLanguageMap[normalizedCountry];
    if (mappedLanguage && supportedLanguageCodes.has(mappedLanguage)) {
      return mappedLanguage;
    }
  }

  if (languages) {
    const preferred = languages
      .split(',')
      .map((languageToken: string) => normalizeLanguageCode(languageToken.split(';')[0]))
      .find((languageCandidate: string) => languageCandidate && supportedLanguageCodes.has(languageCandidate));
    if (preferred) return preferred;
  }
  return null;
};

const resolveLanguageFromIpwho = (geoData: any) => {
  if (!geoData) return null;
  const { country_code: countryCode, languages } = geoData;

  if (countryCode) {
    const normalizedCountry = countryCode.toUpperCase();
    const mappedLanguage = countryToLanguageMap[normalizedCountry];
    if (mappedLanguage && supportedLanguageCodes.has(mappedLanguage)) {
      return mappedLanguage;
    }
  }

  if (Array.isArray(languages)) {
    const preferred = languages
      .map((entry: any) => normalizeLanguageCode(entry?.code))
      .find((languageCandidate: string) => languageCandidate && supportedLanguageCodes.has(languageCandidate));
    if (preferred) return preferred;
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

export default function LanguageDetector() {
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [showApprovalPopup, setShowApprovalPopup] = useState(false);
  const [translateReady, setTranslateReady] = useState(false);
  const [autoDetectEnabled, setAutoDetectEnabled] = useState(true);
  
  const translateInstanceRef = useRef<any>(null);

  // Load initial state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedLang = localStorage.getItem('user-language') || 'en';
      const storedAuto = localStorage.getItem('auto-detect-enabled') !== 'false';
      setSelectedLanguage(storedLang);
      setAutoDetectEnabled(storedAuto);
    }
  }, []);

  // Listen for custom events from LanguageSettings
  useEffect(() => {
    const handleLanguageChange = (e: CustomEvent) => {
      setSelectedLanguage(e.detail);
    };
    const handleAutoDetectChange = (e: CustomEvent) => {
      setAutoDetectEnabled(e.detail);
    };

    window.addEventListener('language-change', handleLanguageChange as EventListener);
    window.addEventListener('auto-detect-change', handleAutoDetectChange as EventListener);

    return () => {
      window.removeEventListener('language-change', handleLanguageChange as EventListener);
      window.removeEventListener('auto-detect-change', handleAutoDetectChange as EventListener);
    };
  }, []);

  // Google Translate Script Injection
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initTranslateElement = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const google = (window as any).google;
      if (!google || !google.translate || translateInstanceRef.current) return;
      
      translateInstanceRef.current = new google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,es,fr,de,it,pt,ru,ja,ko,zh-CN,hi,ur,ar',
          autoDisplay: false,
          layout: google.translate.TranslateElement.InlineLayout.HORIZONTAL
        },
        'google_translate_element'
      );
      setTranslateReady(true);
    };

    (window as any).initGoogleTranslate = () => initTranslateElement();

    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=initGoogleTranslate';
      script.defer = true;
      document.body.appendChild(script);
    } else {
      initTranslateElement();
    }

    // Hide Google artifacts style
    const styleId = 'google-translate-overrides';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        .goog-te-banner-frame, 
        .goog-te-balloon-frame, 
        #goog-gt-tt, 
        .goog-te-gadget-icon,
        .goog-logo-link,
        img.goog-te-gadget-icon,
        .goog-te-gadget-simple .goog-te-menu-value span,
        .goog-te-gadget-simple .goog-te-menu-value span img,
        .VIpgJd-ZVi9od-ORHb-OEVmcd { 
          display: none !important; 
        }
        .goog-te-gadget {
          color: transparent !important;
        }
        .goog-text-highlight {
          background: none !important;
          box-shadow: none !important;
        }
        body {
          top: 0 !important;
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  // Sync with Google Translate
  useEffect(() => {
    if (!translateReady) return;

    const combo = document.querySelector('.goog-te-combo') as HTMLSelectElement;
    if (!combo) return;

    if (combo.value !== selectedLanguage) {
      combo.value = selectedLanguage;
      combo.dispatchEvent(new Event('change'));
    }
  }, [selectedLanguage, translateReady]);

  // Detection Logic
  useEffect(() => {
    if (!autoDetectEnabled) return;

    // Check if we've already asked/approved in this session or stored
    const approved = localStorage.getItem('language-approved') === 'true';
    const dismissed = sessionStorage.getItem('language-popup-dismissed') === 'true';
    if (approved || dismissed) return;

    let isActive = true;
    const controller = new AbortController();

    const detect = async () => {
      const detectors = [
        async () => resolveLanguageFromGeo(await (await fetch('https://ipapi.co/json/', { signal: controller.signal })).json()),
        async () => resolveLanguageFromIpwho(await (await fetch('https://ipwho.is/', { signal: controller.signal })).json()),
        async () => resolveLanguageFromNavigator()
      ];

      let resolved: string | null = null;
      for (const detector of detectors) {
        try {
          const res = await detector();
          if (res && supportedLanguageCodes.has(res)) {
            resolved = res;
            break;
          }
        } catch (e) {}
      }

      if (isActive && resolved) {
         if (resolved !== selectedLanguage && resolved !== 'en') {
            setDetectedLanguage(resolved);
            setShowApprovalPopup(true);
         }
      }
    };

    detect();
    return () => { isActive = false; controller.abort(); };
  }, [autoDetectEnabled, selectedLanguage]);

  const applyDetected = () => {
    if (detectedLanguage) {
      setSelectedLanguage(detectedLanguage);
      localStorage.setItem('user-language', detectedLanguage);
      localStorage.setItem('language-approved', 'true');
      
      // Dispatch event for settings component
      window.dispatchEvent(new CustomEvent('language-change', { detail: detectedLanguage }));
      
      if (detectedLanguage === 'en') {
        // Clear Google Translate cookie
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + window.location.hostname;
        window.location.reload();
      }
    }
    setShowApprovalPopup(false);
  };

  const dismissPopup = () => {
    setShowApprovalPopup(false);
    // Remember that user dismissed it (optional: for this session)
    sessionStorage.setItem('language-popup-dismissed', 'true');
  };

  const detectedLabel = languageOptions.find(o => o.value === detectedLanguage)?.label || detectedLanguage;

  return (
    <>
      {/* Hidden Google Element */}
      <div id="google_translate_element" className="hidden" />

      {/* Global Approval Popup */}
      <AnimatePresence>
        {showApprovalPopup && (
          <div className="fixed top-0 left-0 right-0 z-[99999] flex justify-center pt-6 px-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
              className="pointer-events-auto bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-indigo-100 dark:border-indigo-900 shadow-2xl rounded-2xl p-4 max-w-md w-full flex items-center gap-4"
            >
              <div className="p-3 bg-indigo-100 dark:bg-indigo-900/50 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Globe className="w-6 h-6" />
              </div>
              
              <div className="flex-1">
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">Translate to {detectedLabel}?</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  We detected you're visiting from a region where {detectedLabel} is spoken.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={dismissPopup}
                  className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                  title="Dismiss"
                >
                  <X className="w-5 h-5" />
                </button>
                <button
                  onClick={applyDetected}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-lg shadow-lg shadow-indigo-500/20 transition-all active:scale-95 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Apply
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}