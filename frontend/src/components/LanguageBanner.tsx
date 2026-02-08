import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Check, X } from 'lucide-react';
import { useLanguageDetection } from '../hooks/useLanguageDetection';

export default function LanguageBanner() {
  const {
    pendingLanguage,
    confirmLanguage,
    dismissConfirmation,
    languageOptions
  } = useLanguageDetection();

  return (
    <AnimatePresence>
      {pendingLanguage && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-indigo-600 text-white relative z-50 overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/20 rounded-full shrink-0">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <p>
                We detected you're in a region where <span className="font-bold text-white">{languageOptions.find(o => o.value === pendingLanguage)?.label}</span> is spoken. 
                <span className="opacity-90 ml-1">Would you like to switch?</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={confirmLanguage}
                className="flex items-center gap-2 px-3 py-1.5 bg-white text-indigo-600 hover:bg-indigo-50 font-semibold rounded-lg transition-colors text-xs uppercase tracking-wide"
              >
                <Check className="w-3.5 h-3.5" />
                Switch
              </button>
              <button
                onClick={dismissConfirmation}
                className="flex items-center gap-2 px-3 py-1.5 bg-indigo-700/50 hover:bg-indigo-700 text-white rounded-lg transition-colors text-xs uppercase tracking-wide"
              >
                <X className="w-3.5 h-3.5" />
                Dismiss
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
