
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

interface LanguageOption {
  value: string;
  label: string;
  flagCode?: string;
}

interface LanguageSelectorProps {
  value: string;
  onChange: (value: string) => void;
  options: LanguageOption[];
  disabled?: boolean;
}

export default function LanguageSelector({ value, onChange, options, disabled = false }: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    if (optionValue !== value) {
      onChange(optionValue);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={clsx(
          "w-full flex items-center justify-between px-3 py-2.5 rounded-lg border bg-white dark:bg-slate-900 text-left transition-colors",
          isOpen 
            ? "border-indigo-500 ring-1 ring-indigo-500" 
            : "border-gray-300 dark:border-gray-600 hover:border-indigo-400 dark:hover:border-indigo-500",
          disabled && "opacity-60 cursor-not-allowed bg-gray-50 dark:bg-slate-800"
        )}
      >
        <div className="flex items-center gap-3 truncate">
          {selectedOption?.flagCode && (
            <img
              src={`https://flagcdn.com/w40/${selectedOption.flagCode}.png`}
              alt={selectedOption.label}
              className="w-5 h-3.5 object-cover rounded-[2px] shadow-sm shrink-0"
            />
          )}
          <span className="block truncate text-gray-900 dark:text-white text-sm">
            {selectedOption?.label}
          </span>
        </div>
        <ChevronDown 
          className={clsx(
            "w-4 h-4 text-gray-500 transition-transform duration-200 shrink-0",
            isOpen && "transform rotate-180"
          )} 
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 mt-1 w-full max-h-60 overflow-auto rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-gray-700 shadow-xl py-1 focus:outline-none scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600"
          >
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => handleSelect(option.value)}
                className={clsx(
                  "w-full flex items-center justify-between px-3 py-2 text-sm transition-colors",
                  option.value === value
                    ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-900 dark:text-indigo-100"
                    : "text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-slate-800"
                )}
              >
                <div className="flex items-center gap-3 truncate">
                  {option.flagCode && (
                    <img
                      src={`https://flagcdn.com/w40/${option.flagCode}.png`}
                      alt={option.label}
                      className="w-5 h-3.5 object-cover rounded-[2px] shadow-sm shrink-0"
                    />
                  )}
                  <span className="truncate">
                    {option.label}
                  </span>
                </div>
                {option.value === value && (
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
