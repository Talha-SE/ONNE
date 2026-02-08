import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';
import { ReactNode } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'info' | 'success';
}

export default function Modal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'info'
}: ModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md bg-card/90 dark:bg-card/80 backdrop-blur-2xl border border-border/50 dark:border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            {/* Background Grain */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
            
            <div className="relative z-10 p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  {variant === 'danger' && (
                    <div className="p-3 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                  )}
                  <h3 className="text-2xl font-black text-foreground tracking-tight">{title}</h3>
                </div>
                <button
                  onClick={onClose}
                  className="p-2.5 rounded-xl hover:bg-muted text-muted-foreground transition-all duration-300 active:scale-90"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {description && (
                <p className="text-muted-foreground font-medium mb-8 leading-relaxed">
                  {description}
                </p>
              )}

              {children}

              <div className="flex items-center justify-end space-x-4 mt-10">
                <button
                  onClick={onClose}
                  className="px-6 py-3 rounded-2xl text-muted-foreground hover:bg-muted font-black uppercase tracking-widest text-xs transition-all duration-300"
                >
                  {cancelText}
                </button>
                {onConfirm && (
                  <button
                    onClick={() => {
                      onConfirm();
                    }}
                    className={`px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-xs text-white transition-all shadow-xl active:scale-95 ${
                      variant === 'danger'
                        ? 'bg-red-500 hover:bg-red-600 shadow-red-500/30'
                        : 'bg-primary hover:bg-primary/90 shadow-primary/30'
                    }`}
                  >
                    {confirmText}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
