import {
  getLocalDateKey,
  getOrbitWeekdayIndex,
  parseLocalDateKey,
} from './gamificationEngine';
import type {
  Habit,
  HabitSchedule,
  Language,
  WeekdayOrdinal,
} from '../types/orbit';

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

/**
 * Returns the 1-based ordinal (1, 2, 3, 4, or -1 if it's the last occurrence in its month)
 * for a given date's weekday.
 */
export function getWeekdayOrdinalInMonth(date: Date): WeekdayOrdinal {
  const day = date.getDate();
  const daysInMonth = getDaysInMonth(date.getFullYear(), date.getMonth());
  if (day + 7 > daysInMonth) {
    // Prefer 4th if it's the 4th occurrence, otherwise -1 (last) if 5th
    const nth = Math.ceil(day / 7);
    return nth <= 4 ? (nth as WeekdayOrdinal) : -1;
  }
  return Math.min(4, Math.ceil(day / 7)) as WeekdayOrdinal;
}

/**
 * Computes the calendar day (1..31) matching a monthly ordinal rule:
 * - weekday: 0..6 (Mon..Sun) or 'workday' (Mon..Fri)
 * - ordinal: 1, 2, 3, 4, or -1 (last)
 */
export function resolveMonthlyOrdinalDay(
  year: number,
  monthIndex0: number,
  ordinal: WeekdayOrdinal,
  weekdayOrWorkday: number | 'workday'
): number | null {
  const totalDays = getDaysInMonth(year, monthIndex0);
  const matchingDays: number[] = [];

  for (let d = 1; d <= totalDays; d += 1) {
    const candidate = new Date(year, monthIndex0, d);
    const orbitWeekday = getOrbitWeekdayIndex(candidate);
    if (weekdayOrWorkday === 'workday') {
      if (orbitWeekday >= 0 && orbitWeekday <= 4) {
        matchingDays.push(d);
      }
    } else if (orbitWeekday === weekdayOrWorkday) {
      matchingDays.push(d);
    }
  }

  if (matchingDays.length === 0) return null;
  if (ordinal === -1) return matchingDays[matchingDays.length - 1];
  return matchingDays[ordinal - 1] ?? null;
}

function diffDaysLocal(fromKey: string, toKey: string): number {
  const a = parseLocalDateKey(fromKey);
  const b = parseLocalDateKey(toKey);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / (1000 * 60 * 60 * 24));
}

function startOfOrbitWeekUtcMs(dateKey: string): number {
  const d = parseLocalDateKey(dateKey);
  const offset = getOrbitWeekdayIndex(d); // 0=Mon..6=Sun
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - offset);
}

/**
 * Creates a clean default schedule anchored on today (or from a legacy habit's recurrenceDays).
 */
export function createDefaultSchedule(
  fromHabit?: Pick<Habit, 'recurrenceDays' | 'reminderTime' | 'schedule'> | null,
  todayKey: string = getLocalDateKey()
): HabitSchedule {
  if (fromHabit?.schedule) {
    return {
      ...fromHabit.schedule,
      weekdays: [...(fromHabit.schedule.weekdays ?? [])],
    };
  }

  const today = parseLocalDateKey(todayKey);
  const todayWeekday = getOrbitWeekdayIndex(today);

  if (fromHabit) {
    const legacyDays = fromHabit.recurrenceDays ?? [];
    const isAllDays = legacyDays.length === 0 || legacyDays.length === 7;
    return {
      frequency: isAllDays ? 'daily' : 'weekly',
      dueDate: todayKey,
      startDate: null,
      endDate: null,
      dueTime: fromHabit.reminderTime ?? null,
      weekdays: isAllDays ? [0, 1, 2, 3, 4, 5, 6] : [...legacyDays],
      monthlyMode: 'weekday_ordinal',
      monthlyOrdinal: getWeekdayOrdinalInMonth(today),
      monthlyWeekday: todayWeekday,
      monthlyDay: Math.min(28, today.getDate()),
      yearlyMonth: today.getMonth() + 1,
      yearlyDay: today.getDate(),
      customInterval: 1,
      customUnit: 'week',
    };
  }

  return {
    frequency: 'weekly',
    dueDate: todayKey,
    startDate: null,
    endDate: null,
    dueTime: '09:00',
    weekdays: [0, 1, 2, 3, 4],
    monthlyMode: 'weekday_ordinal',
    monthlyOrdinal: getWeekdayOrdinalInMonth(today),
    monthlyWeekday: todayWeekday,
    monthlyDay: Math.min(28, today.getDate()),
    yearlyMonth: today.getMonth() + 1,
    yearlyDay: today.getDate(),
    customInterval: 1,
    customUnit: 'week',
  };
}

