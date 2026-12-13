import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../components/layout/AppShell';
import { CoinChip } from '../components/ui/EconomyChips';
import { RewardIconBadge } from '../components/store/RewardIconBadge';
import { useOrbit } from '../context/OrbitContext';
import { computeVoucherDaysLeft } from '../engine/gamificationEngine';
import { FALLBACK_REWARD_ICONS, fetchRewardIcons, type RewardIcon } from '../services/rewardIcons';
import type { AvailableVoucher } from '../types/orbit';

const SlideToRedeemCard: React.FC<{
  voucher: AvailableVoucher;
  rewardIcons: RewardIcon[];
  onActivate: (id: string) => void;
}> = ({ voucher, rewardIcons, onActivate }) => {
  const { t } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxSlide, setMaxSlide] = useState(240);
  const x = useMotionValue(0);
  const [activated, setActivated] = useState(false);

  const daysLeft = computeVoucherDaysLeft(voucher);
  const isExpired = daysLeft <= 0;
  const isExpiringSoon = daysLeft > 0 && daysLeft <= 3;

  useLayoutEffect(() => {
    const measure = () => {
      if (trackRef.current) {
        setMaxSlide(Math.max(100, trackRef.current.clientWidth - 50));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const fillWidth = useTransform(x, [0, maxSlide], ['44px', '100%']);
  const labelOpacity = useTransform(x, [0, maxSlide * 0.55], [1, 0.15]);

  const triggerActivation = () => {
    if (activated || isExpired) return;
    setActivated(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([20, 30, 20]);
    }
    animate(x, maxSlide, { type: 'spring', stiffness: 320, damping: 28 });
    window.setTimeout(() => {
      onActivate(voucher.id);
    }, 620);
  };

  const handleDragEnd = () => {
    if (activated || isExpired) return;
    if (x.get() >= maxSlide * 0.68) {
      triggerActivation();
    } else {
      animate(x, 0, { type: 'spring', stiffness: 420, damping: 32 });
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -8 }}
      transition={{ duration: 0.22 }}
      className={`rounded-lg bg-surface-container border p-gutter-lg flex flex-col gap-gutter-lg transition-colors duration-state-change ${
        activated
          ? 'border-vitalidade/50'
          : isExpired
            ? 'border-error/40 opacity-70'
            : isExpiringSoon
              ? 'border-lendario/35'
              : 'border-outline-variant'
      }`}
    >
      <div className="flex items-center gap-gutter-md">
        <RewardIconBadge
          iconKey={voucher.iconKey}
          icons={rewardIcons}
          alt={voucher.title}
          size={56}
          className="rounded-md"
        />
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-md text-on-surface">{voucher.title}</h2>
          <span
            className={`inline-flex w-fit items-center gap-gutter-xs rounded-full px-2.5 py-0.5 font-label text-label-sm tabular-nums ${
              isExpired
                ? 'bg-error-container text-on-error-container'
                : isExpiringSoon
                  ? 'bg-lendario-container text-on-lendario-container'
                  : 'bg-surface-container-high border border-outline-variant text-on-surface-variant'
            }`}
          >
            {isExpired ? t('vouchers.expired') : t('vouchers.expiresIn', { days: daysLeft })}
          </span>
        </div>
      </div>

      {/* Google Pay-style Horizontal Slide-to-Confirm Track */}
      <div
        ref={trackRef}
        className="relative h-12 w-full rounded-full bg-surface border border-outline-variant p-1 flex items-center justify-center overflow-hidden select-none"
      >
        {/* Progressive Track Fill */}
        <motion.div
          style={{ width: activated ? '100%' : fillWidth }}
          className={`absolute left-0 top-0 bottom-0 rounded-full pointer-events-none transition-colors duration-state-change ${
            activated ? 'bg-vitalidade/20' : 'bg-primary/20'
          }`}
        />

        <motion.button
          type="button"
          disabled={isExpired}
          drag={activated || isExpired ? false : 'x'}
          dragConstraints={{ left: 0, right: maxSlide }}
          dragElastic={0.04}
          dragMomentum={false}
          onDragEnd={handleDragEnd}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerActivation();
            }
          }}
          style={{ x }}
          aria-label={`Deslize para usar ${voucher.title} agora`}
          className={`absolute left-1 top-1 h-10 w-10 rounded-full flex items-center justify-center transition-colors duration-state-change z-10 ${
            isExpired
              ? 'bg-surface-container-high text-on-surface-variant cursor-not-allowed'
              : activated
                ? 'bg-vitalidade text-on-vitalidade'
                : 'bg-primary text-on-primary thumb-glow cursor-grab active:cursor-grabbing'
          }`}
        >
          <span className="material-symbols-outlined text-title-md">
            {isExpired ? 'block' : activated ? 'check' : 'chevron_right'}
          </span>
        </motion.button>

        <motion.span
          style={{ opacity: activated ? 1 : labelOpacity }}
          className={`font-label text-label-sm pointer-events-none relative z-0 ${
            isExpired
              ? 'text-error'
              : activated
                ? 'text-vitalidade pr-8'
                : 'text-on-surface-variant pl-8'
          }`}
        >
          {isExpired
            ? t('vouchers.expiredTrack')
            : activated
              ? t('vouchers.activated')
              : t('vouchers.slideToUse')}
        </motion.span>
      </div>
    </motion.article>
  );
};

