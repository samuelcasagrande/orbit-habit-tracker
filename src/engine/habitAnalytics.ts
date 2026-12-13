import {
  computeActiveStreaks,
  getLocalDateKey,
  parseLocalDateKey,
} from './gamificationEngine';
import { isHabitScheduledOnDate } from './scheduleEngine';
import type { Habit, HabitLogRecord, LedgerEntry } from '../types/orbit';

export type ProfilePeriodFilter = '7d' | '30d' | 'all';

/**
 * Matches a coin_ledger entry to a specific habit using Orbit's structured label conventions:
 * - Daily completion / undo: "<Title>"
 * - Epic step: "<Title> — <Step>"
 * - Epic bonus / hours: "<Title> (100%)" or "<Title> (+1h)"
 * - Rollover penalty: "Penalidade (fechamento de 12 dez) • <Title>"
 */
export function doesLedgerEntryMatchHabit(entry: LedgerEntry, habit: Habit): boolean {
  const title = habit.title.trim();
  if (!title) return false;
  const label = entry.label.trim();
  if (label === title) return true;
  if (label.startsWith(`${title} — `) || label.startsWith(`${title} (`)) return true;
  if (label.endsWith(`• ${title}`)) return true;
  return false;
}

function addDays(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return getLocalDateKey(d);
}

export function getHabitStartBoundary(
  habit: Habit,
  habitLogs: HabitLogRecord[],
  todayKey: string = getLocalDateKey()
): string {
  const candidates: string[] = [];
  if (habit.createdAt && /^\d{4}-\d{2}-\d{2}$/.test(habit.createdAt)) {
    candidates.push(habit.createdAt);
  }
  if (habit.schedule?.startDate && /^\d{4}-\d{2}-\d{2}$/.test(habit.schedule.startDate)) {
    candidates.push(habit.schedule.startDate);
  }
  for (const log of habitLogs) {
    if (log.habitId === habit.id && /^\d{4}-\d{2}-\d{2}$/.test(log.logDate)) {
      candidates.push(log.logDate);
    }
  }
  if (candidates.length === 0) return todayKey;
  candidates.sort();
  return candidates[0] <= todayKey ? candidates[0] : todayKey;
}

export interface HabitAnalyticsResult {
  currentStreak: number;
  bestStreak: number;
  completionRatePercent: number;
  completedDaysCount: number;
  scheduledDaysCount: number;
  totalCoinsEarned: number;
  startBoundaryKey: string;
  logsByDate: Map<string, HabitLogRecord>;
  recentLogs: HabitLogRecord[];
}

