import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../../assets/clay';
import { usePwaInstall } from '../../hooks/usePwaInstall';

export const OfflineBanner: React.FC = () => {
  const { t } = useTranslation();
  const { isOnline } = usePwaInstall();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="px-page-margin pt-gutter-sm"
          role="status"
          aria-live="polite"
        >
          <div className="rounded-full bg-moeda-container/80 border border-moeda/35 px-4 py-1.5 flex items-center justify-center gap-gutter-xs">
            <span className="material-symbols-outlined text-title-md text-moeda" aria-hidden="true">
              wifi_off
            </span>
            <span className="font-label text-label-sm text-on-moeda-container">
              {t('pwa.offlineNotice')}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const InstallPwaBanner: React.FC = () => {
  const { t } = useTranslation();
  const { canPromptInstall, isIosSafari, bannerDismissed, promptInstall, dismissBanner } =
    usePwaInstall();

  if (bannerDismissed || (!canPromptInstall && !isIosSafari)) {
    return null;
  }

  return (
    <section aria-label={t('pwa.installTitle')} className="px-page-margin">
      <div className="rounded-lg bg-surface-container border border-intelecto/35 p-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <div className="h-11 w-11 shrink-0 rounded-md bg-surface-container-high border border-intelecto/30 p-0.5 overflow-hidden">
            <img
              src={CLAY_ASSETS.orbitEmblem}
              alt="Orbit"
              className="h-full w-full rounded-sm object-cover"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-title text-body-md font-semibold text-on-surface truncate">
              {t('pwa.installTitle')}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant text-pretty">
              {isIosSafari ? t('pwa.iosTip') : t('pwa.installSubtitle')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          {canPromptInstall && (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="rounded-full bg-primary px-3.5 py-1.5 font-label text-label-sm text-on-primary hover:bg-intelecto transition-colors active:scale-95"
            >
              {t('pwa.installCta')}
            </button>
          )}
          <button
            type="button"
            onClick={dismissBanner}
            aria-label={t('common.close')}
            className="h-8 w-8 rounded-full text-on-surface-variant hover:text-on-surface flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>
      </div>
    </section>
  );
};
