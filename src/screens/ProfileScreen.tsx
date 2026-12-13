import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../components/layout/AppShell';
import { UserAvatar } from '../components/avatar/UserAvatar';
import { ShieldInfoModal } from '../components/modals/ShieldInfoModal';
import { CLAY_ASSETS } from '../assets/clay';
import { useOrbit } from '../context/OrbitContext';
import { getLocalDateKey, parseLocalDateKey } from '../engine/gamificationEngine';
import { ATTRIBUTE_STYLES } from '../utils/gamification';
import type { AttributeKey, Language, LedgerEntry } from '../types/orbit';

const HEATMAP_LEVEL_CLASSES = [
  'bg-surface-container-high',
  'bg-primary/60',
  'bg-intelecto',
  'bg-vitalidade',
];

function formatLedgerGroupHeading(dateKey: string, todayKey: string, lang: Language, todayLabel: string): string {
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

export const ProfileScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, ledger, heatmapCells, formatNumber } = useOrbit();
  const [shieldModalOpen, setShieldModalOpen] = useState(false);
  const [showRuleInfo, setShowRuleInfo] = useState<'streak' | 'perfect' | null>(null);

  const xpPercent = Math.min(100, Math.round((profile.xp / profile.xpForNextLevel) * 100));
  const attributeOrder: AttributeKey[] = ['vitality', 'intellect', 'order', 'creation'];
  const todayKey = getLocalDateKey();

  const groupedLedger = useMemo(() => {
    const groups = new Map<string, { daily: LedgerEntry[]; rollover: LedgerEntry[] }>();
    for (const entry of ledger.slice(0, 40)) {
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
  }, [ledger, todayKey]);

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

        {/* GitHub-style Consistency Heatmap Card */}
        <section
          aria-labelledby="consistencia-heading"
          className="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between">
            <h2 id="consistencia-heading" className="font-title text-title-md text-on-surface">
              {t('profile.consistency')}
            </h2>
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('profile.last12Weeks')}
            </span>
          </div>

          <div className="grid grid-cols-12 gap-1.5" aria-label="Mapa de calor de consistência">
            {heatmapCells.map((level, idx) => (
              <span
                key={idx}
                className={`h-4 rounded-sm ${HEATMAP_LEVEL_CLASSES[level] ?? HEATMAP_LEVEL_CLASSES[0]}`}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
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
                {t('profile.daysCount', { count: profile.currentStreak })}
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
                {t('profile.daysCount', { count: profile.bestStreak })}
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
                {profile.perfectDaysCount}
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

        {/* Coin Ledger Feed — Grouped by Effective Date (separating Rollover Penalties cleanly) */}
        <section aria-labelledby="extrato-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="extrato-heading" className="font-headline text-headline-md text-on-surface">
              {t('profile.ledger')}
            </h2>
            <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-6 w-6 shrink-0" />
          </div>

          {groupedLedger.length === 0 ? (
            <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg text-center">
              <span className="font-body text-body-sm text-on-surface-variant">
                {t('profile.emptyLedger')}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {groupedLedger.map(([dateKey, group]) => {
                const heading = formatLedgerGroupHeading(
                  dateKey,
                  todayKey,
                  profile.language,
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
