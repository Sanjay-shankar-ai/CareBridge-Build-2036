import React, { useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.16 }}
          onClick={() => onClose?.()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24241E]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Dialog'}
        >
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidth} overflow-hidden rounded-[26px] border border-[#D8CEB8] bg-[#F6F1E4] text-[#24241E] shadow-2xl`}
          >
            {(title || onClose) && (
              <div className="flex items-start justify-between gap-4 border-b border-[#E3DCC9] px-6 py-4">
                <div>
                  {title && (
                    <h2 className="font-editorial text-2xl font-medium text-[#24241E] leading-tight">
                      {title}
                    </h2>
                  )}
                  {subtitle && <p className="mt-1 text-xs text-[#56554A]">{subtitle}</p>}
                </div>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4CCB8] bg-[#EFE8D6] text-[#56554A] hover:border-[#4A5A2A] hover:text-[#24241E] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
            <div className="px-6 py-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
