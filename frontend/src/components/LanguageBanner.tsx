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
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px]">
            <div className="flex items-center gap-3.5">
              <div className="p-2 bg-white/10 backdrop-blur-md rounded-xl shrink-0 border border-white/10">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <p className="font-medium text-white/90 leading-tight text-center sm:text-left">
                We detected you're in a region where <span className="font-black text-white">{languageOptions.find(o => o.value === pendingLanguage)?.label}</span> is spoken. 
                <span className="opacity-70 ml-1 font-bold">Switch for a better experience?</span>
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
              <button
                onClick={confirmLanguage}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2 bg-white text-indigo-600 hover:bg-indigo-50 font-black rounded-xl transition-all duration-300 text-[11px] uppercase tracking-wider active:scale-95 shadow-lg shadow-black/10"
              >
                <Check className="w-3.5 h-3.5" />
                Switch
              </button>
              <button
                onClick={dismissConfirmation}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2 bg-indigo-500/30 hover:bg-indigo-500/50 text-white rounded-xl transition-all duration-300 text-[11px] uppercase tracking-wider active:scale-95 border border-white/10"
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