export function computeHabitAnalytics(
  habit: Habit,
  allLogs: HabitLogRecord[],
  ledger: LedgerEntry[],
  todayKey: string = getLocalDateKey()
): HabitAnalyticsResult {
  const habitLogs = allLogs.filter((l) => l.habitId === habit.id);
  const logsByDate = new Map<string, HabitLogRecord>();

  for (const log of habitLogs) {
    logsByDate.set(log.logDate, log);
  }

  // Merge live today state so toggles update the detail view immediately
  const existingToday = logsByDate.get(todayKey);
  if (habit.type === 'recurring') {
    if (habit.isCompletedToday || habit.currentValue > 0) {
      logsByDate.set(todayKey, {
        id: existingToday?.id ?? `live-${habit.id}-${todayKey}`,
        habitId: habit.id,
        logDate: todayKey,
        progressValue: habit.currentValue,
        isCompleted: habit.isCompletedToday,
        completedAt: habit.isCompletedToday ? existingToday?.completedAt ?? new Date().toISOString() : null,
      });
    } else if (existingToday) {
      logsByDate.set(todayKey, {
        ...existingToday,
        progressValue: 0,
        isCompleted: false,
        completedAt: null,
      });
    }
  }

  const startBoundaryKey = getHabitStartBoundary(habit, habitLogs, todayKey);

  let currentStreak = 0;
  let bestStreak = 0;
  let completedDaysCount = 0;
  let scheduledDaysCount = 0;
  let completionRatePercent = 0;

  if (habit.type === 'epic') {
    const steps = habit.steps ?? [];
    const done =
      habit.completionMode === 'hours'
        ? habit.currentValue
        : steps.filter((s) => s.isCompleted).length;
    const total =
      habit.completionMode === 'hours' ? habit.targetValue : steps.length || habit.targetValue;
    completionRatePercent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    completedDaysCount = Array.from(logsByDate.values()).filter((l) => l.isCompleted || l.progressValue > 0).length;
    scheduledDaysCount = total;

    const activeDates = Array.from(logsByDate.values())
      .filter((l) => l.isCompleted || l.progressValue > 0)
      .map((l) => l.logDate);
    const streaks = computeActiveStreaks(activeDates, todayKey);
    currentStreak = streaks.currentStreak;
    bestStreak = streaks.bestStreak;
  } else {
    // Walk scheduled occurrences from startBoundaryKey (clamped to max 365 days back) up to todayKey
    const minFloor = addDays(todayKey, -365);
    const walkStart = startBoundaryKey < minFloor ? minFloor : startBoundaryKey;

    const scheduledOccurrences: { dateKey: string; completed: boolean }[] = [];
    let cursor = walkStart;
    while (cursor <= todayKey) {
      const log = logsByDate.get(cursor);
      const isDone = Boolean(log?.isCompleted);
      const isScheduled = isHabitScheduledOnDate(habit, cursor);
      if (isScheduled || isDone) {
        scheduledOccurrences.push({ dateKey: cursor, completed: isDone });
      }
      cursor = addDays(cursor, 1);
    }

    completedDaysCount = scheduledOccurrences.filter((o) => o.completed).length;
    scheduledDaysCount = scheduledOccurrences.length;
    completionRatePercent =
      scheduledDaysCount > 0 ? Math.round((completedDaysCount / scheduledDaysCount) * 100) : 0;

    // Best streak across consecutive scheduled occurrences
    let run = 0;
    for (const occ of scheduledOccurrences) {
      if (occ.completed) {
        run += 1;
        if (run > bestStreak) bestStreak = run;
      } else {
        run = 0;
      }
    }

    // Current streak: start from the latest occurrence; if today is scheduled & not yet completed,
    // allow streak to continue from the previous scheduled occurrence so today in-progress isn't zeroed.
    if (scheduledOccurrences.length > 0) {
      let idx = scheduledOccurrences.length - 1;
      if (scheduledOccurrences[idx].dateKey === todayKey && !scheduledOccurrences[idx].completed) {
        idx -= 1;
      }
      while (idx >= 0 && scheduledOccurrences[idx].completed) {
        currentStreak += 1;
        idx -= 1;
      }
    }
    bestStreak = Math.max(bestStreak, currentStreak);
  }

  // Total coins earned from this habit
  const habitEarningEntries = ledger.filter(
    (entry) =>
      (entry.eventType === 'habit' ||
        entry.eventType === 'epic_step' ||
        entry.eventType === 'epic_bonus') &&
      doesLedgerEntryMatchHabit(entry, habit)
  );
  const ledgerNetEarned = Math.max(
    0,
    habitEarningEntries.reduce((sum, entry) => sum + entry.amount, 0)
  );

  let fallbackEarned = 0;
  if (habit.type === 'epic') {
    const stepsEarned = (habit.steps ?? [])
      .filter((s) => s.isCompleted)
      .reduce((sum, s) => sum + s.rewardCoins, 0);
    const hoursEarned =
      habit.completionMode === 'hours' ? Math.round(habit.currentValue * habit.rewardCoins) : 0;
    const bonusEarned = habit.completionBonusClaimed ? habit.completionBonusCoins ?? 0 : 0;
    fallbackEarned = stepsEarned + hoursEarned + bonusEarned;
  } else {
    fallbackEarned = completedDaysCount * habit.rewardCoins;
  }

  const totalCoinsEarned = habitEarningEntries.length > 0 ? Math.max(ledgerNetEarned, fallbackEarned) : fallbackEarned;

  const recentLogs = Array.from(logsByDate.values())
    .filter((l) => l.isCompleted || l.progressValue > 0)
    .sort((a, b) => b.logDate.localeCompare(a.logDate))
    .slice(0, 20);

  return {
    currentStreak,
    bestStreak,
    completionRatePercent,
    completedDaysCount,
    scheduledDaysCount,
    totalCoinsEarned,
    startBoundaryKey,
    logsByDate,
    recentLogs,
  };
}

