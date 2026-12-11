import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getLocalDateKey,
  getOrbitWeekdayIndex,
  parseLocalDateKey,
} from '../../engine/gamificationEngine';
import {
  formatDateShort,
  formatTimeDisplay,
  getDaysInMonth,
  getWeekdayOrdinalInMonth,
  HALF_HOUR_TIME_SLOTS,
  isScheduleActiveOnDate,
  validateHabitSchedule,
} from '../../engine/scheduleEngine';
import type {
  CustomRecurrenceUnit,
  HabitSchedule,
  Language,
  RecurrenceFrequency,
  WeekdayOrdinal,
} from '../../types/orbit';

interface SchedulePickerProps {
  value: HabitSchedule;
  onChange: (next: HabitSchedule) => void;
  showValidation?: boolean;
}

type ActiveDateField = 'due' | 'start' | 'end';

// Visual calendar order: Sun..Sat mapped to Orbit weekday index (0=Mon..6=Sun)
const CALENDAR_COLUMNS: { orbitIndex: number; key: string }[] = [
  { orbitIndex: 6, key: 'sun' },
  { orbitIndex: 0, key: 'mon' },
  { orbitIndex: 1, key: 'tue' },
  { orbitIndex: 2, key: 'wed' },
  { orbitIndex: 3, key: 'thu' },
  { orbitIndex: 4, key: 'fri' },
  { orbitIndex: 5, key: 'sat' },
];

const MONTHLY_DAY_OPTIONS: (number | 'last')[] = [
  ...Array.from({ length: 28 }, (_, i) => i + 1),
  'last',
];

const ORDINAL_OPTIONS: WeekdayOrdinal[] = [1, 2, 3, 4, -1];

const MONTHLY_WEEKDAY_OPTIONS: (number | 'workday')[] = [
  'workday',
  0,
  1,
  2,
  3,
  4,
  5,
  6,
];

function buildMonthGrid(viewYear: number, viewMonth0: number): { dateKey: string; day: number; inMonth: boolean }[] {
  const firstDayOfMonth = new Date(viewYear, viewMonth0, 1);
  const startOffset = firstDayOfMonth.getDay(); // 0=Sun..6=Sat
  const daysInMonth = getDaysInMonth(viewYear, viewMonth0);
  const prevMonthDate = new Date(viewYear, viewMonth0 - 1, 1);
  const daysInPrevMonth = getDaysInMonth(prevMonthDate.getFullYear(), prevMonthDate.getMonth());

  const cells: { dateKey: string; day: number; inMonth: boolean }[] = [];

  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const d = daysInPrevMonth - i;
    const dt = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), d);
    cells.push({ dateKey: getLocalDateKey(dt), day: d, inMonth: false });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(viewYear, viewMonth0, d);
    cells.push({ dateKey: getLocalDateKey(dt), day: d, inMonth: true });
  }

  let nextDay = 1;
  while (cells.length % 7 !== 0 || cells.length < 35) {
    const dt = new Date(viewYear, viewMonth0 + 1, nextDay);
    cells.push({ dateKey: getLocalDateKey(dt), day: nextDay, inMonth: false });
    nextDay += 1;
  }

  return cells;
}

