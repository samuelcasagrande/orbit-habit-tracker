import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../components/layout/AppShell';
import { UserAvatar } from '../components/avatar/UserAvatar';
import { ShieldInfoModal } from '../components/modals/ShieldInfoModal';
import { CLAY_ASSETS } from '../assets/clay';
import { useOrbit } from '../context/OrbitContext';
import {
  computeProfileAnalytics,
  type ProfilePeriodFilter,
} from '../engine/habitAnalytics';
import { getLocalDateKey, parseLocalDateKey } from '../engine/gamificationEngine';
import { ATTRIBUTE_STYLES } from '../utils/gamification';
import type { AttributeKey, Language, LedgerEntry } from '../types/orbit';

const HEATMAP_LEVEL_CLASSES = [
  'bg-surface-container-high',
  'bg-primary/60',
  'bg-intelecto',
  'bg-vitalidade',
];

function formatLedgerGroupHeading(
  dateKey: string,
  todayKey: string,
  lang: Language,
  todayLabel: string
): string {
  const d = parseLocalDateKey(dateKey);
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  const shortDate = d
    .toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    .replace(/\./g, '');
  if (dateKey === todayKey) {
    return `${todayLabel} • ${shortDate}`;
  }
  const weekday = d
    .toLocaleDateString(locale, { weekday: 'short' })
    .replace(/\./g, '');
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${shortDate}`;
}

function formatShortDayLabel(dateKey: string, lang: Language): string {
  const d = parseLocalDateKey(dateKey);
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  return d
    .toLocaleDateString(locale, { weekday: 'narrow' })
    .toUpperCase();
}

function formatDateTooltip(dateKey: string, lang: Language): string {
  const d = parseLocalDateKey(dateKey);
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  return d
    .toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    .replace(/\./g, '');
}

export const ProfileScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile, habits, habitLogs, ledger, formatNumber } = useOrbit();

  const [shieldModalOpen, setShieldModalOpen] = useState(false);
  const [showRuleInfo, setShowRuleInfo] = useState<'streak' | 'perfect' | null>(null);
  const [periodFilter, setPeriodFilter] = useState<ProfilePeriodFilter>('all');
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const ledgerSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (searchParams.get('section') === 'extrato') {
      const id = window.setTimeout(() => {
        ledgerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return () => window.clearTimeout(id);
    }
  }, [searchParams]);

  const xpPercent = Math.min(100, Math.round((profile.xp / profile.xpForNextLevel) * 100));
  const attributeOrder: AttributeKey[] = ['vitality', 'intellect', 'order', 'creation'];
  const todayKey = getLocalDateKey();
  const lang = (profile.language as Language) || 'pt-BR';

  const selectedHabit = useMemo(
    () => (selectedHabitId === 'all' ? null : habits.find((h) => h.id === selectedHabitId) ?? null),
    [habits, selectedHabitId]
  );

  const analytics = useMemo(
    () =>
      computeProfileAnalytics({
        period: periodFilter,
        selectedHabit,
        habits,
        habitLogs,
        ledger,
        profileCurrentStreak: profile.currentStreak,
        profileBestStreak: profile.bestStreak,
        profilePerfectDays: profile.perfectDaysCount,
        todayKey,
      }),
    [
      periodFilter,
      selectedHabit,
      habits,
      habitLogs,
      ledger,
      profile.currentStreak,
      profile.bestStreak,
      profile.perfectDaysCount,
      todayKey,
    ]
  );

  const groupedLedger = useMemo(() => {
    const groups = new Map<string, { daily: LedgerEntry[]; rollover: LedgerEntry[] }>();
    for (const entry of analytics.filteredLedger.slice(0, 80)) {
      const dateKey = entry.effectiveDate || todayKey;
      const bucket = groups.get(dateKey) ?? { daily: [], rollover: [] };
      if (entry.eventType === 'penalty' || entry.eventType === 'shield_used') {
        bucket.rollover.push(entry);
      } else {
        bucket.daily.push(entry);
      }
      groups.set(dateKey, bucket);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [analytics.filteredLedger, todayKey]);

  const periodOptions: { id: ProfilePeriodFilter; label: string }[] = [
    { id: '7d', label: t('profile.period7d') },
    { id: '30d', label: t('profile.period30d') },
    { id: 'all', label: t('profile.periodAll') },
  ];

  const periodSubtitle =
    periodFilter === '7d'
      ? t('profile.last7Days')
      : periodFilter === '30d'
        ? t('profile.last30Days')
        : t('profile.last12Weeks');

  const hasActiveFilter = periodFilter !== 'all' || selectedHabitId !== 'all';

  return (
    <AppShell showBottomNav>
      {/* Top Bar */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-on-surface">{t('profile.title')}</h1>

        <button
          type="button"
          onClick={() => navigate('/configuracoes')}
          aria-label={t('nav.settings')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-headline-md">settings</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-page-margin pb-28 lg:pb-12 flex flex-col gap-gutter-xl">
        {/* Hero Profile Section */}
        <section aria-label="Resumo do jogador" className="flex flex-col items-center gap-gutter-md">
          {/* Profile Picture / Gender Silhouette + Edit Trigger */}
          <div className="relative inline-flex h-24 w-24 items-center justify-center rounded-full bg-surface-container border border-intelecto/40 p-1">
            <UserAvatar config={profile.avatar} size="full" alt={profile.displayName} />
            <button
              type="button"
              onClick={() => navigate('/onboarding?mode=edit')}
              aria-label="Editar perfil e foto"
              className="absolute bottom-0 right-0 z-50 h-8 w-8 rounded-full bg-primary text-on-primary flex items-center justify-center border-2 border-surface hover:bg-intelecto transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-md">edit</span>
            </button>
          </div>

          <div className="flex flex-col items-center gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {profile.displayName}
              </h2>
              <span className="rounded-full bg-primary px-2.5 py-0.5 font-label text-label-sm text-on-primary tabular-nums">
                {t('profile.levelBadge', { level: profile.level })}
              </span>
            </div>
            <span className="font-body text-body-sm text-intelecto tabular-nums">
              {formatNumber(profile.xp)} / {formatNumber(profile.xpForNextLevel)} XP
            </span>
          </div>

          {/* Permanent XP Bar */}
          <div
            className="w-full max-w-xs h-2.5 rounded-full bg-surface-container-high overflow-hidden"
            role="progressbar"
            aria-valuenow={profile.xp}
            aria-valuemin={0}
            aria-valuemax={profile.xpForNextLevel}
          >
            <div
              className="h-full rounded-full bg-intelecto transition-[width] duration-surface-enter"
              style={{ width: `${xpPercent}%` }}
            />
          </div>

          {/* Compact Utility Perks Card */}
          <article className="w-full rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined material-symbols-filled text-moeda text-title-md"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span className="font-body text-body-md text-on-surface">
                {t('profile.currentPerfectBonus')}{' '}
                <span className="font-label text-moeda tabular-nums">
                  +{profile.perfectDayBonusPercent}%
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShieldModalOpen(true)}
              className="w-full flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant text-left hover:opacity-90 transition-opacity"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <img
                  src={CLAY_ASSETS.clayShield}
                  alt=""
                  aria-hidden="true"
                  className="h-5 w-5 rounded-full object-cover shrink-0"
                />
                <span className="font-body text-body-md text-on-surface">
                  {t('profile.nextFreeShield')}{' '}
                  <span className="font-label text-ordem tabular-nums">
                    {t('profile.levelLabel', { level: profile.nextFreeShieldLevel })}
                  </span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-ordem shrink-0">
                <span className="tabular-nums">{profile.streakShields}</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  info
                </span>
              </span>
            </button>
          </article>
        </section>

        {/* 2x2 RPG Attributes Grid */}
        <section aria-labelledby="atributos-heading" className="flex flex-col gap-gutter-md">
          <h2 id="atributos-heading" className="font-headline text-headline-md text-on-surface">
            {t('profile.attributesHeading')}
          </h2>

          <div className="grid grid-cols-2 gap-gutter-sm">
            {attributeOrder.map((key) => {
              const stat = profile.attributes[key];
              const styles = ATTRIBUTE_STYLES[key];
              return (
                <article
                  key={key}
                  className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-label text-label-lg ${styles.text}`}>
                      {t(`attributes.${key}`)}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {t('home.levelShort', { level: stat.level })}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-surface-enter ${styles.barBg}`}
                      style={{ width: `${stat.progressPercent}%` }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Unified Period & Habit Filter Controls for Stats + Coin Extract */}
        <section
          aria-label={t('profile.filtersLabel')}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-outline-variant/60"
        >
          {/* Period Filter Pill Bar */}
          <div
            role="tablist"
            aria-label={t('profile.periodFilterLabel')}
            className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant p-1 self-start"
          >
            {periodOptions.map((opt) => {
              const active = periodFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPeriodFilter(opt.id)}
                  className={`rounded-full px-3.5 py-1.5 font-label text-label-sm transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Compact Habit Filter Dropdown */}
          <div className="relative flex items-center sm:max-w-[240px] w-full sm:w-auto">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant pointer-events-none absolute left-3"
              aria-hidden="true"
            >
              filter_list
            </span>
            <select
              aria-label={t('profile.habitFilterLabel')}
              value={selectedHabitId}
              onChange={(e) => setSelectedHabitId(e.target.value)}
              className="w-full appearance-none rounded-full bg-surface-container border border-outline-variant pl-9 pr-9 py-2 font-label text-label-sm text-on-surface focus:outline-none focus:border-intelecto transition-colors cursor-pointer"
            >
              <option value="all">{t('profile.allHabits')}</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title}
                </option>
              ))}
            </select>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant pointer-events-none absolute right-2.5"
              aria-hidden="true"
            >
              expand_more
            </span>
          </div>
        </section>

        {/* Consistency Heatmap & Filtered Stats Summary Card */}
        <section
          aria-labelledby="consistencia-heading"
          className="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col">
              <h2 id="consistencia-heading" className="font-title text-title-md text-on-surface">
                {selectedHabit ? selectedHabit.title : t('profile.consistency')}
              </h2>
              <span className="font-body text-[12px] text-on-surface-variant">
                {periodSubtitle}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-vitalidade-container/40 border border-vitalidade/35 px-3 py-1 font-label text-label-sm text-vitalidade tabular-nums">
              {t('profile.completionRateBadge', { percent: analytics.completionRatePercent })}
            </span>
          </div>

          {/* Period-adaptive Heatmap */}
          {periodFilter === '7d' ? (
            <div className="grid grid-cols-7 gap-2" aria-label="Mapa de calor de consistência">
              {analytics.heatmapDays.map((cell) => (
                <div key={cell.dateKey} className="flex flex-col items-center gap-1">
                  <span
                    title={`${formatDateTooltip(cell.dateKey, lang)} • ${cell.completed}/${cell.scheduled}`}
                    className={`w-full h-7 rounded-md ${HEATMAP_LEVEL_CLASSES[cell.level] ?? HEATMAP_LEVEL_CLASSES[0]}`}
                  />
                  <span className="font-label text-[10px] text-on-surface-variant">
                    {formatShortDayLabel(cell.dateKey, lang)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div
              className={`grid gap-1.5 ${periodFilter === '30d' ? 'grid-cols-10' : 'grid-cols-12'}`}
              aria-label="Mapa de calor de consistência"
            >
              {analytics.heatmapDays.map((cell) => (
                <span
                  key={cell.dateKey}
                  title={`${formatDateTooltip(cell.dateKey, lang)} • ${cell.completed}/${cell.scheduled}`}
                  className={`h-4 rounded-sm ${HEATMAP_LEVEL_CLASSES[cell.level] ?? HEATMAP_LEVEL_CLASSES[0]}`}
                />
              ))}
            </div>
          )}

          {/* Filtered Stats Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <div className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-2.5 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-on-surface-variant">
                {t('profile.completionRateLabel')}
              </span>
              <span className="font-headline text-title-md text-vitalidade tabular-nums">
                {analytics.completionRatePercent}%
              </span>
              <span className="font-body text-[11px] text-on-surface-variant tabular-nums">
                {t('profile.completedSummary', {
                  done: analytics.completedOccurrences,
                  total: analytics.scheduledOccurrences,
                })}
              </span>
            </div>

            <div className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-2.5 flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('profile.currentStreakLabel')}
                </span>
                <button
                  type="button"
                  onClick={() => setShowRuleInfo((prev) => (prev === 'streak' ? null : 'streak'))}
                  aria-label={t('profile.streakRuleHint')}
                  title={t('profile.streakRuleHint')}
                  className="text-on-surface-variant hover:text-intelecto transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">info</span>
                </button>
              </div>
              <span className="font-headline text-title-md text-intelecto tabular-nums">
                {t('profile.daysCount', { count: analytics.currentStreak })}
              </span>
              <span className="font-body text-[11px] text-on-surface-variant">
                {t('profile.streakRuleShort')}
              </span>
            </div>

            <div className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-2.5 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-on-surface-variant">
                {t('profile.bestStreakLabel')}
              </span>
              <span className="font-headline text-title-md text-on-surface tabular-nums">
                {t('profile.daysCount', { count: analytics.bestStreak })}
              </span>
              <span className="font-body text-[11px] text-on-surface-variant">
                {t('profile.bestStreakSub')}
              </span>
            </div>

            <div className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-2.5 flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('profile.perfectDaysLabel')}
                </span>
                <button
                  type="button"
                  onClick={() => setShowRuleInfo((prev) => (prev === 'perfect' ? null : 'perfect'))}
                  aria-label={t('profile.perfectRuleHint')}
                  title={t('profile.perfectRuleHint')}
                  className="text-on-surface-variant hover:text-vitalidade transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">info</span>
                </button>
              </div>
              <span className="font-headline text-title-md text-vitalidade tabular-nums">
                {analytics.perfectDaysCount}
              </span>
              <span className="font-body text-[11px] text-on-surface-variant">
                {t('profile.perfectRuleShort')}
              </span>
            </div>
          </div>

          {showRuleInfo && (
            <div className="rounded-md bg-intelecto-container/30 border border-intelecto/35 px-3 py-2 flex items-start justify-between gap-2">
              <p className="font-body text-body-sm text-on-surface text-pretty">
                {showRuleInfo === 'streak'
                  ? t('profile.streakRuleHint')
                  : t('profile.perfectRuleHint')}
              </p>
              <button
                type="button"
                onClick={() => setShowRuleInfo(null)}
                aria-label={t('common.close')}
                className="text-on-surface-variant hover:text-on-surface shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          )}
        </section>

        {/* Coin Ledger Feed — Filtered by Period & Habit, Grouped by Effective Date */}
        <section
          ref={ledgerSectionRef}
          id="extrato"
          aria-labelledby="extrato-heading"
          className="scroll-mt-6 flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 id="extrato-heading" className="font-headline text-headline-md text-on-surface">
                {t('profile.ledger')}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-label text-label-sm tabular-nums ${
                  analytics.periodNetCoins >= 0
                    ? 'bg-vitalidade-container/30 border-vitalidade/35 text-vitalidade'
                    : 'bg-error-container/30 border-error/35 text-error'
                }`}
              >
                {analytics.periodNetCoins > 0
                  ? `+${formatNumber(analytics.periodNetCoins)}`
                  : formatNumber(analytics.periodNetCoins)}
                <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-4 w-4 shrink-0" />
              </span>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setPeriodFilter('all');
                  setSelectedHabitId('all');
                }}
                className="inline-flex items-center gap-1 rounded-full bg-surface-container border border-outline-variant px-3 py-1 font-label text-label-sm text-intelecto hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  close
                </span>
                <span>{t('profile.clearFilters')}</span>
              </button>
            )}
          </div>

          {groupedLedger.length === 0 ? (
            <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg text-center">
              <span className="font-body text-body-sm text-on-surface-variant">
                {hasActiveFilter ? t('profile.emptyFilteredLedger') : t('profile.emptyLedger')}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {groupedLedger.map(([dateKey, group]) => {
                const heading = formatLedgerGroupHeading(
                  dateKey,
                  todayKey,
                  lang,
                  t('nav.today')
                );

                const renderRow = (entry: LedgerEntry) => {
                  const isShield = entry.eventType === 'shield_used';
                  const amountColor = isShield
                    ? 'text-ordem'
                    : entry.amount < 0
                      ? 'text-error'
                      : entry.eventType === 'perfect_day' || entry.eventType === 'epic_bonus'
                        ? 'text-moeda'
                        : 'text-vitalidade';
                  const signed =
                    entry.amount > 0 ? `+${formatNumber(entry.amount)}` : formatNumber(entry.amount);

                  return (
                    <div
                      key={entry.id}
                      className="px-gutter-lg py-3 flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-body-md text-on-surface truncate">
                          {entry.label}
                        </span>
                        <span className="font-body text-[12px] text-on-surface-variant">
                          {entry.timestampLabel}
                        </span>
                      </div>
                      {isShield ? (
                        <span className="inline-flex items-center gap-1 font-label text-label-lg text-ordem shrink-0">
                          -1
                          <img
                            src={CLAY_ASSETS.clayShield}
                            alt={t('shieldModal.title')}
                            className="h-5 w-5 rounded-full object-cover shrink-0"
                          />
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 font-label text-label-lg tabular-nums shrink-0 ${amountColor}`}
                        >
                          {signed}
                          <img
                            src={CLAY_ASSETS.clayCoin}
                            alt={t('currency')}
                            className="h-5 w-5 shrink-0"
                          />
                        </span>
                      )}
                    </div>
                  );
                };

                return (
                  <div
                    key={dateKey}
                    className="rounded-lg bg-surface-container border border-outline-variant overflow-hidden"
                  >
                    <div className="px-gutter-lg py-2 bg-surface-container-high/60 border-b border-outline-variant flex items-center justify-between">
                      <span className="font-label text-label-sm text-on-surface">{heading}</span>
                      <span className="font-label text-[11px] text-on-surface-variant tabular-nums">
                        {group.daily.length + group.rollover.length}
                      </span>
                    </div>

                    {group.daily.length > 0 && (
                      <div className="divide-y divide-outline-variant/60">
                        {group.daily.map(renderRow)}
                      </div>
                    )}

                    {group.rollover.length > 0 && (
                      <div
                        className={`${
                          group.daily.length > 0 ? 'border-t border-error/25' : ''
                        } bg-error-container/10`}
                      >
                        <div className="px-gutter-lg pt-2 pb-1 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[15px] text-error">
                            nightlight
                          </span>
                          <span className="font-label text-[11px] uppercase tracking-wide text-error">
                            {t('profile.rolloverSectionLabel')}
                          </span>
                        </div>
                        <div className="divide-y divide-error/15">
                          {group.rollover.map(renderRow)}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <ShieldInfoModal open={shieldModalOpen} onClose={() => setShieldModalOpen(false)} />
    </AppShell>
  );
};