/**
 * Pure predicate: does `schedule` occur on calendar date `dateKey` (YYYY-MM-DD)?
 */
export function isScheduleActiveOnDate(schedule: HabitSchedule, dateKey: string): boolean {
  if (schedule.startDate && dateKey < schedule.startDate) return false;
  if (schedule.endDate && dateKey > schedule.endDate) return false;

  const date = parseLocalDateKey(dateKey);

  switch (schedule.frequency) {
    case 'none': {
      const target = schedule.dueDate ?? schedule.startDate;
      if (!target) return false;
      return dateKey === target;
    }

    case 'daily':
      return true;

    case 'weekly': {
      const days = schedule.weekdays ?? [];
      if (days.length === 0) return false;
      return days.includes(getOrbitWeekdayIndex(date));
    }

    case 'monthly': {
      const mode = schedule.monthlyMode ?? 'day_of_month';
      const year = date.getFullYear();
      const month0 = date.getMonth();
      if (mode === 'day_of_month') {
        const target = schedule.monthlyDay ?? 1;
        if (target === 'last') {
          return date.getDate() === getDaysInMonth(year, month0);
        }
        return date.getDate() === target;
      }
      const ordinal = schedule.monthlyOrdinal ?? 1;
      const weekday = schedule.monthlyWeekday ?? 0;
      const resolvedDay = resolveMonthlyOrdinalDay(year, month0, ordinal, weekday);
      return resolvedDay !== null && date.getDate() === resolvedDay;
    }

    case 'yearly': {
      const month = schedule.yearlyMonth;
      const day = schedule.yearlyDay;
      if (!month || !day) return false;
      const year = date.getFullYear();
      const clampedDay = Math.min(day, getDaysInMonth(year, month - 1));
      return date.getMonth() + 1 === month && date.getDate() === clampedDay;
    }

    case 'custom': {
      const interval = Math.max(1, Math.floor(schedule.customInterval ?? 1));
      const unit = schedule.customUnit ?? 'day';
      const anchorKey = schedule.startDate ?? schedule.dueDate ?? getLocalDateKey();
      if (dateKey < anchorKey) return false;

      if (unit === 'day') {
        const diff = diffDaysLocal(anchorKey, dateKey);
        return diff >= 0 && diff % interval === 0;
      }

      if (unit === 'week') {
        const days = schedule.weekdays ?? [];
        if (days.length === 0) return false;
        if (!days.includes(getOrbitWeekdayIndex(date))) return false;
        const weeksDiff = Math.round(
          (startOfOrbitWeekUtcMs(dateKey) - startOfOrbitWeekUtcMs(anchorKey)) /
            (7 * 24 * 60 * 60 * 1000)
        );
        return weeksDiff >= 0 && weeksDiff % interval === 0;
      }

      // unit === 'month'
      const anchor = parseLocalDateKey(anchorKey);
      const monthsDiff =
        (date.getFullYear() - anchor.getFullYear()) * 12 + (date.getMonth() - anchor.getMonth());
      if (monthsDiff < 0 || monthsDiff % interval !== 0) return false;
      const clampedAnchorDay = Math.min(
        anchor.getDate(),
        getDaysInMonth(date.getFullYear(), date.getMonth())
      );
      return date.getDate() === clampedAnchorDay;
    }
  }
}