export const SchedulePicker: React.FC<SchedulePickerProps> = ({
  value,
  onChange,
  showValidation = false,
}) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language as Language) || 'pt-BR';
  const todayKey = useMemo(() => getLocalDateKey(), []);

  const initialAnchor = parseLocalDateKey(value.dueDate ?? value.startDate ?? todayKey);
  const [viewYear, setViewYear] = useState(initialAnchor.getFullYear());
  const [viewMonth0, setViewMonth0] = useState(initialAnchor.getMonth());
  const [activeField, setActiveField] = useState<ActiveDateField>(
    value.frequency === 'none' ? 'due' : 'start'
  );
  const [showTimeControls, setShowTimeControls] = useState(Boolean(value.dueTime));
  const [timeDropdownOpen, setTimeDropdownOpen] = useState(false);
  const [lastRecurringFreq, setLastRecurringFreq] = useState<RecurrenceFrequency>(
    value.frequency === 'none' ? 'weekly' : value.frequency
  );

  const timeDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (value.frequency !== 'none') {
      setLastRecurringFreq(value.frequency);
    }
  }, [value.frequency]);

  // Close 30-min dropdown when clicking outside
  useEffect(() => {
    if (!timeDropdownOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (timeDropdownRef.current && !timeDropdownRef.current.contains(e.target as Node)) {
        setTimeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [timeDropdownOpen]);

  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth0), [viewYear, viewMonth0]);

  const monthHeading = useMemo(() => {
    const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
    const raw = new Date(viewYear, viewMonth0, 1).toLocaleDateString(locale, {
      month: 'long',
      year: 'numeric',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [viewYear, viewMonth0, lang]);

  const isRecurring = value.frequency !== 'none';
  const validationError = validateHabitSchedule(value);

  const handlePrevMonth = () => {
    if (viewMonth0 === 0) {
      setViewYear((y) => y - 1);
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth0 === 11) {
      setViewYear((y) => y + 1);
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
  };

  const handleCalendarDayClick = (dateKey: string) => {
    const clicked = parseLocalDateKey(dateKey);

    if (clicked.getFullYear() !== viewYear || clicked.getMonth() !== viewMonth0) {
      setViewYear(clicked.getFullYear());
      setViewMonth0(clicked.getMonth());
    }

    if (activeField === 'end') {
      onChange({
        ...value,
        endDate: dateKey,
      });
      return;
    }

    if (activeField === 'start' && isRecurring) {
      const next: HabitSchedule = {
        ...value,
        startDate: dateKey,
        dueDate: dateKey,
      };
      if (value.frequency === 'yearly') {
        next.yearlyMonth = clicked.getMonth() + 1;
        next.yearlyDay = clicked.getDate();
      }
      onChange(next);
      return;
    }

    // Primary dueDate selection (one-time or anchor date)
    const next: HabitSchedule = {
      ...value,
      dueDate: dateKey,
    };
    if (value.frequency === 'yearly') {
      next.yearlyMonth = clicked.getMonth() + 1;
      next.yearlyDay = clicked.getDate();
    } else if (value.frequency === 'monthly') {
      next.monthlyDay = Math.min(28, clicked.getDate());
      next.monthlyOrdinal = getWeekdayOrdinalInMonth(clicked);
      next.monthlyWeekday = getOrbitWeekdayIndex(clicked);
    }
    onChange(next);
  };

  const handleFrequencyChange = (nextFreq: RecurrenceFrequency) => {
    const anchorKey = value.dueDate ?? value.startDate ?? todayKey;
    const anchor = parseLocalDateKey(anchorKey);
    const anchorWeekday = getOrbitWeekdayIndex(anchor);

    const next: HabitSchedule = {
      ...value,
      frequency: nextFreq,
      dueDate: anchorKey,
    };

    if (nextFreq === 'none') {
      setActiveField('due');
    } else {
      if (activeField === 'due') setActiveField('start');
      if (nextFreq === 'weekly' && (!value.weekdays || value.weekdays.length === 0)) {
        next.weekdays = [anchorWeekday];
      }
      if (nextFreq === 'monthly') {
        next.monthlyMode = value.monthlyMode ?? 'weekday_ordinal';
        next.monthlyOrdinal = value.monthlyOrdinal ?? getWeekdayOrdinalInMonth(anchor);
        next.monthlyWeekday = value.monthlyWeekday ?? anchorWeekday;
        next.monthlyDay = value.monthlyDay ?? Math.min(28, anchor.getDate());
      }
      if (nextFreq === 'yearly') {
        next.yearlyMonth = value.yearlyMonth ?? anchor.getMonth() + 1;
        next.yearlyDay = value.yearlyDay ?? anchor.getDate();
      }
      if (nextFreq === 'custom') {
        next.customInterval = Math.max(1, value.customInterval ?? 1);
        next.customUnit = value.customUnit ?? 'week';
        if (next.customUnit === 'week' && (!value.weekdays || value.weekdays.length === 0)) {
          next.weekdays = [anchorWeekday];
        }
      }
    }

    onChange(next);
  };

  const handleToggleRepeatButton = () => {
    if (isRecurring) {
      handleFrequencyChange('none');
    } else {
      handleFrequencyChange(lastRecurringFreq === 'none' ? 'weekly' : lastRecurringFreq);
    }
  };

  const handleToggleWeekday = (orbitIndex: number) => {
    const exists = value.weekdays.includes(orbitIndex);
    const nextDays = exists
      ? value.weekdays.filter((d) => d !== orbitIndex)
      : [...value.weekdays, orbitIndex].sort((a, b) => a - b);
    onChange({ ...value, weekdays: nextDays });
  };

  const handleClear = () => {
    setShowTimeControls(false);
    setTimeDropdownOpen(false);
    setActiveField('due');
    onChange({
      frequency: 'none',
      dueDate: null,
      startDate: null,
      endDate: null,
      dueTime: null,
      weekdays: [],
      monthlyMode: 'weekday_ordinal',
      monthlyOrdinal: 1,
      monthlyWeekday: 0,
      monthlyDay: 1,
      yearlyMonth: undefined,
      yearlyDay: undefined,
      customInterval: 1,
      customUnit: 'week',
    });
  };

  const is12Hour = lang === 'en';
  const parsedTimeParts = useMemo(() => {
    if (!value.dueTime) {
      return { hour24: 9, minute: 0, hour12: 9, period: 'AM' as 'AM' | 'PM' };
    }
    const [hStr, mStr] = value.dueTime.split(':');
    const hour24 = Math.min(23, Math.max(0, Number(hStr) || 0));
    const minute = Math.min(59, Math.max(0, Number(mStr) || 0));
    const period: 'AM' | 'PM' = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return { hour24, minute, hour12, period };
  }, [value.dueTime]);

  const setCanonicalTime = (hour24: number, minute: number) => {
    const h = Math.min(23, Math.max(0, hour24));
    const m = Math.min(59, Math.max(0, minute));
    onChange({
      ...value,
      dueTime: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    });
  };

  const handleExactHourChange = (raw: string) => {
    const num = parseInt(raw.replace(/\D/g, ''), 10);
    if (Number.isNaN(num)) return;
    if (is12Hour) {
      const clamped12 = Math.min(12, Math.max(1, num));
      const hour24 =
        parsedTimeParts.period === 'PM'
          ? clamped12 === 12
            ? 12
            : clamped12 + 12
          : clamped12 === 12
            ? 0
            : clamped12;
      setCanonicalTime(hour24, parsedTimeParts.minute);
    } else {
      setCanonicalTime(Math.min(23, Math.max(0, num)), parsedTimeParts.minute);
    }
  };

  const handleExactMinuteChange = (raw: string) => {
    const num = parseInt(raw.replace(/\D/g, ''), 10);
    if (Number.isNaN(num)) return;
    setCanonicalTime(parsedTimeParts.hour24, Math.min(59, Math.max(0, num)));
  };

  const handleToggleAmPm = () => {
    const nextHour24 =
      parsedTimeParts.period === 'AM'
        ? (parsedTimeParts.hour24 + 12) % 24
        : (parsedTimeParts.hour24 + 12) % 24;
    setCanonicalTime(nextHour24, parsedTimeParts.minute);
  };

  const summaryLabel = useMemo(() => {
    const parts: string[] = [];
    if (value.frequency === 'none') {
      if (value.dueDate === todayKey) parts.push(t('schedule.today'));
      else if (value.dueDate) parts.push(formatDateShort(value.dueDate, lang));
      else parts.push(t('schedule.noDateSelected'));
    } else {
      parts.push(t(`schedule.freq.${value.frequency}`));
      if (value.startDate && value.endDate) {
        parts.push(
          `${formatDateShort(value.startDate, lang)} → ${formatDateShort(value.endDate, lang)}`
        );
      } else if (value.startDate) {
        parts.push(`${t('schedule.fromShort')} ${formatDateShort(value.startDate, lang)}`);
      } else if (value.endDate) {
        parts.push(`${t('schedule.untilShort')} ${formatDateShort(value.endDate, lang)}`);
      }
    }
    if (value.dueTime) {
      parts.push(formatTimeDisplay(value.dueTime, lang));
    }
    return parts.join(' • ');
  }, [value, todayKey, lang, t]);

  const yearlyPreviewLabel = useMemo(() => {
    if (!value.yearlyMonth || !value.yearlyDay) return t('schedule.pickDateOnCalendar');
    const sample = new Date(viewYear, value.yearlyMonth - 1, Math.min(value.yearlyDay, 28));
    const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
    const monthName = sample.toLocaleDateString(locale, { month: 'long' });
    return t('schedule.yearlySummary', { day: value.yearlyDay, month: monthName });
  }, [value.yearlyMonth, value.yearlyDay, viewYear, lang, t]);

  return (
    <section
      aria-label={t('schedule.sectionTitle')}
      className="flex flex-col rounded-lg bg-surface-container border border-outline-variant overflow-hidden"
    >
      {/* Top Status Bar (Asana-style live summary header) */}
      <div className="px-gutter-lg pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm border-b border-outline-variant/70">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
              isRecurring
                ? 'bg-intelecto-container/70 border-intelecto/40 text-intelecto'
                : value.dueDate
                  ? 'bg-vitalidade-container/70 border-vitalidade/40 text-vitalidade'
                  : 'bg-surface-container-high border-outline-variant text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">
              {isRecurring ? 'event_repeat' : 'calendar_today'}
            </span>
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('schedule.sectionTitle')}
            </span>
            <span className="font-title text-body-md text-on-surface truncate">{summaryLabel}</span>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm ${
            isRecurring
              ? 'bg-intelecto-container text-on-intelecto-container'
              : 'bg-surface-container-high text-on-surface-variant'
          }`}
        >
          {isRecurring ? t('schedule.recurringBadge') : t('schedule.oneTimeBadge')}
        </span>
      </div>

      {/* Date Range Controls (Start date + Due/End date) */}
      <div className="px-gutter-lg pt-gutter-md pb-gutter-sm flex flex-col gap-gutter-sm">
        <div className="grid grid-cols-2 gap-gutter-sm">
          {/* Start Date Pill */}
          <div
            onClick={() => setActiveField('start')}
            className={`rounded-md bg-surface-container-high border px-3 py-2 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
              activeField === 'start'
                ? 'border-[#60A5FA] bg-intelecto-container/20'
                : 'border-outline-variant hover:border-outline'
            }`}
          >
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[11px] text-on-surface-variant">
                {t('schedule.startDate')}
              </span>
              <span
                className={`font-label text-label-sm truncate tabular-nums ${
                  value.startDate ? 'text-on-surface' : 'text-on-surface-variant/70'
                }`}
              >
                {value.startDate ? formatDateShort(value.startDate, lang) : t('schedule.addStartDate')}
              </span>
            </div>
            {value.startDate && (
              <button
                type="button"
                aria-label={t('schedule.clearStartDate')}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange({ ...value, startDate: null });
                }}
                className="h-5 w-5 shrink-0 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
              </button>
            )}
          </div>

          {/* Right Pill: Due Date (one-time) OR End Date (recurring validity window) */}
          {!isRecurring ? (
            <div
              onClick={() => setActiveField('due')}
              className={`rounded-md bg-surface-container-high border px-3 py-2 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                activeField === 'due'
                  ? 'border-[#60A5FA] bg-intelecto-container/20'
                  : 'border-outline-variant hover:border-outline'
              }`}
            >
              <div className="flex flex-col min-w-0">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t('schedule.dueDate')}
                </span>
                <span
                  className={`font-label text-label-sm truncate tabular-nums ${
                    value.dueDate ? 'text-on-surface' : 'text-on-surface-variant/70'
                  }`}
                >
                  {value.dueDate ? formatDateShort(value.dueDate, lang) : t('schedule.selectDate')}
                </span>
              </div>
              {value.dueDate && (
                <button
                  type="button"
                  aria-label={t('schedule.clearDueDate')}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange({ ...value, dueDate: null });
                  }}
                  className="h-5 w-5 shrink-0 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              )}
            </div>
          ) : (
            <div
              onClick={() => setActiveField('end')}
              className={`rounded-md bg-surface-container-high border px-3 py-2 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                activeField === 'end'
                  ? 'border-[#60A5FA] bg-intelecto-container/20'
                  : 'border-outline-variant hover:border-outline'
              }`}
            >
              <div className="flex flex-col min-w-0">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t('schedule.endDate')}
                </span>
                <span
                  className={`font-label text-label-sm truncate tabular-nums ${
                    value.endDate ? 'text-on-surface' : 'text-on-surface-variant/70'
                  }`}
                >
                  {value.endDate ? formatDateShort(value.endDate, lang) : t('schedule.addEndDate')}
                </span>
              </div>
              {value.endDate && (
                <button
                  type="button"
                  aria-label={t('schedule.clearEndDate')}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange({ ...value, endDate: null });
                  }}
                  className="h-5 w-5 shrink-0 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Optional Time Picker Row (30-min intervals dropdown + exact time input) */}
        {(showTimeControls || value.dueTime) && (
          <div className="flex items-center gap-gutter-sm pt-1">
            {/* 30-minute step dropdown (Asana-style) */}
            <div ref={timeDropdownRef} className="relative flex-1">
              <button
                type="button"
                onClick={() => setTimeDropdownOpen((o) => !o)}
                aria-expanded={timeDropdownOpen}
                className="w-full rounded-md bg-surface-container-high border border-outline-variant hover:border-intelecto/50 px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span className="material-symbols-outlined text-title-md text-intelecto">
                    schedule
                  </span>
                  <span className="font-label text-label-sm text-on-surface tabular-nums truncate">
                    {value.dueTime
                      ? formatTimeDisplay(value.dueTime, lang)
                      : t('schedule.dueTimePlaceholder')}
                  </span>
                </span>
                <span className="material-symbols-outlined text-body-md text-on-surface-variant">
                  {timeDropdownOpen ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {timeDropdownOpen && (
                <div
                  role="listbox"
                  aria-label={t('schedule.timePresetsLabel')}
                  className="absolute left-0 right-0 top-full mt-1 z-30 max-h-48 overflow-y-auto rounded-lg bg-surface-container border border-outline-variant shadow-xl py-1"
                >
                  {HALF_HOUR_TIME_SLOTS.map((slot) => {
                    const selected = value.dueTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onChange({ ...value, dueTime: slot });
                          setTimeDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left font-label text-label-sm tabular-nums transition-colors ${
                          selected
                            ? 'bg-intelecto-container text-on-intelecto-container'
                            : 'text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {formatTimeDisplay(slot, lang)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Exact minute time input — strictly 12h in EN, 24h in PT-BR & ES */}
            <div
              aria-label={t('schedule.exactTimeLabel')}
              className="rounded-md bg-surface-container-high border border-outline-variant hover:border-intelecto/50 px-2 py-1.5 inline-flex items-center gap-1 shrink-0"
            >
              <input
                type="number"
                min={is12Hour ? 1 : 0}
                max={is12Hour ? 12 : 23}
                aria-label="Hour"
                value={
                  value.dueTime
                    ? is12Hour
                      ? parsedTimeParts.hour12
                      : String(parsedTimeParts.hour24).padStart(2, '0')
                    : ''
                }
                placeholder={is12Hour ? '9' : '09'}
                onChange={(e) => handleExactHourChange(e.target.value)}
                className="w-7 bg-transparent border-0 p-0 text-center font-label text-label-sm tabular-nums text-on-surface placeholder:text-on-surface-variant/50 focus:ring-0 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="font-label text-label-sm text-on-surface-variant">:</span>
              <input
                type="number"
                min={0}
                max={59}
                aria-label="Minute"
                value={value.dueTime ? String(parsedTimeParts.minute).padStart(2, '0') : ''}
                placeholder="00"
                onChange={(e) => handleExactMinuteChange(e.target.value)}
                className="w-7 bg-transparent border-0 p-0 text-center font-label text-label-sm tabular-nums text-on-surface placeholder:text-on-surface-variant/50 focus:ring-0 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              {is12Hour && (
                <button
                  type="button"
                  onClick={handleToggleAmPm}
                  className="ml-0.5 rounded bg-intelecto-container/70 px-1.5 py-0.5 font-label text-[11px] text-on-intelecto-container hover:bg-primary hover:text-on-primary transition-colors"
                >
                  {parsedTimeParts.period}
                </button>
              )}
            </div>

            {value.dueTime && (
              <button
                type="button"
                onClick={() => {
                  onChange({ ...value, dueTime: null });
                  setShowTimeControls(false);
                  setTimeDropdownOpen(false);
                }}
                aria-label={t('schedule.clearTime')}
                className="h-9 w-9 shrink-0 rounded-md bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-body-md">close</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Interactive Monthly Calendar with Live Recurrence Preview */}
      <div className="px-gutter-lg py-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label={t('schedule.prevMonth')}
            className="h-8 w-8 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">chevron_left</span>
          </button>
          <span className="font-title text-title-md text-on-surface">{monthHeading}</span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label={t('schedule.nextMonth')}
            className="h-8 w-8 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">chevron_right</span>
          </button>
        </div>

        {/* Weekday Column Headers */}
        <div className="grid grid-cols-7 gap-1 text-center pt-1">
          {CALENDAR_COLUMNS.map((col) => (
            <span
              key={col.key}
              className="font-label text-[11px] uppercase text-on-surface-variant py-1"
            >
              {t(`schedule.weekdayLetter.${col.key}`)}
            </span>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1">
          {monthCells.map((cell) => {
            const isToday = cell.dateKey === todayKey;
            const isPrimarySelected =
              (!isRecurring && cell.dateKey === value.dueDate) ||
              (isRecurring &&
                (cell.dateKey === value.startDate ||
                  cell.dateKey === value.endDate ||
                  (!value.startDate && cell.dateKey === value.dueDate)));
            const isScheduledMatch = isScheduleActiveOnDate(value, cell.dateKey);
            const isOutsideRange =
              (value.startDate && cell.dateKey < value.startDate) ||
              (value.endDate && cell.dateKey > value.endDate);

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => handleCalendarDayClick(cell.dateKey)}
                aria-label={cell.dateKey}
                aria-pressed={isPrimarySelected}
                className={`h-9 w-9 mx-auto rounded-full font-label text-label-sm tabular-nums flex items-center justify-center transition-colors ${
                  isPrimarySelected
                    ? 'bg-primary text-on-primary font-semibold'
                    : isScheduledMatch
                      ? 'bg-intelecto-container/75 text-on-intelecto-container'
                      : isToday
                        ? 'border border-[#60A5FA] text-intelecto'
                        : !cell.inMonth || isOutsideRange
                          ? 'text-on-surface-variant/35 hover:bg-surface-container-high/50'
                          : 'text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recurrence Configuration Panel */}
      <div className="px-gutter-lg py-gutter-md border-t border-outline-variant/70 flex flex-col gap-gutter-md">
        {/* Repeats Dropdown Row */}
        <div className="flex items-center justify-between gap-gutter-md">
          <label htmlFor="schedule-repeats-select" className="font-label text-label-lg text-on-surface">
            {t('schedule.repeatsLabel')}
          </label>
          <select
            id="schedule-repeats-select"
            value={value.frequency}
            onChange={(e) => handleFrequencyChange(e.target.value as RecurrenceFrequency)}
            className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-1.5 font-label text-label-sm text-on-surface focus:border-[#60A5FA] focus:outline-none cursor-pointer"
          >
            <option value="none">{t('schedule.freq.none')}</option>
            <option value="daily">{t('schedule.freq.daily')}</option>
            <option value="weekly">{t('schedule.freq.weekly')}</option>
            <option value="monthly">{t('schedule.freq.monthly')}</option>
            <option value="yearly">{t('schedule.freq.yearly')}</option>
            <option value="custom">{t('schedule.freq.custom')}</option>
          </select>
        </div>

        {/* Non-recurring info hint */}
        {value.frequency === 'none' && (
          <p className="font-body text-body-sm text-on-surface-variant">
            {t('schedule.oneTimeHint')}
          </p>
        )}

        {/* Weekly Mode: Weekday Checkboxes */}
        {value.frequency === 'weekly' && (
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('schedule.onTheseDays')}
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {CALENDAR_COLUMNS.map((col) => {
                const checked = value.weekdays.includes(col.orbitIndex);
                return (
                  <button
                    key={col.key}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => handleToggleWeekday(col.orbitIndex)}
                    className="flex flex-col items-center gap-1 py-1 rounded-md hover:bg-surface-container-high/60 transition-colors"
                  >
                    <span
                      className={`h-6 w-6 rounded flex items-center justify-center border transition-colors ${
                        checked
                          ? 'bg-primary border-primary text-on-primary'
                          : 'bg-surface-container-high border-outline text-transparent'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </span>
                    <span className="font-label text-[11px] text-on-surface-variant">
                      {t(`schedule.weekdayLetter.${col.key}`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Monthly Mode: Ordinal Weekday/Workday OR Numeric Day (1..28 / Last) */}
        {value.frequency === 'monthly' && (
          <div className="flex flex-col gap-gutter-sm">
            {/* Option A: On the [1st..4th/Last] [Workday / Mon..Sun] */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <button
                type="button"
                role="radio"
                aria-checked={(value.monthlyMode ?? 'weekday_ordinal') === 'weekday_ordinal'}
                onClick={() => onChange({ ...value, monthlyMode: 'weekday_ordinal' })}
                className="inline-flex items-center gap-2 font-body text-body-md text-on-surface"
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                    (value.monthlyMode ?? 'weekday_ordinal') === 'weekday_ordinal'
                      ? 'border-[#60A5FA]'
                      : 'border-outline'
                  }`}
                >
                  {(value.monthlyMode ?? 'weekday_ordinal') === 'weekday_ordinal' && (
                    <span className="h-2 w-2 rounded-full bg-[#60A5FA]" />
                  )}
                </span>
                <span>{t('schedule.monthlyOnThe')}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  aria-label={t('schedule.monthlyOrdinalLabel')}
                  value={value.monthlyOrdinal ?? 1}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      monthlyMode: 'weekday_ordinal',
                      monthlyOrdinal: Number(e.target.value) as WeekdayOrdinal,
                    })
                  }
                  className="rounded-md bg-surface-container-high border border-outline-variant px-2.5 py-1.5 font-label text-label-sm text-on-surface focus:border-[#60A5FA] focus:outline-none"
                >
                  {ORDINAL_OPTIONS.map((ord) => (
                    <option key={ord} value={ord}>
                      {ord === -1 ? t('schedule.ordinal.last') : t(`schedule.ordinal.${ord}`)}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={t('schedule.monthlyDayTypeLabel')}
                  value={value.monthlyWeekday ?? 0}
                  onChange={(e) => {
                    const raw = e.target.value;
                    onChange({
                      ...value,
                      monthlyMode: 'weekday_ordinal',
                      monthlyWeekday: raw === 'workday' ? 'workday' : Number(raw),
                    });
                  }}
                  className="rounded-md bg-surface-container-high border border-outline-variant px-2.5 py-1.5 font-label text-label-sm text-on-surface focus:border-[#60A5FA] focus:outline-none"
                >
                  {MONTHLY_WEEKDAY_OPTIONS.map((opt) => (
                    <option key={String(opt)} value={opt}>
                      {opt === 'workday'
                        ? t('schedule.workday')
                        : t(`schedule.weekdayFull.${opt}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Option B: On day [1..28 | Last] */}
            <div className="flex items-center justify-between gap-gutter-sm">
              <button
                type="button"
                role="radio"
                aria-checked={value.monthlyMode === 'day_of_month'}
                onClick={() => onChange({ ...value, monthlyMode: 'day_of_month' })}
                className="inline-flex items-center gap-2 font-body text-body-md text-on-surface"
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                    value.monthlyMode === 'day_of_month' ? 'border-[#60A5FA]' : 'border-outline'
                  }`}
                >
                  {value.monthlyMode === 'day_of_month' && (
                    <span className="h-2 w-2 rounded-full bg-[#60A5FA]" />
                  )}
                </span>
                <span>{t('schedule.monthlyOnDay')}</span>
              </button>

              <select
                aria-label={t('schedule.monthlyDayNumberLabel')}
                value={value.monthlyDay ?? 1}
                onChange={(e) => {
                  const raw = e.target.value;
                  onChange({
                    ...value,
                    monthlyMode: 'day_of_month',
                    monthlyDay: raw === 'last' ? 'last' : Number(raw),
                  });
                }}
                className="rounded-md bg-surface-container-high border border-outline-variant px-2.5 py-1.5 font-label text-label-sm text-on-surface tabular-nums focus:border-[#60A5FA] focus:outline-none"
              >
                {MONTHLY_DAY_OPTIONS.map((d) => (
                  <option key={String(d)} value={d}>
                    {d === 'last' ? t('schedule.lastDayOfMonth') : d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Yearly Mode */}
        {value.frequency === 'yearly' && (
          <div className="rounded-md bg-surface-container-high border border-outline-variant px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="font-body text-body-sm text-on-surface">{yearlyPreviewLabel}</span>
            <span className="font-label text-[11px] text-intelecto shrink-0">
              {t('schedule.tapCalendarHint')}
            </span>
          </div>
        )}

        {/* Custom Mode: Every [N] [Days | Weeks | Months] + Weekday picker when Weeks */}
        {value.frequency === 'custom' && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-on-surface">{t('schedule.every')}</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={value.customInterval ?? 1}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    onChange({
                      ...value,
                      customInterval: Number.isNaN(parsed) ? 1 : Math.min(365, Math.max(1, parsed)),
                    });
                  }}
                  aria-label={t('schedule.customIntervalLabel')}
                  className="w-16 rounded-md bg-surface-container-high border border-outline-variant px-2.5 py-1.5 text-center font-label text-label-sm text-on-surface tabular-nums focus:border-[#60A5FA] focus:outline-none"
                />
                <select
                  aria-label={t('schedule.customUnitLabel')}
                  value={value.customUnit ?? 'week'}
                  onChange={(e) => {
                    const nextUnit = e.target.value as CustomRecurrenceUnit;
                    const anchor = parseLocalDateKey(value.dueDate ?? value.startDate ?? todayKey);
                    onChange({
                      ...value,
                      customUnit: nextUnit,
                      weekdays:
                        nextUnit === 'week' && value.weekdays.length === 0
                          ? [getOrbitWeekdayIndex(anchor)]
                          : value.weekdays,
                    });
                  }}
                  className="rounded-md bg-surface-container-high border border-outline-variant px-2.5 py-1.5 font-label text-label-sm text-on-surface focus:border-[#60A5FA] focus:outline-none"
                >
                  <option value="day">{t('schedule.unit.day')}</option>
                  <option value="week">{t('schedule.unit.week')}</option>
                  <option value="month">{t('schedule.unit.month')}</option>
                </select>
              </div>
            </div>

            {value.customUnit === 'day' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {[2, 3, 7, 15].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChange({ ...value, customInterval: preset, customUnit: 'day' })}
                    className={`rounded-full px-2.5 py-1 font-label text-[11px] border tabular-nums transition-colors ${
                      value.customInterval === preset
                        ? 'bg-intelecto-container border-intelecto/50 text-on-intelecto-container'
                        : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {preset === 15
                      ? t('schedule.biweeklyPreset')
                      : t('schedule.everyNDaysChip', { count: preset })}
                  </button>
                ))}
              </div>
            )}

            {(value.customUnit ?? 'week') === 'week' && (
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('schedule.onTheseDays')}
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {CALENDAR_COLUMNS.map((col) => {
                    const checked = value.weekdays.includes(col.orbitIndex);
                    return (
                      <button
                        key={col.key}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => handleToggleWeekday(col.orbitIndex)}
                        className="flex flex-col items-center gap-1 py-1 rounded-md hover:bg-surface-container-high/60 transition-colors"
                      >
                        <span
                          className={`h-6 w-6 rounded flex items-center justify-center border transition-colors ${
                            checked
                              ? 'bg-primary border-primary text-on-primary'
                              : 'bg-surface-container-high border-outline text-transparent'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant">
                          {t(`schedule.weekdayLetter.${col.key}`)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Inline Validation Alert */}
        {validationError && (showValidation || validationError === 'endBeforeStart') && (
          <div
            role="alert"
            className="rounded-md bg-error-container/30 border border-error/45 px-3 py-2 flex items-center gap-2 text-error"
          >
            <span className="material-symbols-outlined text-title-md shrink-0">error</span>
            <span className="font-body text-body-sm">
              {t(`schedule.errors.${validationError}`)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Action Footer (Time toggle, Repeat toggle, Clear — Asana-inspired) */}
      <div className="px-gutter-lg py-2.5 bg-surface-container-high/60 border-t border-outline-variant/70 flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const isTimeActive = showTimeControls || Boolean(value.dueTime);
              if (isTimeActive) {
                setShowTimeControls(false);
                setTimeDropdownOpen(false);
                if (value.dueTime) {
                  onChange({ ...value, dueTime: null });
                }
              } else {
                setShowTimeControls(true);
              }
            }}
            aria-label={t('schedule.toggleTime')}
            aria-pressed={showTimeControls || Boolean(value.dueTime)}
            title={t('schedule.toggleTime')}
            className={`h-9 w-9 rounded-md border flex items-center justify-center transition-colors ${
              showTimeControls || value.dueTime
                ? 'bg-intelecto-container border-intelecto/50 text-intelecto'
                : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">schedule</span>
          </button>

          <button
            type="button"
            onClick={handleToggleRepeatButton}
            aria-label={t('schedule.toggleRepeat')}
            aria-pressed={isRecurring}
            title={t('schedule.toggleRepeat')}
            className={`h-9 w-9 rounded-md border flex items-center justify-center transition-colors ${
              isRecurring
                ? 'bg-intelecto-container border-intelecto/50 text-intelecto'
                : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md">repeat</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="rounded-md px-3 py-1.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
        >
          {t('schedule.clear')}
        </button>
      </div>
    </section>
  );
};
