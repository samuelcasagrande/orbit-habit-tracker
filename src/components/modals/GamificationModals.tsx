import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../../assets/clay';
import { useOrbit } from '../../context/OrbitContext';

export const GamificationModals: React.FC = () => {
  const { t } = useTranslation();
  const {
    rolloverSummary,
    dismissRolloverSummary,
    levelUpCelebration,
    dismissLevelUp,
    formatNumber,
  } = useOrbit();

  return (
    <>
      {/* Daily Rollover Summary Modal */}
      <AnimatePresence>
        {rolloverSummary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={dismissRolloverSummary}
              className="absolute inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              role="dialog"
              aria-modal="true"
              className={`relative z-10 w-full max-w-sm rounded-xl bg-surface-container border p-gutter-xl flex flex-col gap-gutter-lg ${
                rolloverSummary.outcome === 'perfect_day'
                  ? 'border-moeda/50'
                  : rolloverSummary.outcome === 'shield_used'
                    ? 'border-ordem/50'
                    : rolloverSummary.outcome === 'penalties_applied'
                      ? 'border-error/45'
                      : 'border-outline-variant'
              }`}
            >
              {/* Icon & Headline */}
              <div className="flex flex-col items-center text-center gap-gutter-sm">
                {rolloverSummary.outcome === 'perfect_day' && (
                  <>
                    <div className="h-16 w-16 rounded-full bg-moeda-container border border-moeda/40 flex items-center justify-center">
                      <img src={CLAY_ASSETS.clayCoin} alt="" className="h-10 w-10" />
                    </div>
                    <h2 className="font-headline text-headline-md text-moeda">
                      {t('modals.perfectDayTitle')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {t('modals.perfectDayDesc', { total: rolloverSummary.scheduledCount })}
                    </p>
                  </>
                )}

                {rolloverSummary.outcome === 'shield_used' && (
                  <>
                    <div className="h-16 w-16 rounded-full bg-ordem-container border border-ordem/40 p-1.5 overflow-hidden">
                      <img
                        src={CLAY_ASSETS.clayShield}
                        alt=""
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                    <h2 className="font-headline text-headline-md text-ordem">
                      {t('modals.shieldUsedTitle')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {t('modals.shieldUsedDesc', { streak: rolloverSummary.newStreak })}
                    </p>
                  </>
                )}

                {rolloverSummary.outcome === 'penalties_applied' && (
                  <>
                    <div className="h-16 w-16 rounded-full bg-error-container/50 border border-error/40 flex items-center justify-center text-error">
                      <span className="material-symbols-outlined text-display-lg">shield</span>
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface">
                      {t('modals.penaltiesTitle')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {t('modals.penaltiesDesc', { missed: rolloverSummary.missedHabits.length })}
                    </p>
                  </>
                )}

                {rolloverSummary.outcome === 'rest_day' && (
                  <>
                    <div className="h-16 w-16 rounded-full bg-intelecto-container border border-intelecto/40 flex items-center justify-center text-intelecto">
                      <span className="material-symbols-outlined text-display-lg">wb_sunny</span>
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface">
                      {t('modals.restDayTitle')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {t('modals.restDayDesc')}
                    </p>
                  </>
                )}
              </div>

              {/* Outcome Breakdown Card */}
              <div className="rounded-lg bg-surface-container-high border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between text-body-sm">
                  <span className="text-on-surface-variant">{t('modals.completedOnDay')}</span>
                  <span className="font-label text-on-surface tabular-nums">
                    {rolloverSummary.completedCount} / {rolloverSummary.scheduledCount}
                  </span>
                </div>

                <div className="flex items-center justify-between text-body-sm">
                  <span className="text-on-surface-variant">{t('modals.currentStreak')}</span>
                  <span className="font-label text-intelecto tabular-nums">
                    {t('profile.daysCount', { count: rolloverSummary.newStreak })}
                  </span>
                </div>

                {rolloverSummary.perfectDayBonusCoins > 0 && (
                  <div className="flex items-center justify-between text-body-sm pt-gutter-xs border-t border-outline-variant">
                    <span className="text-moeda font-label">{t('modals.perfectBonusLabel')}</span>
                    <span className="inline-flex items-center gap-1 font-label text-moeda tabular-nums">
                      +{formatNumber(rolloverSummary.perfectDayBonusCoins)}
                      <img src={CLAY_ASSETS.clayCoin} alt="" className="h-4 w-4" />
                    </span>
                  </div>
                )}

                {rolloverSummary.shieldConsumed && (
                  <div className="flex items-center justify-between text-body-sm pt-gutter-xs border-t border-outline-variant">
                    <span className="text-ordem font-label">{t('modals.shieldsRemaining')}</span>
                    <span className="font-label text-ordem tabular-nums">
                      {rolloverSummary.shieldsRemaining}
                    </span>
                  </div>
                )}

                {rolloverSummary.totalPenaltyCoins > 0 && (
                  <div className="flex items-center justify-between text-body-sm pt-gutter-xs border-t border-outline-variant">
                    <span className="text-error font-label">{t('modals.penaltiesApplied')}</span>
                    <span className="inline-flex items-center gap-1 font-label text-error tabular-nums">
                      -{formatNumber(rolloverSummary.totalPenaltyCoins)}
                      <img src={CLAY_ASSETS.clayCoin} alt="" className="h-4 w-4" />
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={dismissRolloverSummary}
                className="w-full rounded-full bg-primary px-5 py-3 font-label text-label-lg text-on-primary hover:bg-intelecto transition-colors"
              >
                {t('modals.rolloverCta')}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Level-Up Utility Perks Celebration Modal */}
      <AnimatePresence>
        {levelUpCelebration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={dismissLevelUp}
              className="absolute inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full max-w-sm rounded-xl bg-surface-container border border-intelecto/50 progress-card-glow p-gutter-xl flex flex-col items-center text-center gap-gutter-lg"
            >
              <div className="h-20 w-20 rounded-full bg-intelecto-container border-2 border-intelecto flex items-center justify-center">
                <span className="font-display text-display-lg-mobile text-on-intelecto-container tabular-nums">
                  {levelUpCelebration.newLevel}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-intelecto uppercase tracking-wider">
                  {t('modals.levelUpEyebrow')}
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface">
                  {t('modals.levelUpTitle', { level: levelUpCelebration.newLevel })}
                </h2>
              </div>

              <div className="w-full rounded-lg bg-surface-container-high border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm text-left">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined material-symbols-filled text-moeda text-title-md">
                    auto_awesome
                  </span>
                  <span className="font-body text-body-md text-on-surface">
                    {t('modals.levelUpBonus')}{' '}
                    <strong className="text-moeda tabular-nums">
                      +{levelUpCelebration.newPerfectDayBonusPercent}%
                    </strong>
                  </span>
                </div>

                {levelUpCelebration.grantedFreeShield && (
                  <div className="flex items-center gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                    <img
                      src={CLAY_ASSETS.clayShield}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    <span className="font-body text-body-md text-ordem font-semibold">
                      {t('modals.levelUpFreeShield')}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={dismissLevelUp}
                className="w-full rounded-full bg-primary px-5 py-3 font-label text-label-lg text-on-primary hover:bg-intelecto transition-colors"
              >
                {t('modals.levelUpCta')}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
