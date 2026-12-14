import React, { useEffect, useMemo, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../components/layout/AppShell';
import { CoinChip } from '../components/ui/EconomyChips';
import { NewRewardSheet } from '../components/store/NewRewardSheet';
import { RewardIconBadge } from '../components/store/RewardIconBadge';
import { CLAY_ASSETS } from '../assets/clay';
import { useOrbit } from '../context/OrbitContext';
import { getRewardCooldownStatus } from '../engine/gamificationEngine';
import { FALLBACK_REWARD_ICONS, fetchRewardIcons, type RewardIcon } from '../services/rewardIcons';
import { RARITY_STYLES } from '../utils/gamification';
import type { Reward } from '../types/orbit';

interface RewardCardProps {
  reward: Reward;
  rewardIcons: RewardIcon[];
  userCoins: number;
  userShields: number;
  variant: 'carousel' | 'grid';
  isFocused?: boolean;
  onFocus?: () => void;
  onEdit: (reward: Reward) => void;
  onPin: (reward: Reward) => void;
  onRedeem: (rewardId: string, title: string) => void;
  formatNumber: (n: number) => string;
}

const RewardCard: React.FC<RewardCardProps> = ({
  reward,
  rewardIcons,
  userCoins,
  userShields,
  variant,
  isFocused = true,
  onFocus,
  onEdit,
  onPin,
  onRedeem,
  formatNumber,
}) => {
  const { t } = useTranslation();
  const rarityStyle = RARITY_STYLES[reward.rarity];
  const canAfford = userCoins >= reward.costCoins;
  const missing = Math.max(0, reward.costCoins - userCoins);
  const pct = Math.min(100, Math.round((userCoins / reward.costCoins) * 100));
  const cooldown = getRewardCooldownStatus(reward);

  const isSystemShield = reward.systemItemType === 'streak_shield';
  const displayTitle = isSystemShield ? t('shieldModal.title') : reward.title;
  const isBlockedByCooldown = !cooldown.canPurchase;
  const canRedeemNow = canAfford && cooldown.canPurchase;
  const isGrid = variant === 'grid';
  const activeBorderClass = isSystemShield ? 'border-ordem/55' : rarityStyle.border;

  return (
    <article
      onClick={() => {
        if (!isGrid && !isFocused && onFocus) onFocus();
      }}
      className={`${
        isGrid ? 'w-full' : 'w-[264px] shrink-0'
      } h-[416px] rounded-xl bg-surface-container border p-gutter-lg flex flex-col items-center justify-between origin-center will-change-transform transition-[transform,opacity,border-color,box-shadow] duration-200 ease-out ${
        isGrid
          ? `${activeBorderClass} opacity-100 hover:shadow-[0_0_24px_rgba(96,165,250,0.16)]`
          : isFocused
            ? `${activeBorderClass} opacity-100 scale-100 shadow-[0_0_24px_rgba(96,165,250,0.18)]`
            : 'border-outline-variant opacity-60 scale-[0.88] cursor-pointer'
      }`}
    >
      {/* Top Row: Edit Button + Rarity + Pin Button (fixed slot) */}
      <div className="w-full h-7 shrink-0 flex items-center justify-between">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(reward);
          }}
          aria-label={t('store.editReward')}
          title={t('store.editReward')}
          className="h-7 w-7 rounded-full bg-surface-container-high text-on-surface-variant hover:text-intelecto flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-body-md">edit</span>
        </button>
        {isSystemShield ? (
          <span className="inline-flex items-center gap-1 font-label text-label-sm rounded-full px-3 py-1 bg-ordem-container text-ordem border border-ordem/35">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              verified_user
            </span>
            {t('store.essentialBadge')}
          </span>
        ) : (
          <span className={`font-label text-label-sm rounded-full px-3 py-1 ${rarityStyle.badge}`}>
            {t(`rarity.${reward.rarity}`)}
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPin(reward);
          }}
          aria-label={reward.isPinned ? t('store.pinned') : t('store.pinGoal')}
          className={`h-7 w-7 rounded-full flex items-center justify-center transition-colors ${
            reward.isPinned
              ? 'bg-lendario-container text-lendario'
              : 'bg-surface-container-high text-on-surface-variant hover:text-lendario'
          }`}
        >
          <span
            className={`material-symbols-outlined text-body-md ${
              reward.isPinned ? 'material-symbols-filled' : ''
            }`}
          >
            flag
          </span>
        </button>
      </div>

      {/* 3D Clay Reward Art (uniform 144x144 on all cards) */}
      <div className="h-36 w-36 shrink-0">
        <RewardIconBadge
          iconKey={reward.iconKey}
          icons={rewardIcons}
          alt={reward.title}
          fillContainer
          className="p-2"
        />
      </div>

      {/* Details + Price + Limit / Cooldown / Progress (all fixed-height slots) */}
      <div className="w-full flex flex-col items-center gap-1.5">
        {/* Fixed 2-line title container — identical font size across active & inactive cards */}
        <div className="w-full h-[3.25rem] flex items-center justify-center px-1">
          <h3 className="font-headline text-headline-md leading-snug text-on-surface text-center line-clamp-2">
            {displayTitle}
          </h3>
        </div>

        <span className="h-8 inline-flex items-center gap-1.5 rounded-full bg-moeda-container border border-moeda/30 px-3.5 py-1 font-label text-label-lg text-on-moeda-container tabular-nums shrink-0">
          {formatNumber(reward.costCoins)}
          <img
            src={CLAY_ASSETS.clayCoin}
            alt={t('currency')}
            className="h-5 w-5 shrink-0"
          />
        </span>

        {/* Reserved consistent metadata/progress slot */}
        <div className="w-full h-9 flex flex-col items-center justify-center">
          {isBlockedByCooldown ? (
            <p className="font-label text-label-sm text-lendario text-center leading-tight line-clamp-2 tabular-nums">
              {cooldown.reason === 'one_time_claimed'
                ? t('store.oneTimeClaimed')
                : t('store.weeklyLimitReached', {
                    used: cooldown.usedThisWeek,
                    limit: reward.weeklyLimit,
                  })}
            </p>
          ) : canAfford ? (
            <p className="font-body text-body-sm text-on-surface-variant text-center leading-tight line-clamp-2 tabular-nums">
              {isSystemShield
                ? t('store.shieldInStock', { count: userShields })
                : reward.weeklyLimit
                  ? `${t('store.weeklyLimit', { count: reward.weeklyLimit })} • ${cooldown.usedThisWeek}/${reward.weeklyLimit}`
                  : reward.isRecurring
                    ? t('store.unlimited')
                    : t('store.oneTimeOnly')}
            </p>
          ) : (
            <div className="w-full flex flex-col items-center gap-1">
              <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className={`h-full rounded-full ${rarityStyle.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-body text-body-sm text-on-surface-variant leading-none tabular-nums">
                {pct}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Redeem Button (fixed h-12 slot) */}
      {canRedeemNow ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRedeem(reward.id, displayTitle);
          }}
          className={`w-full h-12 shrink-0 inline-flex items-center justify-center rounded-full px-4 font-label text-label-lg transition-colors duration-state-change active:scale-[0.98] ${
            isGrid || isFocused
              ? 'bg-primary text-on-primary hover:bg-intelecto'
              : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {isGrid || isFocused ? t('store.redeemNow') : t('store.redeem')}
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="w-full h-12 shrink-0 inline-flex items-center justify-center rounded-full bg-surface-container-high px-3 font-label text-[12px] sm:text-[13px] leading-tight text-center text-on-surface-variant opacity-65 cursor-not-allowed tabular-nums"
        >
          <span className="line-clamp-2">
            {isBlockedByCooldown
              ? cooldown.reason === 'one_time_claimed'
                ? t('store.oneTimeClaimedBtn')
                : t('store.cooldownBtn')
              : t('store.missingButton', { amount: formatNumber(missing) })}
          </span>
        </button>
      )}
    </article>
  );
};

export const StoreScreen: React.FC = () => {
  const { t } = useTranslation();
  const { profile, rewards, pinReward, purchaseReward, formatNumber, showToast } = useOrbit();

  // Always pin permanent Streak Shield first, then progressive ascending coin value
  const sortedRewards = useMemo(
    () =>
      [...rewards].sort((a, b) => {
        const aSys = a.systemItemType === 'streak_shield' ? 0 : 1;
        const bSys = b.systemItemType === 'streak_shield' ? 0 : 1;
        if (aSys !== bSys) return aSys - bSys;
        return a.costCoins - b.costCoins || a.title.localeCompare(b.title);
      }),
    [rewards]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [rewardIcons, setRewardIcons] = useState<RewardIcon[]>(FALLBACK_REWARD_ICONS);

  useEffect(() => {
    let active = true;
    fetchRewardIcons().then((list) => {
      if (active && list.length > 0) setRewardIcons(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const openCreateSheet = () => {
    setEditingReward(null);
    setSheetOpen(true);
  };

  const openEditSheet = (reward: Reward) => {
    setEditingReward(reward);
    setSheetOpen(true);
  };

  const closeSheet = () => {
    setSheetOpen(false);
    setEditingReward(null);
  };

  const safeIndex = Math.min(activeIndex, Math.max(0, sortedRewards.length - 1));
  const targetX = -(safeIndex * 276 + 132);
  const trackMinX = -((Math.max(1, sortedRewards.length) - 1) * 276 + 132);
  const trackMaxX = -132;
  const trackX = useMotionValue(targetX);

  useEffect(() => {
    const controls = animate(trackX, targetX, {
      type: 'spring',
      stiffness: 300,
      damping: 30,
    });
    return () => controls.stop();
  }, [targetX, trackX]);

  const pinnedGoal =
    sortedRewards.find((r) => r.isPinned) ??
    sortedRewards.find((r) => r.systemItemType !== 'streak_shield') ??
    sortedRewards[0];
  const pinnedPct = pinnedGoal
    ? Math.min(100, Math.round((profile.coins / pinnedGoal.costCoins) * 100))
    : 0;
  const pinnedMissing = pinnedGoal ? Math.max(0, pinnedGoal.costCoins - profile.coins) : 0;

  const handlePrev = () => setActiveIndex((i) => Math.max(0, i - 1));
  const handleNext = () => setActiveIndex((i) => Math.min(sortedRewards.length - 1, i + 1));

  // Keyboard arrow navigation for carousel view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (sheetOpen) return;
      if (e.key === 'ArrowLeft') setActiveIndex((i) => Math.max(0, i - 1));
      if (e.key === 'ArrowRight') setActiveIndex((i) => Math.min(sortedRewards.length - 1, i + 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen, sortedRewards.length]);

  const handlePinReward = (reward: Reward) => {
    pinReward(reward.id);
    showToast(t('store.pinnedToast', { title: reward.title }));
  };

  const handlePurchase = (rewardId: string, title: string) => {
    const result = purchaseReward(rewardId);
    if (result.ok) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.(20);
      }
      if (result.grantedShield) {
        showToast(
          t('store.shieldPurchasedToast', {
            count: result.newShieldCount ?? profile.streakShields + 1,
          })
        );
      } else {
        showToast(t('store.redeemedToast', { title }));
      }
    } else if (result.reason === 'weekly_limit_reached') {
      showToast(t('store.cooldownBtn'));
    } else if (result.reason === 'one_time_claimed') {
      showToast(t('store.oneTimeClaimed'));
    }
  };

  return (
    <AppShell showBottomNav fullWidthContent>
      {/* Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-on-surface">{t('store.title')}</h1>
        <CoinChip />
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-28 lg:pb-12 flex flex-col gap-gutter-xl">
        {/* Top Banner: Legendary Pinned Goal */}
        {pinnedGoal && (
          <section aria-label="Meta Fixada" className="px-page-margin">
            <article className="rounded-lg bg-surface-container border border-lendario/45 legendary-glow p-gutter-md flex items-center gap-gutter-md">
              <RewardIconBadge
                iconKey={pinnedGoal.iconKey}
                icons={rewardIcons}
                alt={pinnedGoal.title}
                size={48}
                className="rounded-md border-lendario/30"
              />
              <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-sm text-lendario">
                    {t('store.pinnedGoalBadge', { rarity: t(`rarity.${pinnedGoal.rarity}`) })}
                  </span>
                  <span className="font-label text-label-sm text-on-surface tabular-nums">
                    {t('store.completedPercent', { percent: pinnedPct })}
                  </span>
                </div>
                <div
                  className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden"
                  role="progressbar"
                  aria-valuenow={pinnedPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-lendario transition-[width] duration-surface-enter"
                    style={{ width: `${pinnedPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-body text-body-sm text-on-surface truncate">
                    {pinnedGoal.title}
                  </span>
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant tabular-nums shrink-0">
                    {pinnedMissing > 0 ? (
                      <>
                        {t('store.missingCoins', { amount: formatNumber(pinnedMissing) })}
                        <img
                          src={CLAY_ASSETS.clayCoin}
                          alt={t('currency')}
                          className="h-5 w-5 shrink-0"
                        />
                      </>
                    ) : (
                      <span className="text-vitalidade">{t('store.readyToRedeem')}</span>
                    )}
                  </span>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* Main Showcase: Carousel on Mobile/Tablet (< lg), Responsive Grid on Desktop (lg+) */}
        <section aria-label="Recompensas disponíveis" className="flex flex-col gap-gutter-md overflow-hidden lg:overflow-visible">
          <div className="px-page-margin flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-on-surface">
              {t('store.highlights')}
            </h2>

            {/* Mobile/Tablet Carousel Arrows */}
            <div className="flex lg:hidden items-center gap-gutter-xs">
              <button
                type="button"
                onClick={handlePrev}
                disabled={safeIndex === 0}
                aria-label="Recompensa anterior"
                className="h-8 w-8 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface disabled:opacity-35 flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-title-md">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={safeIndex >= sortedRewards.length - 1}
                aria-label="Próxima recompensa"
                className="h-8 w-8 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface disabled:opacity-35 flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-title-md">chevron_right</span>
              </button>
            </div>

            {/* Desktop Quick Create Reward Button */}
            <button
              type="button"
              onClick={openCreateSheet}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-surface-container border border-outline-variant px-4 py-2 text-intelecto font-label text-label-sm hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span>{t('store.createReward')}</span>
            </button>
          </div>

          {sortedRewards.length === 0 ? (
            <div className="px-page-margin">
              <div className="rounded-xl bg-surface-container border border-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-display-lg text-on-surface-variant">
                  redeem
                </span>
                <p className="font-body text-body-md text-on-surface-variant max-w-xs">
                  {t('store.emptyStore')}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile & Tablet (< lg): Swipeable Horizontal Carousel */}
              <div className="lg:hidden relative w-full h-[448px] overflow-hidden">
                <motion.div
                  drag="x"
                  dragMomentum={false}
                  dragConstraints={{
                    left: trackMinX,
                    right: trackMaxX,
                  }}
                  dragElastic={0.22}
                  style={{ x: trackX }}
                  onDragEnd={(_, info) => {
                    if (
                      (info.offset.x < -38 || info.velocity.x < -250) &&
                      safeIndex < sortedRewards.length - 1
                    ) {
                      handleNext();
                    } else if ((info.offset.x > 38 || info.velocity.x > 250) && safeIndex > 0) {
                      handlePrev();
                    } else {
                      animate(trackX, targetX, {
                        type: 'spring',
                        stiffness: 300,
                        damping: 30,
                      });
                    }
                  }}
                  className="absolute left-1/2 top-4 flex items-center gap-3 cursor-grab active:cursor-grabbing select-none"
                >
                  {sortedRewards.map((reward, idx) => (
                    <RewardCard
                      key={reward.id}
                      reward={reward}
                      rewardIcons={rewardIcons}
                      userCoins={profile.coins}
                      userShields={profile.streakShields}
                      variant="carousel"
                      isFocused={idx === safeIndex}
                      onFocus={() => setActiveIndex(idx)}
                      onEdit={openEditSheet}
                      onPin={handlePinReward}
                      onRedeem={handlePurchase}
                      formatNumber={formatNumber}
                    />
                  ))}
                </motion.div>
              </div>

              {/* Mobile & Tablet (< lg): Pagination Dots */}
              <div className="flex lg:hidden items-center justify-center gap-1.5" aria-hidden="true">
                {sortedRewards.map((r, idx) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-state-change ${
                      idx === safeIndex ? 'w-6 bg-intelecto' : 'w-1.5 bg-outline'
                    }`}
                  />
                ))}
              </div>

              {/* Desktop (lg+): Responsive Multi-Column Grid */}
              <div className="hidden lg:grid lg:grid-cols-3 xl:grid-cols-4 gap-5 px-page-margin">
                {sortedRewards.map((reward) => (
                  <RewardCard
                    key={reward.id}
                    reward={reward}
                    rewardIcons={rewardIcons}
                    userCoins={profile.coins}
                    userShields={profile.streakShields}
                    variant="grid"
                    onEdit={openEditSheet}
                    onPin={handlePinReward}
                    onRedeem={handlePurchase}
                    formatNumber={formatNumber}
                  />
                ))}
              </div>
            </>
          )}

          {/* Secondary CTA: + Create Reward */}
          <div className="px-page-margin pt-gutter-sm">
            <button
              type="button"
              onClick={openCreateSheet}
              className="w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-surface-container border border-outline-variant px-5 py-3 text-intelecto transition-colors duration-state-change hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-lg">{t('store.createReward')}</span>
            </button>
          </div>
        </section>
      </main>

      <NewRewardSheet open={sheetOpen} rewardToEdit={editingReward} onClose={closeSheet} />
    </AppShell>
  );
};
