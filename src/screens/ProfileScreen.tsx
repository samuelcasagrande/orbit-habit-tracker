import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../components/layout/AppShell';
import { CLAY_ASSETS } from '../assets/clay';
import { useOrbit } from '../context/OrbitContext';
import { ATTRIBUTE_STYLES } from '../utils/gamification';
import type { AttributeKey } from '../types/orbit';

const HEATMAP_LEVEL_CLASSES = [
  'bg-surface-container-high',
  'bg-primary/60',
  'bg-intelecto',
  'bg-vitalidade',
];

export const ProfileScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, ledger, heatmapCells, formatNumber } = useOrbit();

  const xpPercent = Math.min(100, Math.round((profile.xp / profile.xpForNextLevel) * 100));
  const avatarSrc =
    profile.avatar.gender === 'female'
      ? CLAY_ASSETS.avatarHalfbodyFemale
      : CLAY_ASSETS.avatarSamuel;

  const attributeOrder: AttributeKey[] = ['vitality', 'intellect', 'order', 'creation'];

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
          {/* 3D Clay Avatar + Edit Trigger */}
          <div className="relative inline-flex h-24 w-24 items-center justify-center rounded-full bg-surface-container border border-intelecto/40 p-1">
            <img
              src={avatarSrc}
              alt={profile.displayName}
              className="h-full w-full rounded-full object-cover"
            />
            <button
              type="button"
              onClick={() => navigate('/onboarding?mode=edit')}
              aria-label="Editar avatar"
              className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary text-on-primary flex items-center justify-center border-2 border-surface hover:bg-intelecto transition-colors duration-state-change"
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
            <div className="flex items-center gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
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

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
            <span className="font-body text-body-sm text-on-surface-variant">
              {t('profile.currentStreak')}{' '}
              <span className="font-label text-intelecto tabular-nums">
                {t('profile.daysCount', { count: profile.currentStreak })}
              </span>
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {t('profile.bestStreak')}{' '}
              <span className="font-label text-on-surface tabular-nums">
                {t('profile.daysCount', { count: profile.bestStreak })}
              </span>
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {t('profile.perfectDays')}{' '}
              <span className="font-label text-vitalidade tabular-nums">
                {profile.perfectDaysCount}
              </span>
            </span>
          </div>
        </section>

        {/* Coin Ledger Feed */}
        <section aria-labelledby="extrato-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="extrato-heading" className="font-headline text-headline-md text-on-surface">
              {t('profile.ledger')}
            </h2>
            <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-6 w-6 shrink-0" />
          </div>

          <div className="rounded-lg bg-surface-container border border-outline-variant divide-y divide-outline-variant">
            {ledger.length === 0 && (
              <div className="p-gutter-lg text-center">
                <span className="font-body text-body-sm text-on-surface-variant">
                  {t('profile.emptyLedger')}
                </span>
              </div>
            )}
            {ledger.slice(0, 12).map((entry) => {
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
                  className="p-gutter-lg flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-md text-on-surface truncate">
                      {entry.label}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {entry.timestampLabel}
                    </span>
                  </div>
                  {isShield ? (
                    <span className="inline-flex items-center gap-1 font-label text-label-lg text-ordem shrink-0">
                      -1
                      <img
                        src={CLAY_ASSETS.clayShield}
                        alt="Escudo"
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
            })}
          </div>
        </section>
      </main>
    </AppShell>
  );
};
