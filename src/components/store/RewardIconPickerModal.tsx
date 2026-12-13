import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { RewardIconBadge } from './RewardIconBadge';
import {
  filterRewardIconsCatalog,
  resolveRewardIconSlug,
  type RewardIcon,
  type RewardIconCategory,
} from '../../services/rewardIcons';

interface RewardIconPickerModalProps {
  open: boolean;
  onClose: () => void;
  icons: RewardIcon[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

const CATEGORIES: (RewardIconCategory | 'all')[] = [
  'all',
  'food',
  'leisure',
  'shopping',
  'experience',
  'general',
];

export const RewardIconPickerModal: React.FC<RewardIconPickerModalProps> = ({
  open,
  onClose,
  icons,
  selectedSlug,
  onSelect,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<RewardIconCategory | 'all'>('all');

  const normalizedSelected = resolveRewardIconSlug(selectedSlug);

  const filtered = useMemo(
    () => filterRewardIconsCatalog(search, category, icons),
    [search, category, icons]
  );

  const getCategoryLabel = (cat: RewardIconCategory | 'all') => {
    if (cat === 'all') return t('rewardIcons.allCategories');
    return t(`rewardIcons.categories.${cat}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-page-margin">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={t('rewardIcons.modalTitle')}
            className="relative z-10 w-full max-w-md max-h-[86dvh] flex flex-col rounded-t-xl sm:rounded-xl bg-surface-container border border-outline-variant overflow-hidden"
          >
            {/* Header */}
            <header className="px-page-margin pt-gutter-md pb-gutter-md flex flex-col gap-gutter-md border-b border-outline-variant shrink-0">
              <div className="sm:hidden mx-auto h-1 w-10 rounded-full bg-outline" aria-hidden="true" />
              <div className="flex items-center justify-between gap-gutter-md">
                <h2 className="font-headline text-headline-md text-on-surface">
                  {t('rewardIcons.modalTitle')}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>

              {/* Search Input */}
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('rewardIcons.searchPlaceholder')}
                  className="w-full rounded-full bg-surface-container-high border border-outline-variant pl-10 pr-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
                />
              </div>

              {/* Category Filter Chips */}
              <div className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar pb-0.5">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`shrink-0 rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${
                        active
                          ? 'bg-intelecto-container border-intelecto/50 text-on-intelecto-container'
                          : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {getCategoryLabel(cat)}
                    </button>
                  );
                })}
              </div>
            </header>

            {/* Icons Grid */}
            <div className="flex-1 overflow-y-auto p-page-margin">
              {filtered.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-display-lg text-on-surface-variant">
                    search_off
                  </span>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {t('rewardIcons.emptySearch')}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-gutter-sm p-1">
                  {filtered.map((icon) => {
                    const selected = icon.slug === normalizedSelected;
                    return (
                      <button
                        key={icon.slug}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          onSelect(icon.slug);
                          onClose();
                        }}
                        className={`flex flex-col items-center gap-gutter-xs rounded-lg border-2 p-gutter-sm transition-colors ${
                          selected
                            ? 'bg-intelecto-container/40 border-[#60A5FA] text-on-surface'
                            : 'bg-surface-container-high border-transparent text-on-surface-variant hover:border-outline-variant hover:text-on-surface'
                        }`}
                      >
                        <span
                          className={`shrink-0 rounded-full p-[3px] border-2 transition-colors ${
                            selected ? 'border-[#60A5FA]' : 'border-transparent'
                          }`}
                        >
                          <RewardIconBadge
                            iconKey={icon.slug}
                            icons={icons}
                            alt={icon.label}
                            size={46}
                            shape="circle"
                          />
                        </span>
                        <span className="font-label text-label-sm text-center leading-tight line-clamp-2">
                          {icon.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
