import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../../assets/clay';
import { useOrbit } from '../../context/OrbitContext';

interface ShieldInfoModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShieldInfoModal: React.FC<ShieldInfoModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation();
  const { profile } = useOrbit();

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={t('shieldModal.title')}
            className="relative z-10 w-full max-w-sm rounded-xl bg-surface-container border border-ordem/45 p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex flex-col items-center text-center gap-gutter-sm">
              <div className="h-16 w-16 rounded-full bg-ordem-container border border-ordem/40 p-1.5 overflow-hidden">
                <img
                  src={CLAY_ASSETS.clayShield}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <h2 className="font-headline text-headline-md text-on-surface">
                {t('shieldModal.title')}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ordem-container border border-ordem/35 px-3.5 py-1 font-label text-label-md text-ordem tabular-nums">
                {t('shieldModal.currentCount', { count: profile.streakShields })}
              </span>
            </div>

            <div className="rounded-lg bg-surface-container-high border border-outline-variant p-gutter-md flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-title-md text-ordem shrink-0 mt-0.5">
                  verified_user
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-on-surface">
                    {t('shieldModal.whatItDoesTitle')}
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                    {t('shieldModal.whatItDoesDesc')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                <span className="material-symbols-outlined text-title-md text-moeda shrink-0 mt-0.5">
                  workspace_premium
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-on-surface">
                    {t('shieldModal.howToEarnTitle')}
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                    {t('shieldModal.howToEarnDesc', { nextLevel: profile.nextFreeShieldLevel })}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-primary px-5 py-3 font-label text-label-lg text-on-primary hover:bg-intelecto transition-colors"
            >
              {t('shieldModal.gotIt')}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
