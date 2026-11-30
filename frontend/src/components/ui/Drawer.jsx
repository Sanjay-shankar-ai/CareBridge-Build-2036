import React, { useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

export default function Drawer({
  open,
  onClose,
  ariaLabel = 'Panel',
  maxWidth = 'max-w-[780px]',
  side = 'right', // right | left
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

  const hiddenX = side === 'left' ? '-100%' : '100%';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.18 }}
          onClick={() => onClose?.()}
          className={`fixed inset-0 z-50 flex bg-[#24241E]/38 backdrop-blur-[2px] ${
            side === 'left' ? 'justify-start' : 'justify-end'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { x: hiddenX }}
            animate={prefersReduced ? { opacity: 1 } : { x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: hiddenX }}
            transition={
              prefersReduced
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 320, damping: 34 }
            }
            onClick={(e) => e.stopPropagation()}
            className={`relative flex h-full w-full ${maxWidth} flex-col overflow-hidden bg-[#F6F1E4] text-[#24241E] shadow-2xl ${
              side === 'left' ? 'border-r border-[#D8CEB8]' : 'border-l border-[#D8CEB8]'
            }`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
