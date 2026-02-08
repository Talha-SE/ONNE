import { useState, useEffect, useCallback } from 'react';
import { 
  languageOptions, 
  supportedLanguageCodes, 
  normalizeLanguageCode, 
  resolveLanguageFromIpwho, 
  resolveLanguageFromNavigator 
} from '../utils/languageUtils';

export function useLanguageDetection() {
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [autoDetectEnabled, setAutoDetectEnabled] = useState(true);
  const [pendingLanguage, setPendingLanguage] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Load initial state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedLang = localStorage.getItem('user-language') || 'en';
      const storedAuto = localStorage.getItem('auto-detect-enabled') !== 'false';
      
      setSelectedLanguage(storedLang);
      setAutoDetectEnabled(storedAuto);
      setInitialized(true);
    }
  }, []);

  // Listen for external changes
  useEffect(() => {
    const handleLanguageChange = (e: CustomEvent) => {
      setSelectedLanguage(e.detail);
      setPendingLanguage(null); // Clear pending if changed externally
    };
    const handleAutoDetectChange = (e: CustomEvent) => {
      setAutoDetectEnabled(e.detail);
    };
    const handleDismiss = () => {
      setPendingLanguage(null);
    };

    window.addEventListener('language-change', handleLanguageChange as EventListener);
    window.addEventListener('auto-detect-change', handleAutoDetectChange as EventListener);
    window.addEventListener('language-dismiss', handleDismiss);
    
    return () => {
      window.removeEventListener('language-change', handleLanguageChange as EventListener);
      window.removeEventListener('auto-detect-change', handleAutoDetectChange as EventListener);
      window.removeEventListener('language-dismiss', handleDismiss);
    };
  }, []);

  const detectLanguage = useCallback(async () => {
    if (!autoDetectEnabled) return;

    setIsDetecting(true);
    try {
      // Check session cache first to avoid API spam
      const cachedGeo = sessionStorage.getItem('geo-data');
      let data;

      if (cachedGeo) {
        data = JSON.parse(cachedGeo);
      } else {
        // 1. Try IP Geolocation
        const response = await fetch('https://ipwho.is/');
        if (!response.ok) throw new Error('IP detection failed');
        data = await response.json();
        sessionStorage.setItem('geo-data', JSON.stringify(data));
      }
      
      const detectedFromIp = resolveLanguageFromIpwho(data);

      if (detectedFromIp && detectedFromIp !== selectedLanguage) {
        setPendingLanguage(detectedFromIp);
        setIsDetecting(false);
        return;
      }

      // 2. Fallback to Navigator
      const detectedFromNav = resolveLanguageFromNavigator();
      if (detectedFromNav && detectedFromNav !== selectedLanguage) {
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

  // Run detection when enabled and initialized
  useEffect(() => {
    if (initialized && autoDetectEnabled) {
      detectLanguage();
    } else if (!autoDetectEnabled) {
      setPendingLanguage(null);
    }
  }, [initialized, autoDetectEnabled, detectLanguage]);

  const handleManualChange = (val: string) => {
    setSelectedLanguage(val);
    setPendingLanguage(null);
    localStorage.setItem('user-language', val);
    localStorage.setItem('language-approved', 'true');

    // Notify other components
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
    window.dispatchEvent(new CustomEvent('language-dismiss'));
  };

  const toggleAutoDetect = () => {
    const newState = !autoDetectEnabled;
    setAutoDetectEnabled(newState);
    localStorage.setItem('auto-detect-enabled', String(newState));
    window.dispatchEvent(new CustomEvent('auto-detect-change', { detail: newState }));
  };

  return {
    selectedLanguage,
    autoDetectEnabled,
    pendingLanguage,
    isDetecting,
    handleManualChange,
    confirmLanguage,
    dismissConfirmation,
    toggleAutoDetect,
    languageOptions
  };
}
