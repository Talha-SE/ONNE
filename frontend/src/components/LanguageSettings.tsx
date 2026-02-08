import { useEffect, useState } from 'react';
import { Globe, ChevronDown } from 'lucide-react';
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

  // Listen for external changes (e.g. from Detector)
  useEffect(() => {
    const handleLanguageChange = (e: CustomEvent) => {
      setSelectedLanguage(e.detail);
    };
    window.addEventListener('language-change', handleLanguageChange as EventListener);
    return () => window.removeEventListener('language-change', handleLanguageChange as EventListener);
  }, []);

  const handleManualChange = (val: string) => {
    setSelectedLanguage(val);
    localStorage.setItem('user-language', val);
    localStorage.setItem('language-approved', 'true'); // Manual override implies approval

    // Notify Detector
    window.dispatchEvent(new CustomEvent('language-change', { detail: val }));

    if (val === 'en') {
        // Clear Google Translate cookie
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + window.location.hostname;
        window.location.reload();
    }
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
               {autoDetectEnabled && (
                 <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 dark:bg-slate-900/50 border border-gray-100 dark:border-gray-700">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        Location-based detection active
                    </span>
                 </div>
               )}
            </div>
        </div>
      </div>
    </div>
  );
}
