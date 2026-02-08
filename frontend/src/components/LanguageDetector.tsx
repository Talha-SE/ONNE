import { useEffect, useState, useRef } from 'react';

export default function LanguageDetector() {
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [translateReady, setTranslateReady] = useState(false);
  
  const translateInstanceRef = useRef<any>(null);

  // Load initial state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedLang = localStorage.getItem('user-language') || 'en';
      setSelectedLanguage(storedLang);
    }
  }, []);

  // Listen for custom events from LanguageSettings
  useEffect(() => {
    const handleLanguageChange = (e: CustomEvent) => {
      setSelectedLanguage(e.detail);
    };

    window.addEventListener('language-change', handleLanguageChange as EventListener);

    return () => {
      window.removeEventListener('language-change', handleLanguageChange as EventListener);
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

  return (
    <>
      {/* Hidden Google Element */}
      <div id="google_translate_element" className="hidden" />
    </>
  );
}