/**
 * Determines whether a habit is permanently finished (one-time task completed on an earlier day).
 */
export function isOneTimeHabitRetired(habit: Habit, todayKey: string = getLocalDateKey()): boolean {
  if (habit.type !== 'recurring') return false;
  if (habit.schedule?.frequency !== 'none') return false;
  return Boolean(habit.completedOnceAt && habit.completedOnceAt < todayKey);
}

/**
 * Evaluates whether a recurring/one-time habit is scheduled on `dateKey`.
 * Falls back seamlessly to legacy `recurrenceDays` for habits created before `schedule`.
 */
export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (habit.type !== 'recurring') return false;

  if (habit.schedule) {
    if (habit.schedule.frequency === 'none' && habit.completedOnceAt && habit.completedOnceAt < dateKey) {
      return false;
    }
    return isScheduleActiveOnDate(habit.schedule, dateKey);
  }

  // Legacy fallback
  if (!habit.recurrenceDays || habit.recurrenceDays.length === 0) return true;
  const weekday = getOrbitWeekdayIndex(parseLocalDateKey(dateKey));
  return habit.recurrenceDays.includes(weekday);
}

export type ScheduleValidationErrorKey =
  | 'endBeforeStart'
  | 'dateRequired'
  | 'weekdayRequired'
  | 'monthlyInvalid'
  | 'yearlyInvalid'
  | 'customIntervalInvalid';

/**
 * Validates a HabitSchedule before saving. Returns an i18n error key or null if valid.
 */
export function validateHabitSchedule(schedule: HabitSchedule): ScheduleValidationErrorKey | null {
  if (schedule.startDate && schedule.endDate && schedule.endDate < schedule.startDate) {
    return 'endBeforeStart';
  }

  switch (schedule.frequency) {
    case 'none':
      if (!schedule.dueDate && !schedule.startDate) return 'dateRequired';
      return null;

    case 'daily':
      return null;

    case 'weekly':
      if (!schedule.weekdays || schedule.weekdays.length === 0) return 'weekdayRequired';
      return null;

    case 'monthly': {
      const mode = schedule.monthlyMode ?? 'day_of_month';
      if (mode === 'day_of_month') {
        const d = schedule.monthlyDay;
        if (d !== 'last' && (typeof d !== 'number' || d < 1 || d > 28)) {
          return 'monthlyInvalid';
        }
      } else {
        const ord = schedule.monthlyOrdinal;
        const wd = schedule.monthlyWeekday;
        if (!ord || (wd !== 'workday' && (typeof wd !== 'number' || wd < 0 || wd > 6))) {
          return 'monthlyInvalid';
        }
      }
      return null;
    }

    case 'yearly': {
      const m = schedule.yearlyMonth;
      const d = schedule.yearlyDay;
      if (!m || !d || m < 1 || m > 12 || d < 1 || d > 31) return 'yearlyInvalid';
      return null;
    }

    case 'custom': {
      const interval = schedule.customInterval ?? 0;
      if (!Number.isFinite(interval) || interval < 1) return 'customIntervalInvalid';
      if (schedule.customUnit === 'week' && (!schedule.weekdays || schedule.weekdays.length === 0)) {
        return 'weekdayRequired';
      }
      return null;
    }
  }
}

/**
 * Generates 48 half-hour time slots ('00:00' .. '23:30') for the 30-min step picker.
 */
export const HALF_HOUR_TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, idx) => {
  const h = Math.floor(idx / 2);
  const m = idx % 2 === 0 ? '00' : '30';
  return `${String(h).padStart(2, '0')}:${m}`;
});

export function formatTimeDisplay(time24: string | null, lang: Language): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  if (lang === 'en') {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDateShort(dateKey: string | null, lang: Language): string {
  if (!dateKey) return '';
  const d = parseLocalDateKey(dateKey);
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  return d
    .toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    .replace(/\./g, '');
}
