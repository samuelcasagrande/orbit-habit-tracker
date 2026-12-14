import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../../assets/clay';
import { RewardIconBadge } from './RewardIconBadge';
import { RewardIconPickerModal } from './RewardIconPickerModal';
import { useOrbit } from '../../context/OrbitContext';
import {
  DEFAULT_REWARD_ICON_SLUG,
  FALLBACK_REWARD_ICONS,
  fetchRewardIcons,
  getSuggestedRewardIcons,
  resolveRewardIconSlug,
  type RewardIcon,
} from '../../services/rewardIcons';
import { getAutoRarity, RARITY_STYLES } from '../../utils/gamification';
import type { Rarity, Reward, RewardIconKey } from '../../types/orbit';

interface NewRewardSheetProps {
  open: boolean;
  rewardToEdit?: Reward | null;
  onClose: () => void;
}

const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary'];

export const NewRewardSheet: React.FC<NewRewardSheetProps> = ({
  open,
  rewardToEdit = null,
  onClose,
}) => {
  const { t } = useTranslation();
  const { addReward, updateReward, deleteReward, showToast } = useOrbit();

  const isEditing = Boolean(rewardToEdit);
  const isSystemShield = rewardToEdit?.systemItemType === 'streak_shield';

  const [rewardIcons, setRewardIcons] = useState<RewardIcon[]>(FALLBACK_REWARD_ICONS);
  const [iconModalOpen, setIconModalOpen] = useState(false);

  const [iconKey, setIconKey] = useState<RewardIconKey>(DEFAULT_REWARD_ICON_SLUG);
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState(250);
  const [manualRarity, setManualRarity] = useState<Rarity | null>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const [isRecurring, setIsRecurring] = useState(true);
  const [weeklyLimit, setWeeklyLimit] = useState<number | null>(2);
  const [voucherExpiryDays, setVoucherExpiryDays] = useState(15);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const rulesSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    fetchRewardIcons().then((list) => {
      if (active && list.length > 0) setRewardIcons(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const suggestedIcons = useMemo(
    () => getSuggestedRewardIcons(title, rewardIcons, 5),
    [title, rewardIcons]
  );

  const handleToggleRules = () => {
    setRulesExpanded((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => {
          rulesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        });
      }
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setRulesExpanded(false);
    setIconModalOpen(false);
    if (rewardToEdit) {
      setIconKey(
        rewardToEdit.systemItemType === 'streak_shield'
          ? 'streak_shield'
          : resolveRewardIconSlug(rewardToEdit.iconKey)
      );
      setTitle(rewardToEdit.title);
      setCost(rewardToEdit.costCoins);
      const autoRarity = getAutoRarity(rewardToEdit.costCoins);
      setManualRarity(rewardToEdit.rarity !== autoRarity ? rewardToEdit.rarity : null);
      setIsPinned(rewardToEdit.isPinned);
      setIsRecurring(rewardToEdit.isRecurring);
      setWeeklyLimit(rewardToEdit.weeklyLimit);
      setVoucherExpiryDays(rewardToEdit.voucherExpiryDays);
    } else {
      setIconKey(DEFAULT_REWARD_ICON_SLUG);
      setTitle('');
      setCost(250);
      setManualRarity(null);
      setIsPinned(false);
      setIsRecurring(true);
      setWeeklyLimit(2);
      setVoucherExpiryDays(15);
    }
  }, [open, rewardToEdit]);

  const rarity: Rarity = manualRarity ?? getAutoRarity(cost);
  const rarityStyle = RARITY_STYLES[rarity];

  const handleCostChange = (delta: number) => {
    setCost((c) => Math.max(10, c + delta));
    setManualRarity(null);
  };

  const handleCostInput = (raw: string) => {
    const parsed = parseInt(raw.replace(/\D/g, ''), 10);
    if (Number.isNaN(parsed)) {
      setCost(10);
    } else {
      setCost(Math.min(999999, Math.max(1, parsed)));
    }
    setManualRarity(null);
  };

  const handleCycleRarity = () => {
    const idx = RARITY_ORDER.indexOf(rarity);
    setManualRarity(RARITY_ORDER[(idx + 1) % RARITY_ORDER.length]);
  };

  const handleSave = () => {
    const cleanTitle = isSystemShield
      ? t('shieldModal.title')
      : title.trim() || t('newReward.defaultTitle');
    const safeCost = Math.max(10, Math.round(cost));
    const payload = {
      title: cleanTitle,
      iconKey: isSystemShield ? 'streak_shield' : resolveRewardIconSlug(iconKey),
      costCoins: safeCost,
      rarity: isSystemShield ? ('rare' as Rarity) : rarity,
      isPinned,
      isRecurring: isSystemShield ? true : isRecurring,
      weeklyLimit: isSystemShield || isRecurring ? weeklyLimit : null,
      voucherExpiryDays,
      systemItemType: isSystemShield ? ('streak_shield' as const) : null,
    };

    if (rewardToEdit) {
      updateReward(rewardToEdit.id, payload);
      showToast(t('newReward.updatedToast', { title: cleanTitle }));
    } else {
      addReward(payload);
      showToast(t('newReward.createdToast', { title: cleanTitle }));
    }
    setManualRarity(null);
    onClose();
  };

  const handleDelete = () => {
    if (!rewardToEdit) return;
    deleteReward(rewardToEdit.id);
    showToast(t('newReward.deletedToast', { title: rewardToEdit.title }));
    setConfirmDelete(false);
    onClose();
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />

            {/* Bottom Sheet Container */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label={isEditing ? t('newReward.editTitle') : t('newReward.title')}
              className="relative z-10 w-full max-w-md max-h-[92dvh] flex flex-col rounded-t-xl bg-surface-container border-t border-outline-variant overflow-hidden"
            >
              {/* Handle + Header */}
              <header className="px-page-margin pt-gutter-md pb-gutter-md flex flex-col gap-gutter-md border-b border-outline-variant shrink-0">
                <div className="mx-auto h-1 w-10 rounded-full bg-outline" aria-hidden="true" />
                <div className="flex items-center justify-between gap-gutter-md">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    {isSystemShield
                      ? t('newReward.editShieldTitle')
                      : isEditing
                        ? t('newReward.editTitle')
                        : t('newReward.title')}
                  </h2>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('common.close')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-title-md">close</span>
                  </button>
                </div>
              </header>

              {/* Scrollable Form Body */}
              <div className="flex-1 min-h-0 overflow-y-auto px-page-margin pt-gutter-lg pb-8 flex flex-col gap-gutter-xl">
                {/* Reward Name + Selected Icon Button (or locked identity card for permanent Streak Shield) */}
                {isSystemShield ? (
                  <section className="shrink-0 rounded-lg bg-ordem-container/25 border border-ordem/40 p-gutter-lg flex items-center gap-gutter-md">
                    <RewardIconBadge
                      iconKey="streak_shield"
                      icons={rewardIcons}
                      alt={t('shieldModal.title')}
                      size={56}
                      shape="circle"
                    />
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-title text-title-md text-on-surface">
                          {t('shieldModal.title')}
                        </span>
                        <span className="rounded-full bg-ordem-container border border-ordem/40 px-2 py-0.5 font-label text-[11px] text-ordem">
                          {t('store.essentialBadge')}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                        {t('newReward.systemShieldNote')}
                      </p>
                    </div>
                  </section>
                ) : (
                <section className="shrink-0 flex flex-col gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="reward-name" className="font-label text-label-sm text-on-surface-variant">
                      {t('newReward.nameLabel')}
                    </label>
                    <div className="flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setIconModalOpen(true)}
                        aria-label={t('rewardIcons.chooseIcon')}
                        className="shrink-0 rounded-full p-[3px] border-2 border-[#60A5FA]/70 hover:border-[#60A5FA] bg-surface-container transition-colors"
                      >
                        <RewardIconBadge
                          iconKey={iconKey}
                          icons={rewardIcons}
                          alt={title || t('newReward.iconLabel')}
                          size={42}
                          shape="circle"
                        />
                      </button>
                      <input
                        id="reward-name"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={t('newReward.namePlaceholder')}
                        className="flex-1 min-w-0 rounded-md bg-surface-container-high border border-outline-variant px-gutter-lg py-3 font-title text-title-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Compact Horizontal Strip of Top 5 Smart-Suggested Icons + "Ver todos" */}
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-2 -mx-2 flex-1 min-w-0">
                      {suggestedIcons.map((icon) => {
                        const isSelected = icon.slug === resolveRewardIconSlug(iconKey);
                        return (
                          <button
                            key={icon.slug}
                            type="button"
                            onClick={() => setIconKey(icon.slug)}
                            title={icon.label}
                            aria-label={icon.label}
                            aria-pressed={isSelected}
                            className={`shrink-0 rounded-full p-[3px] border-2 transition-colors duration-state-change active:scale-95 ${
                              isSelected
                                ? 'border-[#60A5FA] bg-[#60A5FA]/15'
                                : 'border-transparent opacity-80 hover:opacity-100 hover:border-outline-variant'
                            }`}
                          >
                            <RewardIconBadge
                              iconKey={icon.slug}
                              icons={rewardIcons}
                              alt={icon.label}
                              size={38}
                              shape="circle"
                            />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIconModalOpen(true)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full bg-surface-container-high border border-outline-variant px-3 py-1.5 font-label text-label-sm text-intelecto hover:border-intelecto/40 transition-colors"
                    >
                      <span>{t('habitIcons.seeAll')}</span>
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        grid_view
                      </span>
                    </button>
                  </div>
                </section>
                )}

                {/* Cost Stepper + Automatic/Overridable Rarity Badge */}
                <section className="shrink-0 flex flex-col gap-gutter-sm rounded-lg bg-surface-container-high border border-outline-variant p-gutter-lg">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {t('newReward.costLabel')}
                    </span>
                    {!isSystemShield && (
                      <button
                        type="button"
                        onClick={handleCycleRarity}
                        title="Clique para ajustar a raridade manualmente"
                        className={`inline-flex items-center gap-1 font-label text-label-sm rounded-full px-2.5 py-0.5 transition-transform active:scale-95 ${rarityStyle.badge}`}
                      >
                        <span>{t(`rarity.${rarity}`)}</span>
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          tune
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-gutter-md pt-gutter-xs">
                    <button
                      type="button"
                      onClick={() => handleCostChange(isSystemShield ? -10 : -50)}
                      aria-label="Diminuir custo"
                      className="h-10 w-10 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center hover:border-intelecto active:scale-95 transition-transform duration-state-change"
                    >
                      <span className="material-symbols-outlined text-title-md">remove</span>
                    </button>

                    <label className="inline-flex items-center gap-gutter-sm">
                      <span className="sr-only">{t('newReward.costLabel')}</span>
                      <input
                        type="number"
                        min={10}
                        max={999999}
                        step={10}
                        value={cost}
                        onChange={(e) => handleCostInput(e.target.value)}
                        onBlur={() => setCost((c) => Math.max(10, c))}
                        className="w-28 rounded-md bg-surface-container border border-outline-variant px-2 py-1 text-center font-headline text-headline-lg text-moeda tabular-nums focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
                      />
                      <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-7 w-7 shrink-0" />
                    </label>

                    <button
                      type="button"
                      onClick={() => handleCostChange(isSystemShield ? 10 : 50)}
                      aria-label="Aumentar custo"
                      className="h-10 w-10 rounded-full bg-intelecto-container border border-intelecto/40 text-on-intelecto-container flex items-center justify-center hover:bg-primary hover:text-on-primary active:scale-95 transition-transform duration-state-change"
                    >
                      <span className="material-symbols-outlined text-title-md">add</span>
                    </button>
                  </div>
                </section>

                {/* Pin as Primary Goal Switch */}
                <section className="shrink-0 flex items-center justify-between gap-gutter-md rounded-lg bg-surface-container-high border border-outline-variant p-gutter-lg">
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className="material-symbols-outlined material-symbols-filled text-lendario text-headline-md"
                      aria-hidden="true"
                    >
                      flag
                    </span>
                    <span className="font-title text-title-md text-on-surface">
                      {t('newReward.pinLabel')}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPinned}
                    aria-label={t('newReward.pinLabel')}
                    onClick={() => setIsPinned((p) => !p)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-state-change ${
                      isPinned
                        ? 'bg-primary'
                        : 'bg-surface-container border border-outline-variant'
                    }`}
                  >
                    <span
                      className={`inline-block rounded-full transition-transform duration-state-change ${
                        isPinned
                          ? 'h-6 w-6 translate-x-5 bg-on-primary'
                          : 'h-5 w-5 translate-x-0 bg-on-surface-variant'
                      }`}
                    />
                  </button>
                </section>

                {/* Progressive Disclosure Accordion: Rules & Limits */}
                <section
                  ref={rulesSectionRef}
                  className="shrink-0 rounded-lg bg-surface-container-high border border-outline-variant overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={rulesExpanded}
                    onClick={handleToggleRules}
                    className="w-full flex items-center justify-between gap-gutter-md p-gutter-lg text-left hover:bg-surface-container transition-colors duration-state-change"
                  >
                    <span className="font-label text-label-lg text-on-surface-variant">
                      {t('newReward.rulesAccordion')}
                    </span>
                    <span className="material-symbols-outlined text-headline-md text-on-surface-variant">
                      {rulesExpanded ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>

                  {rulesExpanded && (
                    <div className="px-gutter-lg pb-gutter-lg pt-gutter-sm flex flex-col gap-gutter-md border-t border-outline-variant">
                      {!isSystemShield && (
                        <div className="flex items-center justify-between">
                          <span className="font-body text-body-md text-on-surface">
                            {t('newReward.frequency')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsRecurring((r) => !r)}
                            className="rounded-full bg-intelecto-container px-3 py-1 font-label text-label-sm text-on-intelecto-container"
                          >
                            {isRecurring ? t('newReward.recurring') : t('newReward.oneTime')}
                          </button>
                        </div>
                      )}

                      {(isSystemShield || isRecurring) && (
                        <div className="flex items-center justify-between">
                          <span className="font-body text-body-md text-on-surface">
                            {t('newReward.weeklyLimit')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setWeeklyLimit((prev) => (prev === null ? 1 : prev >= 3 ? null : prev + 1))
                            }
                            className="rounded-full bg-surface-container border border-outline-variant px-3 py-1 font-label text-label-sm text-on-surface-variant tabular-nums"
                          >
                            {weeklyLimit
                              ? t('newReward.perWeek', { count: weeklyLimit })
                              : t('newReward.noLimit')}
                          </button>
                        </div>
                      )}

                      {!isSystemShield && (
                        <div className="flex items-center justify-between">
                          <span className="font-body text-body-md text-on-surface">
                            {t('newReward.voucherValidity')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setVoucherExpiryDays((d) => (d === 7 ? 15 : d === 15 ? 30 : 7))
                            }
                            className="rounded-full bg-surface-container border border-outline-variant px-3 py-1 font-label text-label-sm text-on-surface-variant tabular-nums"
                          >
                            {t('newReward.daysAfterRedeem', { days: voucherExpiryDays })}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>

              {/* Fixed Bottom Primary CTA */}
              <footer className="bg-surface-container border-t border-outline-variant px-page-margin py-gutter-lg shrink-0">
                {isEditing && !isSystemShield && confirmDelete ? (
                  <div className="flex flex-col gap-gutter-sm">
                    <p className="font-body text-body-sm text-on-surface text-center">
                      {t('newReward.confirmDelete', { title: rewardToEdit?.title })}
                    </p>
                    <div className="flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 inline-flex items-center justify-center rounded-full bg-surface-container-high border border-outline-variant px-4 py-3 font-label text-label-lg text-on-surface hover:bg-surface-container transition-colors"
                      >
                        {t('common.cancel')}
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-error px-4 py-3 font-label text-label-lg text-on-error hover:opacity-90 active:scale-[0.99] transition-all"
                      >
                        <span className="material-symbols-outlined text-title-md">delete</span>
                        <span>{t('newReward.deleteReward')}</span>
                      </button>
                    </div>
                  </div>
                ) : isEditing && !isSystemShield ? (
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      aria-label={t('newReward.deleteReward')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-container-high border border-error/45 px-4 py-3.5 text-error hover:bg-error-container/40 transition-colors active:scale-[0.98]"
                    >
                      <span className="material-symbols-outlined text-title-md">delete</span>
                      <span className="font-label text-label-lg">{t('newReward.deleteReward')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="flex-1 inline-flex items-center justify-center rounded-full bg-primary px-5 py-3.5 text-on-primary transition-colors duration-state-change hover:bg-intelecto active:scale-[0.99]"
                    >
                      <span className="font-label text-label-lg">{t('newReward.updateReward')}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSave}
                    className="w-full inline-flex items-center justify-center rounded-full bg-primary px-5 py-3.5 text-on-primary transition-colors duration-state-change hover:bg-intelecto active:scale-[0.99]"
                  >
                    <span className="font-label text-label-lg">
                      {isEditing ? t('newReward.updateReward') : t('newReward.saveReward')}
                    </span>
                  </button>
                )}
              </footer>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <RewardIconPickerModal
        open={iconModalOpen}
        onClose={() => setIconModalOpen(false)}
        icons={rewardIcons}
        selectedSlug={iconKey}
        onSelect={(slug) => setIconKey(slug)}
      />
    </>
  );
};
