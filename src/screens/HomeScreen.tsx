import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { AppShell } from '../components/layout/AppShell';
import { UserAvatar } from '../components/avatar/UserAvatar';
import { HabitIconBadge } from '../components/habits/HabitIconBadge';
import { CoinChip, ShieldChip } from '../components/ui/EconomyChips';
import { InstallPwaBanner } from '../components/pwa/PwaStatusWidgets';
import { CLAY_ASSETS } from '../assets/clay';
import { useOrbit } from '../context/OrbitContext';
import { getLocalDateKey } from '../engine/gamificationEngine';
import {
  formatTimeDisplay,
  isHabitScheduledOnDate,
  isOneTimeHabitRetired,
} from '../engine/scheduleEngine';
import { ATTRIBUTE_STYLES } from '../utils/gamification';
import type { Habit, Language } from '../types/orbit';

function formatLiveDateSubtitle(lang: string): string {
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  const raw = new Date().toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const cleaned = raw.replace(/\./g, '');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function getDailyGreetingIndex(total: number): number {
  if (total <= 1) return 0;
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return dayOfYear % total;
}

const TimerHabitCard: React.FC<{
  habit: Habit;
  onProgressTick: (id: string, elapsedSeconds: number) => void;
  onComplete: (id: string) => void;
  onEdit: (id: string) => void;
}> = ({ habit, onProgressTick, onComplete, onEdit }) => {
  const { t } = useTranslation();
  const totalSeconds = Math.max(60, habit.targetValue * 60);
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(habit.timerElapsedSeconds ?? 0);

  // Sync reset when rollover happens
  useEffect(() => {
    if (!habit.isCompletedToday && (habit.timerElapsedSeconds ?? 0) === 0 && !running) {
      setElapsedSeconds(0);
    }
  }, [habit.isCompletedToday, habit.timerElapsedSeconds, running]);

  useEffect(() => {
    if (!running || habit.isCompletedToday) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= totalSeconds) {
          setRunning(false);
          onComplete(habit.id);
          return totalSeconds;
        }
        if (next % 5 === 0) {
          onProgressTick(habit.id, next);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, habit.id, habit.isCompletedToday, totalSeconds, onProgressTick, onComplete]);

  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const pct = habit.isCompletedToday
    ? 100
    : Math.min(100, Math.round((elapsedSeconds / totalSeconds) * 100));
  const attrStyle = ATTRIBUTE_STYLES[habit.attribute];

  const handleTogglePlay = () => {
    if (running) {
      onProgressTick(habit.id, elapsedSeconds);
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    setElapsedSeconds(0);
    onProgressTick(habit.id, 0);
  };

  return (
    <article
      className={`rounded-lg border p-gutter-lg flex items-center justify-between gap-gutter-md transition-all duration-state-change ${
        habit.isCompletedToday
          ? 'bg-surface-container/45 border-outline-variant/45 opacity-55'
          : running
            ? 'bg-surface-container border-intelecto/50'
            : 'bg-surface-container border-outline-variant'
      }`}
    >
      <div className="flex items-center gap-gutter-md flex-1 min-w-0">
        {habit.iconSlug && habit.iconSlug !== 'orbit_default' && (
          <div className={habit.isCompletedToday ? 'grayscale opacity-60' : ''}>
            <HabitIconBadge slug={habit.iconSlug} size={38} />
          </div>
        )}
        <div className="flex flex-col gap-gutter-sm flex-1 min-w-0">
          <h3
            className={`font-title text-title-md ${
              habit.isCompletedToday
                ? 'text-on-surface-variant/80 line-through decoration-on-surface-variant/70'
                : 'text-on-surface'
            }`}
          >
            {habit.title} —{' '}
            <span className={`tabular-nums ${running && !habit.isCompletedToday ? 'text-intelecto' : 'text-on-surface-variant'}`}>
              {habit.isCompletedToday
                ? `${habit.targetValue} min`
                : running || elapsedSeconds > 0
                  ? `${formattedClock} ${running ? t('home.inProgress') : ''}`
                  : `${habit.targetValue} min`}
            </span>
          </h3>

          {(running || elapsedSeconds > 0 || habit.isCompletedToday) && (
            <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-state-change ${
                  habit.isCompletedToday ? 'bg-on-surface-variant/50' : 'bg-intelecto'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                habit.isCompletedToday
                  ? 'bg-surface-container-high text-on-surface-variant'
                  : `${attrStyle.badgeBg} ${attrStyle.badgeText}`
              }`}
            >
              {t(`attributes.${habit.attribute}`)}
            </span>
            <span
              className={`inline-flex items-center gap-1 font-label text-label-sm tabular-nums ${
                habit.isCompletedToday ? 'text-on-surface-variant' : 'text-moeda'
              }`}
            >
              +{habit.rewardCoins}
              <img
                src={CLAY_ASSETS.clayCoin}
                alt={t('currency')}
                className={`h-5 w-5 shrink-0 ${habit.isCompletedToday ? 'grayscale opacity-65' : ''}`}
              />
            </span>
            {habit.penaltyCoins > 0 && !habit.isCompletedToday && (
              <span className="font-label text-label-sm text-error tabular-nums">
                -{habit.penaltyCoins}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-gutter-xs shrink-0">
        <button
          type="button"
          onClick={() => onEdit(habit.id)}
          aria-label={`Editar ${habit.title}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-body-md">edit</span>
        </button>

        {!habit.isCompletedToday && elapsedSeconds > 0 && !running && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reiniciar cronômetro"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface active:scale-95 transition-transform"
          >
            <span className="material-symbols-outlined text-title-md">replay</span>
          </button>
        )}

        {!habit.isCompletedToday && (running || elapsedSeconds > 0) && (
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              onComplete(habit.id);
            }}
            aria-label="Concluir cronômetro"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-vitalidade-container border border-vitalidade/40 text-vitalidade transition-transform duration-state-change active:scale-95"
          >
            <span className="material-symbols-outlined text-title-md">check</span>
          </button>
        )}

        <button
          type="button"
          disabled={habit.isCompletedToday}
          onClick={handleTogglePlay}
          aria-label={running ? 'Pausar cronômetro' : `Iniciar cronômetro de ${habit.title}`}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-transform duration-state-change active:scale-95 ${
            habit.isCompletedToday
              ? 'bg-surface-container-high border-outline-variant text-on-surface-variant'
              : running
                ? 'bg-intelecto-container border-intelecto text-intelecto'
                : 'bg-surface-container-high border-outline-variant text-intelecto hover:bg-intelecto-container'
          }`}
        >
          <span className="material-symbols-outlined material-symbols-filled text-headline-md">
            {habit.isCompletedToday ? 'check_circle' : running ? 'pause' : 'play_arrow'}
          </span>
        </button>
      </div>
    </article>
  );
};

const EpicQuestCard: React.FC<{
  quest: Habit;
  onToggleStep: (habitId: string, stepId: string) => void;
  onLogHours: (habitId: string, hoursDelta: number) => void;
  onEdit: (id: string) => void;
  formatNumber: (n: number) => string;
}> = ({ quest, onToggleStep, onLogHours, onEdit, formatNumber }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const steps = quest.steps ?? [];
  const doneSteps =
    quest.completionMode === 'hours'
      ? quest.currentValue
      : steps.filter((s) => s.isCompleted).length;
  const totalSteps = quest.completionMode === 'hours' ? quest.targetValue : steps.length || quest.targetValue;
  const currentStep = steps.find((s) => !s.isCompleted) ?? steps[steps.length - 1];
  const pct = totalSteps > 0 ? Math.min(100, Math.round((doneSteps / totalSteps) * 100)) : 0;
  const isFinished = doneSteps >= totalSteps;

  const ratioText =
    quest.completionMode === 'hours'
      ? t('home.hoursRatio', { done: doneSteps, total: totalSteps })
      : quest.completionMode === 'milestones'
        ? t('home.stepRatio', { done: isFinished ? totalSteps : doneSteps + 1, total: totalSteps })
        : t('home.moduleRatio', { done: isFinished ? totalSteps : doneSteps + 1, total: totalSteps });

  return (
    <article
      className={`rounded-lg bg-surface-container border p-gutter-lg flex flex-col gap-gutter-md transition-colors ${
        isFinished ? 'border-vitalidade/45' : 'border-criacao/35'
      }`}
    >
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          {quest.iconSlug && quest.iconSlug !== 'orbit_default' && (
            <HabitIconBadge slug={quest.iconSlug} size={34} />
          )}
          <h3 className="font-title text-title-md text-on-surface truncate">{quest.title}</h3>
          {isFinished && (
            <span className="rounded-full bg-vitalidade-container px-2 py-0.5 font-label text-label-sm text-on-vitalidade-container">
              100%
            </span>
          )}
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          <span className="font-label text-label-sm text-criacao tabular-nums">
            {ratioText}
          </span>
          <button
            type="button"
            onClick={() => onEdit(quest.id)}
            aria-label={`Editar ${quest.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-body-md">edit</span>
          </button>
        </div>
      </header>

      {/* Purple Progress Bar */}
      <div
        className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden"
        role="progressbar"
        aria-valuenow={doneSteps}
        aria-valuemin={0}
        aria-valuemax={totalSteps}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-surface-enter ${
            isFinished ? 'bg-vitalidade' : 'bg-criacao'
          }`}
          style={{ width: `${Math.max(pct, doneSteps > 0 ? 6 : 0)}%` }}
        />
      </div>

      {/* Mode 1: Accumulated Hours Session Logger */}
      {quest.completionMode === 'hours' ? (
        <div className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-high border border-outline-variant p-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-on-surface-variant">
              {t('home.logSession', { coins: quest.rewardCoins, currency: t('currency') })}
            </span>
            <span className="font-label text-label-sm text-criacao tabular-nums">{pct}%</span>
          </div>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {[0.5, 1, 2].map((hrs) => (
              <button
                key={hrs}
                type="button"
                disabled={isFinished}
                onClick={() => onLogHours(quest.id, hrs)}
                className="rounded-full bg-criacao-container/70 border border-criacao/40 py-2 font-label text-label-sm text-on-criacao-container hover:bg-criacao hover:text-on-criacao disabled:opacity-40 transition-colors tabular-nums active:scale-95"
              >
                +{hrs}h
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Mode 2 & 3: Modules / Custom Milestones Checklist */
        currentStep && (
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-md rounded-md bg-surface-container-high border border-outline-variant p-gutter-md">
              <div className="flex items-center gap-gutter-md min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleStep(quest.id, currentStep.id)}
                  aria-label={`Concluir ${currentStep.title}`}
                  className={`h-8 w-8 shrink-0 rounded-full border-2 border-criacao flex items-center justify-center text-criacao transition-colors duration-state-change hover:bg-criacao-container active:scale-95 ${
                    currentStep.isCompleted ? 'bg-criacao-container' : ''
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-md transition-opacity ${
                      currentStep.isCompleted ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    check
                  </span>
                </button>
                <div className="flex flex-col min-w-0">
                  <span
                    className={`font-body text-body-md truncate ${
                      currentStep.isCompleted
                        ? 'text-on-surface-variant line-through'
                        : 'text-on-surface'
                    }`}
                  >
                    {currentStep.title}
                  </span>
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-moeda tabular-nums">
                    +{currentStep.rewardCoins}
                    <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-5 w-5 shrink-0" />
                  </span>
                </div>
              </div>

              {steps.length > 1 && (
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  aria-expanded={expanded}
                  aria-label="Ver todas as etapas"
                  className="h-8 w-8 shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md">
                    {expanded ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
              )}
            </div>

            {/* Expandable Full Checklist */}
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-col gap-1.5 pt-1 max-h-56 overflow-y-auto pr-1">
                    {steps.map((step) => (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onToggleStep(quest.id, step.id)}
                        className="w-full flex items-center justify-between gap-gutter-sm rounded-md bg-surface-container-high/70 border border-outline-variant/80 px-gutter-md py-2 text-left hover:border-criacao/40 transition-colors"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <span
                            className={`material-symbols-outlined text-title-md ${
                              step.isCompleted
                                ? 'material-symbols-filled text-criacao'
                                : 'text-on-surface-variant'
                            }`}
                          >
                            {step.isCompleted ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                          <span
                            className={`font-body text-body-sm truncate ${
                              step.isCompleted
                                ? 'text-on-surface-variant line-through'
                                : 'text-on-surface'
                            }`}
                          >
                            {step.title}
                          </span>
                        </div>
                        <span className="font-label text-label-sm text-moeda tabular-nums shrink-0">
                          +{step.rewardCoins}
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      )}

      {/* Final Bonus Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
        <span className="inline-flex items-center gap-gutter-xs text-lendario">
          <span
            className="material-symbols-outlined material-symbols-filled text-title-md"
            aria-hidden="true"
          >
            emoji_events
          </span>
          <span className="font-label text-label-sm text-lendario">
            {t('home.missionReward')}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 font-label text-label-sm text-moeda tabular-nums">
          {t('home.finalBonus', { amount: formatNumber(quest.completionBonusCoins ?? 500) })}
          <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-5 w-5 shrink-0" />
        </span>
      </footer>
    </article>
  );
};

export const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    profile,
    habits,
    rewards,
    toggleHabitCheck,
    incrementCounterHabit,
    decrementCounterHabit,
    updateTimerProgress,
    completeTimerHabit,
    toggleEpicStep,
    logEpicHours,
    formatNumber,
  } = useOrbit();

  const [showOtherDays, setShowOtherDays] = useState(false);

  const todayKey = getLocalDateKey();
  const activeRecurringOrOneTime = habits.filter(
    (h) => h.type === 'recurring' && !isOneTimeHabitRetired(h, todayKey)
  );
  const allRecurringHabits = activeRecurringOrOneTime;
  const recurringHabits = activeRecurringOrOneTime.filter((h) =>
    isHabitScheduledOnDate(h, todayKey)
  );
  const otherDaysHabits = activeRecurringOrOneTime.filter(
    (h) => !isHabitScheduledOnDate(h, todayKey)
  );
  const epicQuests = habits.filter((h) => h.type === 'epic');
  const displayLang = (profile.language as Language) || 'pt-BR';

  const completedCount = recurringHabits.filter((h) => h.isCompletedToday).length;
  const totalCount = recurringHabits.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const pinnedGoal = rewards.find((r) => r.isPinned) ?? rewards[0];
  const coinsRemainingForGoal = pinnedGoal ? Math.max(0, pinnedGoal.costCoins - profile.coins) : 0;

  const firstName = profile.displayName.trim().split(/\s+/)[0] || profile.displayName;
  const dateSubtitle = formatLiveDateSubtitle(profile.language);

  const greetingTemplates = t('home.greetings', { returnObjects: true });
  const greetingText =
    Array.isArray(greetingTemplates) && greetingTemplates.length > 0
      ? String(greetingTemplates[getDailyGreetingIndex(greetingTemplates.length)]).replace(
          '{{name}}',
          firstName
        )
      : t('home.greeting', { name: firstName });

  return (
    <AppShell showBottomNav showFab>
      {/* Top Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          {/* Profile Avatar + First Name + Live Date */}
          <button
            type="button"
            onClick={() => navigate('/perfil')}
            aria-label={`Avatar de ${firstName}, Nível ${profile.level}`}
            className="flex items-center gap-gutter-md text-left group"
          >
            <div className="relative h-12 w-12 shrink-0 rounded-full bg-surface-container-high border border-intelecto/40 p-0.5 group-hover:border-intelecto transition-colors">
              <UserAvatar config={profile.avatar} size="full" alt={firstName} />
              <span className="absolute -bottom-1 -right-1.5 z-50 rounded-full bg-primary px-1.5 py-0.5 font-label text-label-sm text-on-primary tabular-nums border border-surface">
                {t('home.levelShort', { level: profile.level })}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-on-surface">{firstName}</span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {dateSubtitle}
              </span>
            </div>
          </button>

          {/* Chips: Streak Shield & Coin Balance */}
          <div className="flex items-center gap-gutter-sm">
            <ShieldChip onClick={() => navigate('/perfil')} />
            <CoinChip onClick={() => navigate('/loja')} />
          </div>
        </div>

        {/* Daily Rotating Friendly Greeting */}
        <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
          {greetingText}
        </h1>
      </header>

      {/* Optional Dismissible Android/iOS PWA Install Banner */}
      <InstallPwaBanner />

      {/* Main Content */}
      <main className="flex-1 px-page-margin pb-32 lg:pb-12 flex flex-col gap-section pt-gutter-sm">
        {/* Daily Progress Card */}
        <section aria-label={t('home.dailyProgress')}>
          <article className="rounded-lg bg-surface-container border border-intelecto/30 progress-card-glow p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined material-symbols-filled text-intelecto text-headline-md"
                  aria-hidden="true"
                >
                  bolt
                </span>
                <h2 className="font-title text-title-md text-on-surface">
                  {t('home.dailyProgress')}
                </h2>
              </div>
              <span className="font-label text-label-lg text-intelecto tabular-nums">
                {t('home.completedRatio', { done: completedCount, total: totalCount })}
              </span>
            </header>

            {/* Progress Bar */}
            <div
              className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden"
              role="progressbar"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={totalCount}
            >
              <div
                className={`h-full rounded-full transition-[width] duration-surface-enter ease-surface-enter ${
                  completedCount === totalCount && totalCount > 0 ? 'bg-vitalidade' : 'bg-intelecto'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Perfect Day Bonus + Pinned Goal Teaser */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <span className="inline-flex items-center gap-gutter-xs text-moeda">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-title-md"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  <span className="font-label text-label-sm text-moeda">
                    {t('home.perfectDayBonus')}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-moeda-container bg-moeda-container px-2.5 py-0.5 rounded-full tabular-nums">
                  {t('home.perfectDayBadge', { percent: profile.perfectDayBonusPercent })}
                  <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-5 w-5 shrink-0" />
                  {t('home.perfectDaySuffix')}
                </span>
              </div>

              {pinnedGoal && (
                <button
                  type="button"
                  onClick={() => navigate('/loja')}
                  className="text-left font-body text-body-sm text-on-surface-variant text-pretty hover:text-on-surface transition-colors"
                >
                  {coinsRemainingForGoal > 0 ? (
                    <>
                      {t('home.goalTeaserPrefix')}{' '}
                      <span className="inline-flex items-center gap-1 font-label text-lendario tabular-nums align-middle">
                        {formatNumber(coinsRemainingForGoal)}{' '}
                        <img
                          src={CLAY_ASSETS.clayCoin}
                          alt={t('currency')}
                          className="h-5 w-5 shrink-0"
                        />
                      </span>{' '}
                      {t('home.goalTeaserSuffix')}{' '}
                      <span className="font-label text-on-surface">{pinnedGoal.title}!</span>
                    </>
                  ) : (
                    <>
                      {t('home.goalReady')}{' '}
                      <span className="font-label text-lendario">{pinnedGoal.title}!</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </article>
        </section>

        {/* Desktop 2-column / Mobile stacked layout for Habits & Epic Quests */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-section items-start">
        {/* Unified List: Today's Habits */}
        <section aria-labelledby="habitos-heading" className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="habitos-heading" className="font-headline text-headline-md text-on-surface">
              {t('home.todayHabits')}
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              {t('home.dailyList')}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {recurringHabits.length === 0 && (
              <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-xl text-center">
                <p className="font-body text-body-md text-on-surface-variant">
                  {allRecurringHabits.length > 0 ? t('home.restDayHabits') : t('home.emptyHabits')}
                </p>
              </div>
            )}
            {recurringHabits.map((habit) => {
              const attrStyle = ATTRIBUTE_STYLES[habit.attribute];

              if (habit.completionMode === 'counter') {
                const ratioPct = Math.min(100, Math.round((habit.currentValue / habit.targetValue) * 100));
                return (
                  <article
                    key={habit.id}
                    className={`rounded-lg border p-gutter-lg flex items-center justify-between gap-gutter-md transition-all duration-state-change ${
                      habit.isCompletedToday
                        ? 'bg-surface-container/45 border-outline-variant/45 opacity-55'
                        : 'bg-surface-container border-outline-variant'
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md flex-1 min-w-0">
                      {habit.iconSlug && habit.iconSlug !== 'orbit_default' && (
                        <div className={habit.isCompletedToday ? 'grayscale opacity-60' : ''}>
                          <HabitIconBadge slug={habit.iconSlug} size={38} />
                        </div>
                      )}
                      <div className="flex flex-col gap-gutter-sm flex-1 min-w-0">
                        <h3
                          className={`font-title text-title-md ${
                            habit.isCompletedToday
                              ? 'text-on-surface-variant/80 line-through decoration-on-surface-variant/70'
                              : 'text-on-surface'
                          }`}
                        >
                          {habit.title} —{' '}
                          <span
                            className={`tabular-nums ${
                              habit.isCompletedToday ? 'text-on-surface-variant' : 'text-intelecto'
                            }`}
                          >
                            {habit.currentValue}/{habit.targetValue}
                          </span>{' '}
                          {habit.unit ?? ''}
                        </h3>

                        <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-state-change ${
                              habit.isCompletedToday ? 'bg-on-surface-variant/50' : 'bg-intelecto'
                            }`}
                            style={{ width: `${ratioPct}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                              habit.isCompletedToday
                                ? 'bg-surface-container-high text-on-surface-variant'
                                : `${attrStyle.badgeBg} ${attrStyle.badgeText}`
                            }`}
                          >
                            {t(`attributes.${habit.attribute}`)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-label text-label-sm tabular-nums ${
                              habit.isCompletedToday ? 'text-on-surface-variant' : 'text-moeda'
                            }`}
                          >
                            +{habit.rewardCoins}
                            <img
                              src={CLAY_ASSETS.clayCoin}
                              alt={t('currency')}
                              className={`h-5 w-5 shrink-0 ${habit.isCompletedToday ? 'grayscale opacity-65' : ''}`}
                            />
                          </span>
                          {habit.penaltyCoins > 0 && !habit.isCompletedToday && (
                            <span className="font-label text-label-sm text-error tabular-nums">
                              -{habit.penaltyCoins}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/editar-habito/${habit.id}`)}
                        aria-label={`Editar ${habit.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                      >
                        <span className="material-symbols-outlined text-body-md">edit</span>
                      </button>
                      {habit.currentValue > 0 && (
                        <button
                          type="button"
                          onClick={() => decrementCounterHabit(habit.id)}
                          aria-label={`Diminuir 1 em ${habit.title}`}
                          className="h-9 w-9 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center active:scale-95 transition-transform"
                        >
                          <span className="material-symbols-outlined text-body-md">remove</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={habit.isCompletedToday}
                        onClick={() => incrementCounterHabit(habit.id)}
                        aria-label={`Registrar +1 em ${habit.title}`}
                        className={`inline-flex h-10 items-center justify-center rounded-full border px-4 font-label text-label-lg tabular-nums transition-colors duration-state-change active:scale-95 ${
                          habit.isCompletedToday
                            ? 'bg-surface-container-high border-outline-variant text-on-surface-variant'
                            : 'bg-intelecto-container border-intelecto/30 text-on-intelecto-container hover:bg-primary hover:text-on-primary'
                        }`}
                      >
                        {habit.isCompletedToday ? (
                          <span className="material-symbols-outlined text-title-md">check</span>
                        ) : (
                          '+1'
                        )}
                      </button>
                    </div>
                  </article>
                );
              }

              if (habit.completionMode === 'timer') {
                return (
                  <TimerHabitCard
                    key={habit.id}
                    habit={habit}
                    onProgressTick={updateTimerProgress}
                    onComplete={completeTimerHabit}
                    onEdit={(id) => navigate(`/editar-habito/${id}`)}
                  />
                );
              }

              // Default: simple check habit
              return (
                <article
                  key={habit.id}
                  className={`rounded-lg border p-gutter-lg flex items-center justify-between gap-gutter-md transition-all duration-state-change ${
                    habit.isCompletedToday
                      ? 'bg-surface-container/45 border-outline-variant/45 opacity-55'
                      : 'bg-surface-container border-outline-variant'
                  }`}
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => toggleHabitCheck(habit.id)}
                      aria-label={`${habit.title} ${habit.isCompletedToday ? 'concluído' : 'pendente'}`}
                      aria-pressed={habit.isCompletedToday}
                      className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center transition-colors duration-state-change ${
                        habit.isCompletedToday
                          ? 'bg-surface-container-high border border-outline-variant text-on-surface-variant'
                          : 'bg-surface-container-high border border-outline text-on-surface-variant hover:border-intelecto'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-headline-md ${
                          habit.isCompletedToday ? 'material-symbols-filled' : ''
                        }`}
                      >
                        {habit.isCompletedToday ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </motion.button>
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <h3
                        className={`font-title text-title-md ${
                          habit.isCompletedToday
                            ? 'text-on-surface-variant/80 line-through decoration-on-surface-variant/70'
                            : 'text-on-surface'
                        }`}
                      >
                        {habit.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                            habit.isCompletedToday
                              ? 'bg-surface-container-high text-on-surface-variant'
                              : `${attrStyle.badgeBg} ${attrStyle.badgeText}`
                          }`}
                        >
                          {t(`attributes.${habit.attribute}`)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-label text-label-sm tabular-nums ${
                            habit.isCompletedToday ? 'text-on-surface-variant' : 'text-moeda'
                          }`}
                        >
                          +{habit.rewardCoins}
                          <img
                            src={CLAY_ASSETS.clayCoin}
                            alt={t('currency')}
                            className={`h-5 w-5 shrink-0 ${habit.isCompletedToday ? 'grayscale opacity-65' : ''}`}
                          />
                        </span>
                        {habit.penaltyCoins > 0 && !habit.isCompletedToday && (
                          <span className="font-label text-label-sm text-error tabular-nums">
                            -{habit.penaltyCoins}
                          </span>
                        )}
                        {(habit.schedule?.dueTime ?? habit.reminderTime) && (
                          <span className="inline-flex items-center gap-0.5 font-label text-label-sm text-on-surface-variant tabular-nums">
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              schedule
                            </span>
                            {formatTimeDisplay(
                              habit.schedule?.dueTime ?? habit.reminderTime ?? null,
                              displayLang
                            )}
                          </span>
                        )}
                        {habit.schedule?.frequency === 'none' && (
                          <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label text-[11px] text-on-surface-variant">
                            {t('schedule.oneTimeBadge')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    {habit.iconSlug && habit.iconSlug !== 'orbit_default' && (
                      <div className={habit.isCompletedToday ? 'grayscale opacity-60' : ''}>
                        <HabitIconBadge slug={habit.iconSlug} size={36} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/editar-habito/${habit.id}`)}
                      aria-label={`Editar ${habit.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-md">edit</span>
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Collapsed drawer for habits scheduled on other days (so users can still edit them anytime) */}
            {otherDaysHabits.length > 0 && (
              <div className="pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setShowOtherDays((v) => !v)}
                  aria-expanded={showOtherDays}
                  className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md">
                    {showOtherDays ? 'expand_less' : 'expand_more'}
                  </span>
                  <span>{t('home.otherDaysToggle', { count: otherDaysHabits.length })}</span>
                </button>

                {showOtherDays && (
                  <div className="mt-gutter-sm flex flex-col gap-gutter-sm">
                    {otherDaysHabits.map((habit) => (
                      <div
                        key={habit.id}
                        className="rounded-lg bg-surface-container/40 border border-outline-variant/50 px-gutter-lg py-3 flex items-center justify-between gap-gutter-md opacity-70"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          {habit.iconSlug && habit.iconSlug !== 'orbit_default' && (
                            <HabitIconBadge slug={habit.iconSlug} size={28} />
                          )}
                          <span className="font-body text-body-md text-on-surface-variant truncate">
                            {habit.title}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/editar-habito/${habit.id}`)}
                          aria-label={`Editar ${habit.title}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                        >
                          <span className="material-symbols-outlined text-body-md">edit</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Section: Epic Quests */}
        <section aria-labelledby="missoes-heading" className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined material-symbols-filled text-criacao text-headline-md"
                aria-hidden="true"
              >
                auto_fix_high
              </span>
              <h2 id="missoes-heading" className="font-headline text-headline-md text-on-surface">
                {t('home.epicQuests')}
              </h2>
            </div>
            <span className="font-label text-label-sm text-criacao">{t('home.longTerm')}</span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {epicQuests.length === 0 && (
              <div className="rounded-lg bg-surface-container border border-criacao/25 p-gutter-lg text-center">
                <p className="font-body text-body-sm text-on-surface-variant">
                  {t('home.emptyEpics')}
                </p>
              </div>
            )}
            {epicQuests.map((quest) => (
              <EpicQuestCard
                key={quest.id}
                quest={quest}
                onToggleStep={toggleEpicStep}
                onLogHours={logEpicHours}
                onEdit={(id) => navigate(`/editar-habito/${id}`)}
                formatNumber={formatNumber}
              />
            ))}
          </div>
        </section>
        </div>
      </main>
    </AppShell>
  );
};