export const VouchersScreen: React.FC = () => {
  const { t } = useTranslation();
  const { availableVouchers, historyVouchers, redeemVoucher, showToast } = useOrbit();
  const [activeTab, setActiveTab] = useState<'available' | 'history'>('available');
  const [rewardIcons, setRewardIcons] = useState<RewardIcon[]>(FALLBACK_REWARD_ICONS);
  const [showHowItWorks, setShowHowItWorks] = useState<boolean>(() => {
    try {
      return localStorage.getItem('orbit_vouchers_guide_dismissed') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    let active = true;
    fetchRewardIcons().then((list) => {
      if (active && list.length > 0) setRewardIcons(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const dismissHowItWorks = () => {
    setShowHowItWorks(false);
    try {
      localStorage.setItem('orbit_vouchers_guide_dismissed', '1');
    } catch {
      // Ignore storage error
    }
  };

  const handleActivate = (voucherId: string) => {
    const target = availableVouchers.find((v) => v.id === voucherId);
    redeemVoucher(voucherId);
    if (target) {
      showToast(`${target.title} — ${t('vouchers.activated')}`);
    }
  };

  return (
    <AppShell showBottomNav>
      {/* Header + Segmented Switcher */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">{t('vouchers.title')}</h1>
          <CoinChip />
        </div>

        <div
          role="tablist"
          aria-label="Filtro de vales"
          className="grid grid-cols-2 gap-gutter-xs rounded-full bg-surface-container border border-outline-variant p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'available'}
            onClick={() => setActiveTab('available')}
            className={`rounded-full px-3 py-2 font-label text-label-sm transition-colors duration-state-change ${
              activeTab === 'available'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t('vouchers.available')} ({availableVouchers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`rounded-full px-3 py-2 font-label text-label-sm transition-colors duration-state-change ${
              activeTab === 'history'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t('vouchers.history')}
          </button>
        </div>
      </header>

      {/* Tab Contents */}
      <main className="flex-1 px-page-margin pb-28 lg:pb-12 flex flex-col gap-gutter-md">
        {/* Subtle Dismissible / Re-openable Vouchers Guide Callout */}
        {showHowItWorks ? (
          <div className="rounded-lg bg-intelecto-container/25 border border-intelecto/30 px-gutter-md py-3 flex items-start justify-between gap-gutter-sm">
            <div className="flex items-start gap-gutter-sm min-w-0">
              <span
                className="material-symbols-outlined text-title-md text-intelecto shrink-0 mt-0.5"
                aria-hidden="true"
              >
                info
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-on-surface">
                  {t('vouchers.howItWorksTitle')}
                </span>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  {t('vouchers.howItWorksDesc')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissHowItWorks}
              aria-label={t('common.close')}
              className="h-7 w-7 shrink-0 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowHowItWorks(true)}
            className="self-start inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-intelecto transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              info
            </span>
            <span>{t('vouchers.howItWorksTitle')}</span>
          </button>
        )}

        {activeTab === 'available' ? (
          availableVouchers.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {availableVouchers.map((voucher) => (
                <SlideToRedeemCard
                  key={voucher.id}
                  voucher={voucher}
                  rewardIcons={rewardIcons}
                  onActivate={handleActivate}
                />
              ))}
            </AnimatePresence>
          ) : (
            <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-display-lg text-on-surface-variant">
                confirmation_number
              </span>
              <p className="font-body text-body-md text-on-surface-variant max-w-xs">
                {t('vouchers.emptyAvailable')}
              </p>
            </div>
          )
        ) : historyVouchers.length > 0 ? (
          historyVouchers.map((item) => (
            <article
              key={item.id}
              className="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <RewardIconBadge
                  iconKey={item.iconKey}
                  icons={rewardIcons}
                  alt={item.title}
                  size={48}
                  className="rounded-md"
                />
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h2 className="font-title text-title-md text-on-surface truncate">
                    {item.title}
                  </h2>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {t('vouchers.usedOn', { date: item.lastUsedLabel })}
                  </span>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-surface-container-high border border-outline-variant px-3 py-1 font-label text-label-sm text-intelecto tabular-nums">
                {t('vouchers.redeemedTimes', { count: item.redeemedCount })}
              </span>
            </article>
          ))
        ) : (
          <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-xl text-center">
            <p className="font-body text-body-md text-on-surface-variant">
              {t('vouchers.emptyHistory')}
            </p>
          </div>
        )}
      </main>
    </AppShell>
  );
};
