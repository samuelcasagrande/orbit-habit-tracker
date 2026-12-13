import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HabitIconBadge } from '../habits/HabitIconBadge';
import { CLAY_ASSETS } from '../../assets/clay';
import { useOrbit } from '../../context/OrbitContext';
import { computeHabitAnalytics } from '../../engine/habitAnalytics';
import { getLocalDateKey, parseLocalDateKey } from '../../engine/gamificationEngine';
import { getDaysInMonth, isHabitScheduledOnDate } from '../../engine/scheduleEngine';
import { ATTRIBUTE_STYLES } from '../../utils/gamification';
import type { Habit, Language } from '../../types/orbit';

interface HabitDetailModalProps {
  habit: Habit | null;
  onClose: () => void;
  onEdit: (habitId: string) => void;
}

type DayCellStatus = 'completed' | 'missed' | 'scheduled' | 'neutral';

function formatMonthTitle(year: number, month0: number, lang: Language): string {
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  const raw = new Date(year, month0, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatHistoryDate(dateKey: string, todayKey: string, lang: Language, todayLabel: string): string {
  const d = parseLocalDateKey(dateKey);
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  const shortDate = d
    .toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    .replace(/\./g, '');
  if (dateKey === todayKey) return `${todayLabel} • ${shortDate}`;
  const weekday = d
    .toLocaleDateString(locale, { weekday: 'short' })
    .replace(/\./g, '');
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${shortDate}`;
}

export const HabitDetailModal: React.FC<HabitDetailModalProps> = ({ habit, onClose, onEdit }) => {
  const { t } = useTranslation();
  const { profile, habitLogs, ledger, formatNumber } = useOrbit();

  const todayKey = getLocalDateKey();
  const todayDate = useMemo(() => parseLocalDateKey(todayKey), [todayKey]);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth0, setViewMonth0] = useState(todayDate.getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  useEffect(() => {
    if (habit) {
      const now = parseLocalDateKey(getLocalDateKey());
      setViewYear(now.getFullYear());
      setViewMonth0(now.getMonth());
      setSelectedDayKey(null);
    }
  }, [habit?.id]);

  useEffect(() => {
    if (!habit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [habit, onClose]);

  const analytics = useMemo(() => {
    if (!habit) return null;
    return computeHabitAnalytics(habit, habitLogs, ledger, todayKey);
  }, [habit, habitLogs, ledger, todayKey]);

  const calendarCells = useMemo(() => {
    if (!habit || !analytics) return [];
    const totalDays = getDaysInMonth(viewYear, viewMonth0);
    const firstWeekdaySun0 = new Date(viewYear, viewMonth0, 1).getDay(); // 0=Sun..6=Sat

    const cells: Array<{
      dateKey: string | null;
      dayNum: number | null;
      status: DayCellStatus;
      progressValue: number;
    }> = [];

    for (let pad = 0; pad < firstWeekdaySun0; pad += 1) {
      cells.push({ dateKey: null, dayNum: null, status: 'neutral', progressValue: 0 });
    }

    for (let d = 1; d <= totalDays; d += 1) {
      const dateKey = `${viewYear}-${String(viewMonth0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const log = analytics.logsByDate.get(dateKey);
      const isDone = Boolean(log?.isCompleted);
      const isScheduled =
        habit.type === 'recurring' ? isHabitScheduledOnDate(habit, dateKey) : false;

      let status: DayCellStatus = 'neutral';
      if (isDone) {
        status = 'completed';
      } else if (isScheduled) {
        if (dateKey < todayKey && dateKey >= analytics.startBoundaryKey) {
          status = 'missed';
        } else if (dateKey >= todayKey) {
          status = 'scheduled';
        }
      }

      cells.push({
        dateKey,
        dayNum: d,
        status,
        progressValue: log?.progressValue ?? 0,
      });
    }

    return cells;
  }, [habit, analytics, viewYear, viewMonth0, todayKey]);

  const selectedCellInfo = useMemo(() => {
    if (!selectedDayKey || !habit) return null;
    const cell = calendarCells.find((c) => c.dateKey === selectedDayKey);
    if (!cell || !cell.dateKey) return null;
    return cell;
  }, [selectedDayKey, calendarCells, habit]);

  const handlePrevMonth = () => {
    if (viewMonth0 === 0) {
      setViewYear((y) => y - 1);
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
    setSelectedDayKey(null);
  };

  const handleNextMonth = () => {
    if (viewMonth0 === 11) {
      setViewYear((y) => y + 1);
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
    setSelectedDayKey(null);
  };

  const getModeLabel = (h: Habit): string => {
    if (h.type === 'epic') {
      if (h.completionMode === 'hours') {
        return `${t('newHabit.accumulatedHours')} (${h.targetValue}h)`;
      }
      if (h.completionMode === 'modules') {
        return `${t('newHabit.byModules')} (${h.steps?.length ?? h.targetValue})`;
      }
      return `${t('newHabit.freeMilestones')} (${h.steps?.length ?? h.targetValue})`;
    }
    if (h.completionMode === 'counter') {
      return `${t('newHabit.counterMode')} • ${h.targetValue}${h.unit ? ` ${h.unit}` : ''}`;
    }
    if (h.completionMode === 'timer') {
      return `${t('newHabit.timerMode')} • ${h.targetValue} min`;
    }
    return t('newHabit.checkMode');
  };

  const weekdayLetters = [
    t('schedule.weekdayLetter.sun'),
    t('schedule.weekdayLetter.mon'),
    t('schedule.weekdayLetter.tue'),
    t('schedule.weekdayLetter.wed'),
    t('schedule.weekdayLetter.thu'),
    t('schedule.weekdayLetter.fri'),
    t('schedule.weekdayLetter.sat'),
  ];

  const lang = (profile.language as Language) || 'pt-BR';

  return (
    <AnimatePresence>
      {habit && analytics && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="habit-detail-title"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90vh] rounded-t-2xl sm:rounded-2xl bg-[#1E1F20] border border-outline-variant shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Mobile drag pill */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="h-1 w-10 rounded-full bg-outline" />
            </div>

            {/* Header */}
            <header className="px-5 pt-4 pb-4 border-b border-outline-variant flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3.5 min-w-0">
                <HabitIconBadge slug={habit.iconSlug} size={48} className="shrink-0" />
                <div className="flex flex-col gap-2 min-w-0">
                  <h2
                    id="habit-detail-title"
                    className="font-headline text-headline-md text-on-surface leading-snug break-words"
                  >
                    {habit.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm ${ATTRIBUTE_STYLES[habit.attribute].badgeBg} ${ATTRIBUTE_STYLES[habit.attribute].badgeText}`}
                    >
                      {t(`attributes.${habit.attribute}`)}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant">
                      {getModeLabel(habit)}
                    </span>
                  </div>

                  {/* Reward & Penalty Pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-moeda-container/50 border border-moeda/30 px-2.5 py-0.5 font-label text-label-sm text-moeda tabular-nums">
                      +{formatNumber(habit.rewardCoins)} {t('currency')}
                      <img src={CLAY_ASSETS.clayCoin} alt="" className="h-4 w-4 shrink-0" />
                    </span>
                    {habit.type === 'recurring' && habit.penaltyCoins > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-error-container/30 border border-error/35 px-2.5 py-0.5 font-label text-label-sm text-error tabular-nums">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          gpp_maybe
                        </span>
                        {t('habitDetail.penaltyIfMissed', { amount: formatNumber(habit.penaltyCoins) })}
                      </span>
                    )}
                    {habit.type === 'epic' && (habit.completionBonusCoins ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-criacao-container/50 border border-criacao/35 px-2.5 py-0.5 font-label text-label-sm text-criacao tabular-nums">
                        {t('home.finalBonus', {
                          amount: formatNumber(habit.completionBonusCoins ?? 0),
                        })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close')}
                className="h-9 w-9 shrink-0 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </header>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">
              {/* Per-Habit Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-lg bg-surface-container-high border border-outline-variant p-3 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] text-on-surface-variant">
                    {t('habitDetail.currentStreak')}
                  </span>
                  <span className="font-headline text-title-md text-intelecto tabular-nums">
                    {t('profile.daysCount', { count: analytics.currentStreak })}
                  </span>
                </div>

                <div className="rounded-lg bg-surface-container-high border border-outline-variant p-3 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] text-on-surface-variant">
                    {t('habitDetail.bestStreak')}
                  </span>
                  <span className="font-headline text-title-md text-on-surface tabular-nums">
                    {t('profile.daysCount', { count: analytics.bestStreak })}
                  </span>
                </div>

                <div className="rounded-lg bg-surface-container-high border border-outline-variant p-3 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] text-on-surface-variant">
                    {t('habitDetail.completionRate')}
                  </span>
                  <span className="font-headline text-title-md text-vitalidade tabular-nums">
                    {analytics.completionRatePercent}%
                  </span>
                </div>

                <div className="rounded-lg bg-surface-container-high border border-outline-variant p-3 flex flex-col gap-0.5">
                  <span className="font-label text-[11px] text-on-surface-variant">
                    {t('habitDetail.coinsEarned')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-headline text-title-md text-moeda tabular-nums">
                    +{formatNumber(analytics.totalCoinsEarned)}
                    <img src={CLAY_ASSETS.clayCoin} alt="" className="h-4 w-4 shrink-0" />
                  </span>
                </div>
              </div>

              {/* Interactive Monthly Calendar Heatmap */}
              <div className="rounded-xl bg-[#131314] border border-outline-variant p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-title-md text-on-surface">
                    {t('habitDetail.calendarTitle')}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      aria-label={t('schedule.prevMonth')}
                      className="h-7 w-7 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-md">chevron_left</span>
                    </button>
                    <span className="min-w-[126px] text-center font-label text-label-sm text-on-surface">
                      {formatMonthTitle(viewYear, viewMonth0, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      aria-label={t('schedule.nextMonth')}
                      className="h-7 w-7 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-md">chevron_right</span>
                    </button>
                  </div>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {weekdayLetters.map((letter, idx) => (
                    <span
                      key={idx}
                      className="font-label text-[11px] text-on-surface-variant py-0.5"
                    >
                      {letter}
                    </span>
                  ))}
                </div>

                {/* Calendar Days Grid */}
                <div className="grid grid-cols-7 gap-1.5">
                  {calendarCells.map((cell, idx) => {
                    if (!cell.dateKey || cell.dayNum === null) {
                      return <span key={`pad-${idx}`} className="h-9" />;
                    }
                    const isToday = cell.dateKey === todayKey;
                    const isSelected = cell.dateKey === selectedDayKey;
                    const statusClass =
                      cell.status === 'completed'
                        ? 'bg-vitalidade/25 border-vitalidade/60 text-vitalidade font-semibold'
                        : cell.status === 'missed'
                          ? 'bg-error-container/25 border-error/35 text-error/85'
                          : cell.status === 'scheduled'
                            ? 'bg-intelecto/15 border-intelecto/45 text-intelecto'
                            : 'bg-surface-container-high/35 border-transparent text-on-surface-variant/55';

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() =>
                          setSelectedDayKey((prev) => (prev === cell.dateKey ? null : cell.dateKey))
                        }
                        className={`h-9 rounded-md border text-label-sm font-label tabular-nums flex flex-col items-center justify-center transition-all ${statusClass} ${
                          isToday ? 'ring-1 ring-on-surface/70' : ''
                        } ${isSelected ? 'scale-105 ring-2 ring-intelecto' : 'hover:brightness-110'}`}
                      >
                        <span>{cell.dayNum}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Day Interactive Readout */}
                {selectedCellInfo && selectedCellInfo.dateKey && (
                  <div className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-2 flex items-center justify-between gap-2 text-body-sm">
                    <span className="font-label text-label-sm text-on-surface">
                      {formatHistoryDate(selectedCellInfo.dateKey, todayKey, lang, t('nav.today'))}
                    </span>
                    <span
                      className={`font-label text-label-sm ${
                        selectedCellInfo.status === 'completed'
                          ? 'text-vitalidade'
                          : selectedCellInfo.status === 'missed'
                            ? 'text-error'
                            : selectedCellInfo.status === 'scheduled'
                              ? 'text-intelecto'
                              : 'text-on-surface-variant'
                      }`}
                    >
                      {selectedCellInfo.status === 'completed'
                        ? t('habitDetail.statusCompleted')
                        : selectedCellInfo.status === 'missed'
                          ? t('habitDetail.statusMissed')
                          : selectedCellInfo.status === 'scheduled'
                            ? t('habitDetail.statusScheduled')
                            : t('habitDetail.statusUnscheduled')}
                      {selectedCellInfo.progressValue > 0 && habit.targetValue > 1
                        ? ` (${selectedCellInfo.progressValue}/${habit.targetValue}${habit.unit ? ` ${habit.unit}` : ''})`
                        : ''}
                    </span>
                  </div>
                )}

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 border-t border-outline-variant/60">
                  <span className="inline-flex items-center gap-1.5 font-body text-[11px] text-on-surface-variant">
                    <span className="h-2.5 w-2.5 rounded-sm bg-vitalidade/60 border border-vitalidade" />
                    {t('habitDetail.legendCompleted')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-body text-[11px] text-on-surface-variant">
                    <span className="h-2.5 w-2.5 rounded-sm bg-error-container/60 border border-error/60" />
                    {t('habitDetail.legendMissed')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-body text-[11px] text-on-surface-variant">
                    <span className="h-2.5 w-2.5 rounded-sm bg-intelecto/30 border border-intelecto/70" />
                    {t('habitDetail.legendScheduled')}
                  </span>
                </div>
              </div>

              {/* Recent Habit History */}
              <div className="flex flex-col gap-2.5">
                <h3 className="font-title text-title-md text-on-surface">
                  {t('habitDetail.recentHistory')}
                </h3>

                {analytics.recentLogs.length === 0 ? (
                  <div className="rounded-lg bg-surface-container-high/50 border border-outline-variant px-4 py-5 text-center">
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {t('habitDetail.emptyHistory')}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg bg-[#131314] border border-outline-variant divide-y divide-outline-variant/60 overflow-hidden">
                    {analytics.recentLogs.map((log) => (
                      <div
                        key={log.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`h-7 w-7 shrink-0 rounded-full flex items-center justify-center ${
                              log.isCompleted
                                ? 'bg-vitalidade-container text-vitalidade'
                                : 'bg-intelecto-container text-intelecto'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {log.isCompleted ? 'check' : 'timelapse'}
                            </span>
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="font-label text-label-sm text-on-surface truncate">
                              {formatHistoryDate(log.logDate, todayKey, lang, t('nav.today'))}
                            </span>
                            <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                              {log.isCompleted
                                ? t('habitDetail.statusCompleted')
                                : t('habitDetail.statusPartial')}
                              {habit.targetValue > 1
                                ? ` • ${log.progressValue}/${habit.targetValue}${habit.unit ? ` ${habit.unit}` : ''}`
                                : ''}
                            </span>
                          </div>
                        </div>

                        {log.isCompleted && (
                          <span className="inline-flex items-center gap-1 font-label text-label-sm text-vitalidade tabular-nums shrink-0">
                            +{formatNumber(habit.rewardCoins)}
                            <img src={CLAY_ASSETS.clayCoin} alt="" className="h-4 w-4 shrink-0" />
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Quick Edit CTA */}
            <footer className="px-5 py-3.5 border-t border-outline-variant bg-[#1E1F20] shrink-0">
              <button
                type="button"
                onClick={() => {
                  const id = habit.id;
                  onClose();
                  onEdit(id);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary py-3 font-label text-label-lg hover:bg-intelecto transition-colors active:scale-[0.99]"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  edit
                </span>
                <span>{t('habitDetail.editHabitCta')}</span>
              </button>
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
