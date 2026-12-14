import type {
  AttributeKey,
  AttributeStat,
  AvailableVoucher,
  Habit,
  LedgerEntry,
  Reward,
  RolloverSummary,
  UserProfile,
} from '../types/orbit';
import { isHabitScheduledOnDate, isOneTimeHabitRetired } from './scheduleEngine';

/**
 * Local calendar date key (YYYY-MM-DD) in the user's browser timezone.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD calendar date key into a local Date at midnight.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Converts JS Date.getDay() (0=Sun..6=Sat) to Orbit's weekday index (0=Mon..6=Sun).
 */
export function getOrbitWeekdayIndex(date: Date = new Date()): number {
  const jsDay = date.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * XP required to advance from `level` to `level + 1`.
 * PROJECT_SPEC.md: xp_required(level) = 250 * level
 */
export function xpRequiredForLevel(level: number): number {
  return 250 * Math.max(1, level);
}

/**
 * Perfect Day Bonus scaling:
 * Starts at +20% at Level 1 and increases by +1% every 2 levels
 * (e.g. +22% at Lv. 5–6, +25% at Lv. 11+), capped at +35%.
 */
export function getPerfectDayBonusPercent(level: number): number {
  const safeLevel = Math.max(1, level);
  return Math.min(35, 20 + Math.floor((safeLevel - 1) / 2));
}

/**
 * Free Streak Shield granted every 5 levels (Lv. 5, 10, 15, ...).
 */
export function getNextFreeShieldLevel(level: number): number {
  const safeLevel = Math.max(1, level);
  return Math.floor(safeLevel / 5 + 1) * 5;
}

/**
 * Permanent XP addition for user profile.
 * XP NEVER decreases. Handles multi-level ups and awards +1 Free Streak Shield every 5 levels.
 */
export function applyPermanentXp(
  profile: UserProfile,
  xpGain: number,
  attributeKey?: AttributeKey
): {
  profile: UserProfile;
  leveledUp: boolean;
  grantedFreeShields: number;
} {
  if (xpGain <= 0) {
    return { profile, leveledUp: false, grantedFreeShields: 0 };
  }

  let level = profile.level;
  let xp = profile.xp + xpGain;
  let required = xpRequiredForLevel(level);
  let leveledUp = false;
  let grantedFreeShields = 0;

  while (xp >= required) {
    xp -= required;
    level += 1;
    leveledUp = true;
    if (level % 5 === 0) {
      grantedFreeShields += 1;
    }
    required = xpRequiredForLevel(level);
  }

  let updatedAttributes = profile.attributes;
  if (attributeKey) {
    const currentAttr = profile.attributes[attributeKey];
    updatedAttributes = {
      ...profile.attributes,
      [attributeKey]: applyAttributeXp(currentAttr, xpGain),
    };
  }

  return {
    leveledUp,
    grantedFreeShields,
    profile: {
      ...profile,
      level,
      xp,
      xpForNextLevel: required,
      streakShields: profile.streakShields + grantedFreeShields,
      perfectDayBonusPercent: getPerfectDayBonusPercent(level),
      nextFreeShieldLevel: getNextFreeShieldLevel(level),
      attributes: updatedAttributes,
    },
  };
}

/**
 * Attribute XP leveling: 150 * attrLevel per attribute level.
 */
export function applyAttributeXp(stat: AttributeStat, xpGain: number): AttributeStat {
  if (xpGain <= 0) return stat;
  let level = stat.level;
  let xp = stat.xp + xpGain;
  let needed = 150 * Math.max(1, level);

  while (xp >= needed) {
    xp -= needed;
    level += 1;
    needed = 150 * level;
  }

  return {
    ...stat,
    level,
    xp,
    progressPercent: Math.min(100, Math.round((xp / needed) * 100)),
  };
}

/**
 * Computes active streak (consecutive calendar days with >= 1 completed habit or a Streak Shield)
 * and best streak from a set of YYYY-MM-DD local date keys.
 */
export function computeActiveStreaks(
  activeDateKeys: Iterable<string>,
  todayKey: string = getLocalDateKey()
): { currentStreak: number; bestStreak: number } {
  const uniqueSet = new Set<string>();
  for (const key of activeDateKeys) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      uniqueSet.add(key);
    }
  }
  if (uniqueSet.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const sorted = Array.from(uniqueSet).sort();

  const dayNumber = (dateKey: string): number => {
    const d = parseLocalDateKey(dateKey);
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / (1000 * 60 * 60 * 24));
  };

  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (dayNumber(sorted[i]) - dayNumber(sorted[i - 1]) === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak: start from today if active today, otherwise from yesterday so an in-progress day isn't zeroed
  const todayDate = parseLocalDateKey(todayKey);
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(todayDate.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterdayDate);

  let cursorDate: Date | null = null;
  if (uniqueSet.has(todayKey)) {
    cursorDate = todayDate;
  } else if (uniqueSet.has(yesterdayKey)) {
    cursorDate = yesterdayDate;
  }

  let currentStreak = 0;
  if (cursorDate) {
    const cursor = new Date(cursorDate);
    while (uniqueSet.has(getLocalDateKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  return { currentStreak, bestStreak: Math.max(bestStreak, currentStreak) };
}

function formatRolloverDateLabel(dateKey: string, lang: UserProfile['language']): string {
  const d = parseLocalDateKey(dateKey);
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  return d
    .toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    .replace(/\./g, '');
}

export function hasPerfectDayBonusForDate(ledger: LedgerEntry[], dateKey: string): boolean {
  return ledger.some(
    (entry) => entry.eventType === 'perfect_day' && (entry.effectiveDate ?? '') === dateKey
  );
}

/**
 * Evaluates whether the user has just reached 100% completion of all recurring/one-time habits
 * scheduled for `todayKey` and is eligible for an immediate Perfect Day Bonus payout.
 *
 * - Strictly ignores Epic Missions and habits scheduled for other days.
 * - Guards against double-payout using `hasPerfectDayBonusForDate(ledger, todayKey)`.
 */
export function evaluateInstantPerfectDayBonus(params: {
  profile: UserProfile;
  habits: Habit[];
  ledger: LedgerEntry[];
  todayKey?: string;
  timestampLabel: string;
}): {
  awarded: boolean;
  bonusCoins: number;
  bonusPercent: number;
  profile: UserProfile;
  ledgerEntry?: LedgerEntry;
} {
  const { profile, habits, ledger, todayKey = getLocalDateKey(), timestampLabel } = params;

  if (hasPerfectDayBonusForDate(ledger, todayKey)) {
    return {
      awarded: false,
      bonusCoins: 0,
      bonusPercent: getPerfectDayBonusPercent(profile.level),
      profile,
    };
  }

  const scheduledToday = habits.filter(
    (h) =>
      h.type === 'recurring' &&
      !isOneTimeHabitRetired(h, todayKey) &&
      isHabitScheduledOnDate(h, todayKey)
  );

  if (scheduledToday.length === 0 || !scheduledToday.every((h) => h.isCompletedToday)) {
    return {
      awarded: false,
      bonusCoins: 0,
      bonusPercent: getPerfectDayBonusPercent(profile.level),
      profile,
    };
  }

  const dayEarnedCoins = scheduledToday.reduce((sum, h) => sum + Math.max(0, h.rewardCoins), 0);
  const bonusPercent = getPerfectDayBonusPercent(profile.level);
  const bonusCoins = Math.max(1, Math.round((dayEarnedCoins * bonusPercent) / 100));
  const shortDate = formatRolloverDateLabel(todayKey, profile.language);

  const label =
    profile.language === 'en'
      ? `Perfect Day Bonus (+${bonusPercent}%) • ${shortDate}`
      : profile.language === 'es'
        ? `Bono Día Perfecto (+${bonusPercent}%) • ${shortDate}`
        : `Bônus de Dia Perfeito (+${bonusPercent}%) • ${shortDate}`;

  const ledgerEntry: LedgerEntry = {
    id: makeUuid(),
    label,
    timestampLabel,
    effectiveDate: todayKey,
    amount: bonusCoins,
    eventType: 'perfect_day',
  };

  const nextStreak = Math.max(1, profile.currentStreak);
  const updatedProfile: UserProfile = {
    ...profile,
    coins: profile.coins + bonusCoins,
    currentStreak: nextStreak,
    bestStreak: Math.max(profile.bestStreak, nextStreak),
    perfectDaysCount: profile.perfectDaysCount + 1,
    perfectDayBonusPercent: bonusPercent,
  };

  return {
    awarded: true,
    bonusCoins,
    bonusPercent,
    profile: updatedProfile,
    ledgerEntry,
  };
}

/**
 * Evaluates Daily Rollover for a completed calendar day:
 * - Active Streak counts consecutive days with >= 1 scheduled habit completed (or Streak Shield).
 * - Perfect Day Bonus & Perfect Days count strictly require 100% of scheduled habits completed.
 * - Missed habits with 0 shields deduct penalty_coins (floor at 0), attributed to `effectiveDate = evaluatedDateKey`.
 */
export function evaluateDailyRollover(params: {
  profile: UserProfile;
  habits: Habit[];
  evaluatedDateKey: string;
  evaluatedWeekdayIndex?: number; // 0=Mon..6=Sun; if omitted evaluates all recurring habits
  newDateKey: string;
  alreadyClaimedPerfectDay?: boolean;
}): {
  profile: UserProfile;
  habits: Habit[];
  newLedgerEntries: LedgerEntry[];
  summary: RolloverSummary;
  heatmapLevel: number;
} {
  const {
    profile,
    habits,
    evaluatedDateKey,
    evaluatedWeekdayIndex,
    newDateKey,
    alreadyClaimedPerfectDay = false,
  } = params;

  const recurringHabits = habits.filter((h) => h.type === 'recurring');
  const scheduledHabits =
    evaluatedDateKey && /^\d{4}-\d{2}-\d{2}$/.test(evaluatedDateKey)
      ? recurringHabits.filter((h) => isHabitScheduledOnDate(h, evaluatedDateKey))
      : evaluatedWeekdayIndex !== undefined
        ? recurringHabits.filter(
            (h) => h.recurrenceDays.length === 0 || h.recurrenceDays.includes(evaluatedWeekdayIndex)
          )
        : recurringHabits;

  const completedHabits = scheduledHabits.filter((h) => h.isCompletedToday);
  const missedHabits = scheduledHabits.filter((h) => !h.isCompletedToday);

  const resetHabits = habits.map((h) =>
    h.type === 'recurring'
      ? {
          ...h,
          currentValue: 0,
          isCompletedToday: false,
          xpAwardedToday: false,
          timerElapsedSeconds: 0,
        }
      : h
  );

  // Rest day (no habits scheduled)
  if (scheduledHabits.length === 0) {
    return {
      profile: { ...profile, lastRolloverDate: newDateKey },
      habits: resetHabits,
      newLedgerEntries: [],
      heatmapLevel: 1,
      summary: {
        dateEvaluated: evaluatedDateKey,
        outcome: 'rest_day',
        completedCount: 0,
        scheduledCount: 0,
        missedHabits: [],
        perfectDayBonusCoins: 0,
        totalPenaltyCoins: 0,
        shieldConsumed: false,
        newStreak: profile.currentStreak,
        shieldsRemaining: profile.streakShields,
      },
    };
  }

  const shortEvaluatedDate = formatRolloverDateLabel(evaluatedDateKey, profile.language);
  const timestampLabel = `${shortEvaluatedDate}, 23:59`;

  // CASE 1: Perfect Day! (100% of scheduled habits completed)
  if (missedHabits.length === 0) {
    const dayEarnedCoins = completedHabits.reduce((sum, h) => sum + h.rewardCoins, 0);
    const bonusPercent = getPerfectDayBonusPercent(profile.level);
    const bonusCoins = Math.max(1, Math.round((dayEarnedCoins * bonusPercent) / 100));
    const nextStreak = Math.max(1, profile.currentStreak);

    // If the user already claimed the instant Perfect Day Bonus during the day,
    // advance the rollover date without double-paying coins or double-counting perfectDaysCount.
    if (alreadyClaimedPerfectDay) {
      const updatedProfile: UserProfile = {
        ...profile,
        currentStreak: nextStreak,
        bestStreak: Math.max(profile.bestStreak, nextStreak),
        perfectDayBonusPercent: bonusPercent,
        lastRolloverDate: newDateKey,
      };

      return {
        profile: updatedProfile,
        habits: resetHabits,
        newLedgerEntries: [],
        heatmapLevel: 3,
        summary: {
          dateEvaluated: evaluatedDateKey,
          outcome: 'perfect_day',
          completedCount: completedHabits.length,
          scheduledCount: scheduledHabits.length,
          missedHabits: [],
          perfectDayBonusCoins: bonusCoins,
          totalPenaltyCoins: 0,
          shieldConsumed: false,
          newStreak: nextStreak,
          shieldsRemaining: updatedProfile.streakShields,
        },
      };
    }

    const updatedProfile: UserProfile = {
      ...profile,
      coins: profile.coins + bonusCoins,
      currentStreak: nextStreak,
      bestStreak: Math.max(profile.bestStreak, nextStreak),
      perfectDaysCount: profile.perfectDaysCount + 1,
      perfectDayBonusPercent: bonusPercent,
      lastRolloverDate: newDateKey,
    };

    const perfectLabel =
      profile.language === 'en'
        ? `Perfect Day Bonus (+${bonusPercent}%) • ${shortEvaluatedDate}`
        : profile.language === 'es'
          ? `Bono Día Perfecto (+${bonusPercent}%) • ${shortEvaluatedDate}`
          : `Bônus de Dia Perfeito (+${bonusPercent}%) • ${shortEvaluatedDate}`;

    const ledgerEntry: LedgerEntry = {
      id: makeUuid(),
      label: perfectLabel,
      timestampLabel,
      effectiveDate: evaluatedDateKey,
      amount: bonusCoins,
      eventType: 'perfect_day',
    };

    return {
      profile: updatedProfile,
      habits: resetHabits,
      newLedgerEntries: [ledgerEntry],
      heatmapLevel: 3,
      summary: {
        dateEvaluated: evaluatedDateKey,
        outcome: 'perfect_day',
        completedCount: completedHabits.length,
        scheduledCount: scheduledHabits.length,
        missedHabits: [],
        perfectDayBonusCoins: bonusCoins,
        totalPenaltyCoins: 0,
        shieldConsumed: false,
        newStreak: nextStreak,
        shieldsRemaining: updatedProfile.streakShields,
      },
    };
  }

  // CASE 2: Missed habits, but Streak Shield protects the user!
  if (profile.streakShields > 0) {
    const updatedProfile: UserProfile = {
      ...profile,
      streakShields: profile.streakShields - 1,
      lastRolloverDate: newDateKey,
    };

    const shieldLabel =
      profile.language === 'en'
        ? `Streak Shield used (${shortEvaluatedDate} rollover • ${missedHabits.length} missed)`
        : profile.language === 'es'
          ? `Escudo de Racha usado (cierre de ${shortEvaluatedDate} • ${missedHabits.length} pendiente${missedHabits.length > 1 ? 's' : ''})`
          : `Escudo de Sequência usado (fechamento de ${shortEvaluatedDate} • ${missedHabits.length} pendente${missedHabits.length > 1 ? 's' : ''})`;

    const ledgerEntry: LedgerEntry = {
      id: makeUuid(),
      label: shieldLabel,
      timestampLabel,
      effectiveDate: evaluatedDateKey,
      amount: 0,
      eventType: 'shield_used',
    };

    const completionRatio = completedHabits.length / scheduledHabits.length;

    return {
      profile: updatedProfile,
      habits: resetHabits,
      newLedgerEntries: [ledgerEntry],
      heatmapLevel: completionRatio >= 0.5 ? 2 : 1,
      summary: {
        dateEvaluated: evaluatedDateKey,
        outcome: 'shield_used',
        completedCount: completedHabits.length,
        scheduledCount: scheduledHabits.length,
        missedHabits: missedHabits.map((h) => ({ title: h.title, penaltyCoins: h.penaltyCoins })),
        perfectDayBonusCoins: 0,
        totalPenaltyCoins: 0,
        shieldConsumed: true,
        newStreak: updatedProfile.currentStreak,
        shieldsRemaining: updatedProfile.streakShields,
      },
    };
  }

  // CASE 3: Missed habits with 0 Streak Shields -> apply coin penalties (floor at 0).
  // Active Streak is preserved if >= 1 habit was completed on the day; only resets to 0 on 0 completed habits.
  const rawPenaltyTotal = missedHabits.reduce((sum, h) => sum + Math.max(0, h.penaltyCoins), 0);
  const actualDeducted = Math.min(profile.coins, rawPenaltyTotal);
  const nextStreak = completedHabits.length > 0 ? Math.max(1, profile.currentStreak) : 0;

  const updatedProfile: UserProfile = {
    ...profile,
    coins: Math.max(0, profile.coins - rawPenaltyTotal),
    currentStreak: nextStreak,
    bestStreak: Math.max(profile.bestStreak, nextStreak),
    lastRolloverDate: newDateKey,
  };

  const penaltyPrefix =
    profile.language === 'en'
      ? `Penalty (${shortEvaluatedDate} rollover)`
      : profile.language === 'es'
        ? `Penalización (cierre de ${shortEvaluatedDate})`
        : `Penalidade (fechamento de ${shortEvaluatedDate})`;

  const penaltyEntries: LedgerEntry[] = missedHabits
    .filter((h) => h.penaltyCoins > 0)
    .map((h) => ({
      id: makeUuid(),
      label: `${penaltyPrefix} • ${h.title}`,
      timestampLabel,
      effectiveDate: evaluatedDateKey,
      amount: -h.penaltyCoins,
      eventType: 'penalty' as const,
    }));

  const completionRatio = completedHabits.length / scheduledHabits.length;

  return {
    profile: updatedProfile,
    habits: resetHabits,
    newLedgerEntries: penaltyEntries,
    heatmapLevel: completionRatio >= 0.5 ? 1 : 0,
    summary: {
      dateEvaluated: evaluatedDateKey,
      outcome: 'penalties_applied',
      completedCount: completedHabits.length,
      scheduledCount: scheduledHabits.length,
      missedHabits: missedHabits.map((h) => ({ title: h.title, penaltyCoins: h.penaltyCoins })),
      perfectDayBonusCoins: 0,
      totalPenaltyCoins: actualDeducted,
      shieldConsumed: false,
      newStreak: nextStreak,
      shieldsRemaining: 0,
    },
  };
}

/**
 * Reward cooldown & one-time availability checker.
 */
export function getRewardCooldownStatus(
  reward: Reward,
  now: Date = new Date()
): {
  canPurchase: boolean;
  reason: 'available' | 'one_time_claimed' | 'weekly_limit_reached';
  usedThisWeek: number;
} {
  const timestamps = reward.purchaseTimestamps ?? [];

  if (!reward.isRecurring && timestamps.length > 0) {
    return {
      canPurchase: false,
      reason: 'one_time_claimed',
      usedThisWeek: timestamps.length,
    };
  }

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();
  const usedThisWeek = timestamps.filter((iso) => {
    const t = Date.parse(iso);
    return !Number.isNaN(t) && nowMs - t <= sevenDaysMs;
  }).length;

  if (reward.weeklyLimit !== null && usedThisWeek >= reward.weeklyLimit) {
    return {
      canPurchase: false,
      reason: 'weekly_limit_reached',
      usedThisWeek,
    };
  }

  return {
    canPurchase: true,
    reason: 'available',
    usedThisWeek,
  };
}

/**
 * Computes remaining days for a voucher from its ISO `expiresAt` date.
 */
export function computeVoucherDaysLeft(voucher: AvailableVoucher, now: Date = new Date()): number {
  const expiresMs = Date.parse(voucher.expiresAt);
  if (Number.isNaN(expiresMs)) return voucher.expiresInDays;
  const diffMs = expiresMs - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Calculates XP reward for a habit based on difficulty.
 */
export function getHabitXpForDifficulty(difficulty: Habit['difficulty']): number {
  switch (difficulty) {
    case 'easy':
      return 20;
    case 'medium':
      return 35;
    case 'hard':
      return 55;
    case 'epic':
      return 85;
  }
}
