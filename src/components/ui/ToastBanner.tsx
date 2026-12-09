import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOrbit } from '../../context/OrbitContext';

export const ToastBanner: React.FC = () => {
  const { toastMessage } = useOrbit();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-sm rounded-full bg-surface-container-high border border-intelecto/40 px-4 py-2.5 text-center shadow-lg"
          role="status"
          aria-live="polite"
        >
          <span className="font-label text-label-sm text-on-surface">{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