export interface HeatmapDayCell {
  dateKey: string;
  level: 0 | 1 | 2 | 3;
  completed: number;
  scheduled: number;
}

export interface ProfileAnalyticsResult {
  cutoffDateKey: string | null;
  completionRatePercent: number;
  completedOccurrences: number;
  scheduledOccurrences: number;
  currentStreak: number;
  bestStreak: number;
  perfectDaysCount: number;
  periodNetCoins: number;
  periodEarnedCoins: number;
  heatmapDays: HeatmapDayCell[];
  filteredLedger: LedgerEntry[];
}

export function computeProfileAnalytics(params: {
  period: ProfilePeriodFilter;
  selectedHabit: Habit | null;
  habits: Habit[];
  habitLogs: HabitLogRecord[];
  ledger: LedgerEntry[];
  profileCurrentStreak: number;
  profileBestStreak: number;
  profilePerfectDays: number;
  todayKey?: string;
}): ProfileAnalyticsResult {
  const {
    period,
    selectedHabit,
    habits,
    habitLogs,
    ledger,
    profileCurrentStreak,
    profileBestStreak,
    profilePerfectDays,
    todayKey = getLocalDateKey(),
  } = params;

  const cutoffDateKey =
    period === '7d'
      ? addDays(todayKey, -6)
      : period === '30d'
        ? addDays(todayKey, -29)
        : null;

  // Build quick lookup: `${habitId}::${dateKey}` -> isCompleted
  const completedLookup = new Set<string>();
  for (const log of habitLogs) {
    if (log.isCompleted) {
      completedLookup.add(`${log.habitId}::${log.logDate}`);
    }
  }
  for (const h of habits) {
    if (h.type === 'recurring') {
      const key = `${h.id}::${todayKey}`;
      if (h.isCompletedToday) {
        completedLookup.add(key);
      } else {
        completedLookup.delete(key);
      }
    }
  }

  // Filter Coin Ledger by Period AND Habit
  const filteredLedger = ledger.filter((entry) => {
    const eff = entry.effectiveDate || todayKey;
    if (cutoffDateKey && eff < cutoffDateKey) return false;
    if (selectedHabit && !doesLedgerEntryMatchHabit(entry, selectedHabit)) return false;
    return true;
  });

  const periodNetCoins = filteredLedger.reduce((sum, e) => sum + e.amount, 0);
  const periodEarnedCoins = filteredLedger
    .filter((e) => e.amount > 0)
    .reduce((sum, e) => sum + e.amount, 0);

  const targetRecurringHabits = selectedHabit
    ? selectedHabit.type === 'recurring'
      ? [selectedHabit]
      : []
    : habits.filter((h) => h.type === 'recurring');

  const startBoundaryByHabit = new Map<string, string>();
  for (const h of targetRecurringHabits) {
    startBoundaryByHabit.set(h.id, getHabitStartBoundary(h, habitLogs, todayKey));
  }

  // Heatmap window: 7 cells (7d), 30 cells (30d), 60 cells (all / last 12 weeks)
  const heatmapLength = period === '7d' ? 7 : period === '30d' ? 30 : 60;
  const heatmapStartKey = addDays(todayKey, -(heatmapLength - 1));

  // Stats evaluation window
  let statsStartKey = cutoffDateKey;
  if (!statsStartKey) {
    const earliestDates: string[] = [];
    for (const boundary of startBoundaryByHabit.values()) {
      earliestDates.push(boundary);
    }
    for (const log of habitLogs) {
      if (!selectedHabit || log.habitId === selectedHabit.id) {
        earliestDates.push(log.logDate);
      }
    }
    earliestDates.sort();
    const oldest = earliestDates[0] ?? todayKey;
    const maxLookback = addDays(todayKey, -180);
    statsStartKey = oldest < maxLookback ? maxLookback : oldest;
  }

  const walkStartKey = statsStartKey < heatmapStartKey ? statsStartKey : heatmapStartKey;

  let completedOccurrences = 0;
  let scheduledOccurrences = 0;
  let perfectDaysInWindow = 0;
  const heatmapDays: HeatmapDayCell[] = [];

  let cursor = walkStartKey;
  while (cursor <= todayKey) {
    let dayCompleted = 0;
    let dayScheduled = 0;

    for (const h of targetRecurringHabits) {
      const hStart = startBoundaryByHabit.get(h.id) ?? todayKey;
      const done = completedLookup.has(`${h.id}::${cursor}`);
      const scheduled = cursor >= hStart && isHabitScheduledOnDate(h, cursor);
      if (scheduled || done) {
        dayScheduled += 1;
        if (done) dayCompleted += 1;
      }
    }

    if (cursor >= statsStartKey) {
      completedOccurrences += dayCompleted;
      scheduledOccurrences += dayScheduled;
      if (dayScheduled > 0 && dayCompleted >= dayScheduled) {
        perfectDaysInWindow += 1;
      }
    }

    if (cursor >= heatmapStartKey) {
      let level: 0 | 1 | 2 | 3 = 0;
      if (dayCompleted > 0) {
        if (dayScheduled > 0 && dayCompleted >= dayScheduled) level = 3;
        else if (dayScheduled > 0 && dayCompleted / dayScheduled >= 0.5) level = 2;
        else level = 1;
      }
      heatmapDays.push({
        dateKey: cursor,
        level,
        completed: dayCompleted,
        scheduled: dayScheduled,
      });
    }

    cursor = addDays(cursor, 1);
  }

  let completionRatePercent = 0;
  if (selectedHabit && selectedHabit.type === 'epic') {
    const epicAnalytics = computeHabitAnalytics(selectedHabit, habitLogs, ledger, todayKey);
    completionRatePercent = epicAnalytics.completionRatePercent;
    completedOccurrences = epicAnalytics.completedDaysCount;
    scheduledOccurrences = epicAnalytics.scheduledDaysCount;
  } else {
    completionRatePercent =
      scheduledOccurrences > 0 ? Math.round((completedOccurrences / scheduledOccurrences) * 100) : 0;
  }

  // Streaks & Perfect Days
  let currentStreak = profileCurrentStreak;
  let bestStreak = profileBestStreak;
  let perfectDaysCount = period === 'all' ? Math.max(profilePerfectDays, perfectDaysInWindow) : perfectDaysInWindow;

  if (selectedHabit) {
    const habitStats = computeHabitAnalytics(selectedHabit, habitLogs, ledger, todayKey);
    currentStreak = habitStats.currentStreak;
    bestStreak = habitStats.bestStreak;
    perfectDaysCount = perfectDaysInWindow;
  } else if (period !== 'all') {
    const windowActiveDates = heatmapDays
      .filter((d) => d.completed > 0)
      .map((d) => d.dateKey);
    const windowStreaks = computeActiveStreaks(windowActiveDates, todayKey);
    currentStreak = windowStreaks.currentStreak;
    bestStreak = windowStreaks.bestStreak;
  }

  return {
    cutoffDateKey,
    completionRatePercent,
    completedOccurrences,
    scheduledOccurrences,
    currentStreak,
    bestStreak,
    perfectDaysCount,
    periodNetCoins,
    periodEarnedCoins,
    heatmapDays,
    filteredLedger,
  };
}
