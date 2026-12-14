import { supabase } from '../lib/supabase';
import { normalizeAvatarConfig } from '../components/avatar/UserAvatar';
import { DEFAULT_HABIT_ICON_SLUG } from './habitIcons';
import {
  computeActiveStreaks,
  computeVoucherDaysLeft,
  getLocalDateKey,
  getNextFreeShieldLevel,
  getPerfectDayBonusPercent,
  xpRequiredForLevel,
} from '../engine/gamificationEngine';
import { formatTimeDisplay } from '../engine/scheduleEngine';
import type {
  AttributeKey,
  AttributeStat,
  AvailableVoucher,
  Difficulty,
  Habit,
  HabitLogRecord,
  HabitStep,
  HistoryVoucher,
  Language,
  LedgerEntry,
  NotificationPrefs,
  Rarity,
  Reward,
  RewardIconKey,
  UserProfile,
} from '../types/orbit';

export interface HydratedOrbitData {
  profile: UserProfile;
  habits: Habit[];
  rolloverHabits?: Habit[];
  habitLogs: HabitLogRecord[];
  rewards: Reward[];
  availableVouchers: AvailableVoucher[];
  historyVouchers: HistoryVoucher[];
  ledger: LedgerEntry[];
  heatmapCells: number[];
}

const DEFAULT_ATTRIBUTES: Record<AttributeKey, AttributeStat> = {
  vitality: { key: 'vitality', level: 1, progressPercent: 0, xp: 0 },
  intellect: { key: 'intellect', level: 1, progressPercent: 0, xp: 0 },
  order: { key: 'order', level: 1, progressPercent: 0, xp: 0 },
  creation: { key: 'creation', level: 1, progressPercent: 0, xp: 0 },
};

const DEFAULT_NOTIFS: NotificationPrefs = {
  habitReminders: true,
  streakRiskAlert: true,
  perfectDaySummary: false,
};

function formatDateBadge(iso: string, lang: Language): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short' }).replace('.', '');
}

function formatLedgerTimestamp(iso: string, lang: Language): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = getLocalDateKey();
  const dateKey = getLocalDateKey(d);
  const raw24 = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const timeStr = formatTimeDisplay(raw24, lang);
  if (dateKey === today) {
    const prefix = lang === 'en' ? 'Today' : lang === 'es' ? 'Hoy' : 'Hoje';
    return `${prefix}, ${timeStr}`;
  }
  return `${formatDateBadge(iso, lang)}, ${timeStr}`;
}

function buildHeatmapFromLogs(
  logs: { log_date: string; is_completed: boolean }[],
  recurringCount: number
): number[] {
  const countsByDate = new Map<string, number>();
  for (const log of logs) {
    if (log.is_completed) {
      countsByDate.set(log.log_date, (countsByDate.get(log.log_date) ?? 0) + 1);
    }
  }

  const cells: number[] = [];
  const today = new Date();
  const denom = Math.max(1, recurringCount);

  for (let offset = 59; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = getLocalDateKey(d);
    const done = countsByDate.get(key) ?? 0;
    if (done === 0) cells.push(0);
    else if (done >= denom) cells.push(3);
    else if (done / denom >= 0.5) cells.push(2);
    else cells.push(1);
  }
  return cells;
}

export async function fetchUserOrbitState(
  userId: string,
  userEmail: string,
  linkedProviders: { google: boolean; facebook: boolean; apple: boolean }
): Promise<HydratedOrbitData | null> {
  if (!supabase) return null;

  const todayKey = getLocalDateKey();
  const lookbackDate = new Date();
  lookbackDate.setDate(lookbackDate.getDate() - 180);
  const lookbackKey = getLocalDateKey(lookbackDate);

  const [
    profileRes,
    habitsRes,
    stepsRes,
    logsRes,
    rewardsRes,
    vouchersRes,
    ledgerRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('created_at', { ascending: false }),
    supabase
      .from('habit_steps')
      .select('*')
      .eq('user_id', userId)
      .order('step_order', { ascending: true }),
    supabase
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('log_date', lookbackKey)
      .order('log_date', { ascending: false }),
    supabase
      .from('rewards')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('cost_coins', { ascending: true }),
    supabase
      .from('vouchers')
      .select('*')
      .eq('user_id', userId)
      .order('purchased_at', { ascending: false }),
    supabase
      .from('coin_ledger')
      .select('*')
      .eq('user_id', userId)
      .order('effective_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(250),
  ]);

  // Ensure profile row exists if trigger hadn't fired yet
  let rawProfile = profileRes.data;
  if (!rawProfile) {
    const fallbackName = userEmail.split('@')[0] || 'Explorador';
    const { data: created } = await supabase
      .from('profiles')
      .upsert({ id: userId, display_name: fallbackName })
      .select('*')
      .single();
    rawProfile = created;
  }

  const lang: Language =
    rawProfile?.language === 'en' || rawProfile?.language === 'es' ? rawProfile.language : 'pt-BR';
  const level = Math.max(1, Number(rawProfile?.level ?? 1));

  const profile: UserProfile = {
    displayName: rawProfile?.display_name ?? 'Explorador',
    age: Number(rawProfile?.age ?? 24),
    email: userEmail,
    language: lang,
    coins: Math.max(0, Number(rawProfile?.coins ?? 0)),
    xp: Math.max(0, Number(rawProfile?.xp ?? 0)),
    xpForNextLevel: xpRequiredForLevel(level),
    level,
    streakShields: Math.max(0, Number(rawProfile?.streak_shields ?? 2)),
    currentStreak: Math.max(0, Number(rawProfile?.current_streak ?? 0)),
    bestStreak: Math.max(0, Number(rawProfile?.best_streak ?? 0)),
    perfectDaysCount: Math.max(0, Number(rawProfile?.perfect_days_count ?? 0)),
    perfectDayBonusPercent: getPerfectDayBonusPercent(level),
    nextFreeShieldLevel: getNextFreeShieldLevel(level),
    lastRolloverDate: rawProfile?.last_rollover_date ?? todayKey,
    onboardingCompleted: Boolean(rawProfile?.onboarding_completed ?? false),
    avatar: normalizeAvatarConfig(rawProfile?.avatar_config),
    attributes: { ...DEFAULT_ATTRIBUTES, ...(rawProfile?.attribute_xp ?? {}) },
    connectedProviders: linkedProviders,
    notificationPrefs: { ...DEFAULT_NOTIFS, ...(rawProfile?.notification_prefs ?? {}) },
  };

  const stepsByHabit = new Map<string, HabitStep[]>();
  for (const row of stepsRes.data ?? []) {
    const list = stepsByHabit.get(row.habit_id) ?? [];
    list.push({
      id: row.id,
      title: row.title,
      isCompleted: Boolean(row.is_completed),
      rewardCoins: Number(row.reward_coins ?? 0),
      xpAwarded: Boolean(row.is_completed),
    });
    stepsByHabit.set(row.habit_id, list);
  }

  const allLogs = logsRes.data ?? [];
  const todayLogsByHabit = new Map<string, { progress_value: number; is_completed: boolean }>();
  const rolloverLogsByHabit = new Map<string, { progress_value: number; is_completed: boolean }>();
  const totalHoursByHabit = new Map<string, number>();
  const needsRollover = Boolean(profile.lastRolloverDate && profile.lastRolloverDate < todayKey);

  for (const log of allLogs) {
    if (log.log_date === todayKey) {
      todayLogsByHabit.set(log.habit_id, {
        progress_value: Number(log.progress_value ?? 0),
        is_completed: Boolean(log.is_completed),
      });
    }
    if (needsRollover && log.log_date === profile.lastRolloverDate) {
      rolloverLogsByHabit.set(log.habit_id, {
        progress_value: Number(log.progress_value ?? 0),
        is_completed: Boolean(log.is_completed),
      });
    }
    totalHoursByHabit.set(
      log.habit_id,
      (totalHoursByHabit.get(log.habit_id) ?? 0) + Number(log.progress_value ?? 0)
    );
  }

  const rawHabits = habitsRes.data ?? [];

  const mapHabitRow = (
    row: (typeof rawHabits)[number],
    logsMap: Map<string, { progress_value: number; is_completed: boolean }>
  ): Habit => {
    const isEpic = row.type === 'epic';
    const steps = stepsByHabit.get(row.id) ?? [];
    const dayLog = logsMap.get(row.id);

    let currentValue = 0;
    let isCompletedToday = false;

    if (isEpic) {
      if (row.completion_mode === 'hours') {
        currentValue = Math.round((totalHoursByHabit.get(row.id) ?? 0) * 10) / 10;
        isCompletedToday = currentValue >= Number(row.target_value ?? 1);
      } else {
        currentValue = steps.filter((s) => s.isCompleted).length;
        isCompletedToday = steps.length > 0 && currentValue === steps.length;
      }
    } else {
      currentValue = dayLog?.progress_value ?? 0;
      isCompletedToday = dayLog?.is_completed ?? false;
    }

    return {
      id: row.id,
      title: row.title,
      iconSlug: row.icon_slug ?? DEFAULT_HABIT_ICON_SLUG,
      type: row.type,
      attribute: row.attribute as AttributeKey,
      completionMode: row.completion_mode,
      targetValue: Number(row.target_value ?? 1),
      currentValue,
      unit: row.unit ?? undefined,
      recurrenceDays: Array.isArray(row.recurrence_days) ? row.recurrence_days : [],
      reminderTime: row.reminder_time ? String(row.reminder_time).slice(0, 5) : undefined,
      schedule: row.schedule_config ?? undefined,
      completedOnceAt: row.completed_once_at ?? null,
      difficulty: (row.difficulty ?? 'medium') as Difficulty,
      rewardCoins: Number(row.reward_coins ?? 10),
      penaltyCoins: Number(row.penalty_coins ?? 0),
      completionBonusCoins: Number(row.completion_bonus_coins ?? 0),
      completionBonusClaimed: Boolean(row.completion_bonus_claimed ?? false),
      isCompletedToday,
      xpAwardedToday: isCompletedToday,
      steps: isEpic && row.completion_mode !== 'hours' ? steps : undefined,
      createdAt: row.created_at ? getLocalDateKey(new Date(row.created_at)) : undefined,
    };
  };

  const habits: Habit[] = rawHabits.map((row) => mapHabitRow(row, todayLogsByHabit));

  // Snapshot of habits as of `profile.lastRolloverDate` so automatic rollover evaluates
  // the actual logs from that day instead of today's empty logs.
  const rolloverHabits: Habit[] | undefined = needsRollover
    ? rawHabits
        .filter((row) => {
          if (!row.created_at) return true;
          const createdDate = new Date(row.created_at);
          if (Number.isNaN(createdDate.getTime())) return true;
          return getLocalDateKey(createdDate) <= profile.lastRolloverDate;
        })
        .map((row) => mapHabitRow(row, rolloverLogsByHabit))
    : undefined;

  // Reconstruct vouchers & reward purchase timestamps
  const rawVouchers = vouchersRes.data ?? [];
  const purchaseTimestampsByReward = new Map<string, string[]>();
  const availableVouchers: AvailableVoucher[] = [];
  const historyMap = new Map<string, HistoryVoucher>();

  for (const v of rawVouchers) {
    if (v.reward_id && v.purchased_at) {
      const list = purchaseTimestampsByReward.get(v.reward_id) ?? [];
      list.push(v.purchased_at);
      purchaseTimestampsByReward.set(v.reward_id, list);
    }

    if (v.status === 'available') {
      const item: AvailableVoucher = {
        id: v.id,
        rewardId: v.reward_id ?? '',
        title: v.reward_title,
        iconKey: (v.reward_icon_key ?? 'milkshake') as RewardIconKey,
        expiresInDays: 15,
        purchasedAt: v.purchased_at,
        expiresAt: v.expires_at,
      };
      item.expiresInDays = computeVoucherDaysLeft(item);
      availableVouchers.push(item);
    } else if (v.status === 'used') {
      const key = v.reward_title;
      const usedAt = v.used_at ?? v.purchased_at;
      const existing = historyMap.get(key);
      if (existing) {
        existing.redeemedCount += 1;
        if (usedAt > existing.lastUsedAt) {
          existing.lastUsedAt = usedAt;
          existing.lastUsedLabel = formatDateBadge(usedAt, lang);
        }
      } else {
        historyMap.set(key, {
          id: v.id,
          rewardId: v.reward_id ?? '',
          title: v.reward_title,
          iconKey: (v.reward_icon_key ?? 'milkshake') as RewardIconKey,
          lastUsedAt: usedAt,
          lastUsedLabel: formatDateBadge(usedAt, lang),
          redeemedCount: 1,
        });
      }
    }
  }

  const historyVouchers = Array.from(historyMap.values()).sort((a, b) =>
    b.lastUsedAt.localeCompare(a.lastUsedAt)
  );

  const rewards: Reward[] = (rewardsRes.data ?? [])
    .map((row) => ({
      id: row.id,
      title: row.title,
      iconKey: (row.icon_key ?? 'gift_box') as RewardIconKey,
      costCoins: Number(row.cost_coins ?? 100),
      rarity: (row.rarity ?? 'common') as Rarity,
      isPinned: Boolean(row.is_pinned),
      isRecurring: Boolean(row.is_recurring ?? true),
      weeklyLimit: row.weekly_limit === null ? null : Number(row.weekly_limit),
      voucherExpiryDays: Number(row.voucher_expiry_days ?? 15),
      purchaseTimestamps: purchaseTimestampsByReward.get(row.id) ?? [],
      systemItemType: (row.system_item_type ?? null) as Reward['systemItemType'],
    }))
    .sort((a, b) => {
      const aSys = a.systemItemType === 'streak_shield' ? 0 : 1;
      const bSys = b.systemItemType === 'streak_shield' ? 0 : 1;
      if (aSys !== bSys) return aSys - bSys;
      return a.costCoins - b.costCoins || a.title.localeCompare(b.title);
    });

  const ledger: LedgerEntry[] = (ledgerRes.data ?? []).map((row) => ({
    id: row.id,
    label: row.label,
    timestampLabel: formatLedgerTimestamp(row.created_at, lang),
    effectiveDate: row.effective_date ?? getLocalDateKey(new Date(row.created_at)),
    amount: Number(row.amount ?? 0),
    eventType: row.event_type,
  }));

  // Reconcile active streak & best streak from habit_logs (>=1 habit completed) + shield_used dates
  const activeDatesForStreak = new Set<string>();
  for (const log of allLogs) {
    if (log.is_completed && log.log_date) {
      activeDatesForStreak.add(String(log.log_date));
    }
  }
  for (const entry of ledger) {
    if (entry.eventType === 'shield_used' && entry.effectiveDate) {
      activeDatesForStreak.add(entry.effectiveDate);
    }
  }
  const computedStreaks = computeActiveStreaks(activeDatesForStreak, todayKey);
  profile.currentStreak = computedStreaks.currentStreak;
  profile.bestStreak = Math.max(profile.bestStreak, computedStreaks.bestStreak);

  const recurringCount = habits.filter((h) => h.type === 'recurring').length;
  const heatmapCells = buildHeatmapFromLogs(allLogs, recurringCount);

  const habitLogs: HabitLogRecord[] = allLogs.map((row) => ({
    id: row.id ?? `${row.habit_id}-${row.log_date}`,
    habitId: row.habit_id,
    logDate: String(row.log_date),
    progressValue: Number(row.progress_value ?? 0),
    isCompleted: Boolean(row.is_completed),
    completedAt: row.completed_at ?? null,
  }));

  return {
    profile,
    habits,
    rolloverHabits,
    habitLogs,
    rewards,
    availableVouchers,
    historyVouchers,
    ledger,
    heatmapCells,
  };
}

export async function syncProfileToCloud(userId: string, profile: UserProfile): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('profiles')
    .update({
      display_name: profile.displayName,
      age: profile.age,
      avatar_config: profile.avatar,
      language: profile.language,
      coins: profile.coins,
      xp: profile.xp,
      level: profile.level,
      streak_shields: profile.streakShields,
      current_streak: profile.currentStreak,
      best_streak: profile.bestStreak,
      perfect_days_count: profile.perfectDaysCount,
      last_rollover_date: profile.lastRolloverDate,
      attribute_xp: profile.attributes,
      notification_prefs: profile.notificationPrefs,
      onboarding_completed: profile.onboardingCompleted ?? true,
    })
    .eq('id', userId);
}

export async function insertHabitInCloud(userId: string, habit: Habit): Promise<void> {
  if (!supabase) return;
  const basePayload = {
    id: habit.id,
    user_id: userId,
    title: habit.title,
    type: habit.type,
    attribute: habit.attribute,
    completion_mode: habit.completionMode,
    target_value: habit.targetValue,
    unit: habit.unit ?? null,
    recurrence_days: habit.recurrenceDays,
    reminder_time: habit.reminderTime ?? null,
    difficulty: habit.difficulty,
    reward_coins: habit.rewardCoins,
    penalty_coins: habit.penaltyCoins,
    completion_bonus_coins: habit.completionBonusCoins ?? 0,
    completion_bonus_claimed: habit.completionBonusClaimed ?? false,
  };

  let { error } = await supabase.from('habits').insert({
    ...basePayload,
    icon_slug: habit.iconSlug ?? DEFAULT_HABIT_ICON_SLUG,
    schedule_config: habit.schedule ?? null,
    completed_once_at: habit.completedOnceAt ?? null,
  });

  // Graceful fallback if 003/005 migrations haven't added optional columns yet
  if (error && /icon_slug|schedule_config|completed_once_at/i.test(error.message)) {
    const retry = await supabase.from('habits').insert({
      ...basePayload,
      ...(/icon_slug/i.test(error.message)
        ? {}
        : { icon_slug: habit.iconSlug ?? DEFAULT_HABIT_ICON_SLUG }),
    });
    error = retry.error;
  }

  if (!error && habit.steps && habit.steps.length > 0) {
    await supabase.from('habit_steps').insert(
      habit.steps.map((step, index) => ({
        id: step.id,
        habit_id: habit.id,
        user_id: userId,
        title: step.title,
        step_order: index,
        reward_coins: step.rewardCoins,
        is_completed: step.isCompleted,
      }))
    );
  }
}

export async function updateHabitInCloud(userId: string, habit: Habit): Promise<void> {
  if (!supabase) return;

  const basePayload = {
    title: habit.title,
    type: habit.type,
    attribute: habit.attribute,
    completion_mode: habit.completionMode,
    target_value: habit.targetValue,
    unit: habit.unit ?? null,
    recurrence_days: habit.recurrenceDays,
    reminder_time: habit.reminderTime ?? null,
    difficulty: habit.difficulty,
    reward_coins: habit.rewardCoins,
    penalty_coins: habit.penaltyCoins,
    completion_bonus_coins: habit.completionBonusCoins ?? 0,
  };

  let { error } = await supabase
    .from('habits')
    .update({
      ...basePayload,
      icon_slug: habit.iconSlug ?? DEFAULT_HABIT_ICON_SLUG,
      schedule_config: habit.schedule ?? null,
      completed_once_at: habit.completedOnceAt ?? null,
    })
    .eq('id', habit.id)
    .eq('user_id', userId);

  if (error && /icon_slug|schedule_config|completed_once_at/i.test(error.message)) {
    const retry = await supabase
      .from('habits')
      .update({
        ...basePayload,
        ...(/icon_slug/i.test(error.message)
          ? {}
          : { icon_slug: habit.iconSlug ?? DEFAULT_HABIT_ICON_SLUG }),
      })
      .eq('id', habit.id)
      .eq('user_id', userId);
    error = retry.error;
  }

  if (!error && habit.type === 'epic' && habit.steps) {
    await supabase
      .from('habit_steps')
      .delete()
      .eq('habit_id', habit.id)
      .eq('user_id', userId);

    if (habit.steps.length > 0) {
      await supabase.from('habit_steps').insert(
        habit.steps.map((step, index) => ({
          id: step.id,
          habit_id: habit.id,
          user_id: userId,
          title: step.title,
          step_order: index,
          reward_coins: step.rewardCoins,
          is_completed: step.isCompleted,
          completed_at: step.isCompleted ? new Date().toISOString() : null,
        }))
      );
    }
  }
}

export async function updateHabitCompletedOnceInCloud(
  userId: string,
  habitId: string,
  completedOnceAt: string | null
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('habits')
    .update({ completed_once_at: completedOnceAt })
    .eq('id', habitId)
    .eq('user_id', userId);
}

export async function archiveHabitInCloud(userId: string, habitId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('habits')
    .update({ is_archived: true })
    .eq('id', habitId)
    .eq('user_id', userId);
}

export async function upsertHabitLogInCloud(
  userId: string,
  habitId: string,
  progressValue: number,
  isCompleted: boolean,
  logDate: string = getLocalDateKey()
): Promise<void> {
  if (!supabase) return;
  await supabase.from('habit_logs').upsert(
    {
      habit_id: habitId,
      user_id: userId,
      log_date: logDate,
      progress_value: progressValue,
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    },
    { onConflict: 'habit_id,log_date' }
  );
}

export async function updateEpicStepInCloud(
  userId: string,
  habitId: string,
  stepId: string,
  isCompleted: boolean,
  bonusClaimed?: boolean
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('habit_steps')
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq('id', stepId)
    .eq('user_id', userId);

  if (bonusClaimed) {
    await supabase
      .from('habits')
      .update({ completion_bonus_claimed: true })
      .eq('id', habitId)
      .eq('user_id', userId);
  }
}

export async function insertRewardInCloud(userId: string, reward: Reward): Promise<void> {
  if (!supabase) return;
  if (reward.isPinned) {
    await supabase.from('rewards').update({ is_pinned: false }).eq('user_id', userId);
  }
  const basePayload = {
    id: reward.id,
    user_id: userId,
    title: reward.title,
    icon_key: reward.iconKey,
    cost_coins: reward.costCoins,
    rarity: reward.rarity,
    is_pinned: reward.isPinned,
    is_recurring: reward.isRecurring,
    weekly_limit: reward.weeklyLimit,
    voucher_expiry_days: reward.voucherExpiryDays,
  };
  const { error } = await supabase.from('rewards').insert({
    ...basePayload,
    system_item_type: reward.systemItemType ?? null,
  });
  if (error && /system_item_type/i.test(error.message)) {
    await supabase.from('rewards').insert(basePayload);
  }
}

export async function updateRewardInCloud(userId: string, reward: Reward): Promise<void> {
  if (!supabase) return;
  if (reward.isPinned) {
    await supabase
      .from('rewards')
      .update({ is_pinned: false })
      .eq('user_id', userId)
      .neq('id', reward.id);
  }
  await supabase
    .from('rewards')
    .update({
      title: reward.title,
      icon_key: reward.iconKey,
      cost_coins: reward.costCoins,
      rarity: reward.rarity,
      is_pinned: reward.isPinned,
      is_recurring: reward.isRecurring,
      weekly_limit: reward.weeklyLimit,
      voucher_expiry_days: reward.voucherExpiryDays,
    })
    .eq('id', reward.id)
    .eq('user_id', userId);
}

export async function archiveRewardInCloud(userId: string, rewardId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('rewards')
    .update({ is_active: false, is_pinned: false })
    .eq('id', rewardId)
    .eq('user_id', userId)
    .is('system_item_type', null);
}

export async function pinRewardInCloud(userId: string, rewardId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('rewards').update({ is_pinned: false }).eq('user_id', userId);
  await supabase
    .from('rewards')
    .update({ is_pinned: true })
    .eq('id', rewardId)
    .eq('user_id', userId);
}

export async function insertVoucherInCloud(
  userId: string,
  voucher: AvailableVoucher
): Promise<void> {
  if (!supabase) return;
  await supabase.from('vouchers').insert({
    id: voucher.id,
    reward_id: voucher.rewardId || null,
    user_id: userId,
    reward_title: voucher.title,
    reward_icon_key: voucher.iconKey,
    status: 'available',
    purchased_at: voucher.purchasedAt,
    expires_at: voucher.expiresAt,
  });
}

export async function markVoucherUsedInCloud(userId: string, voucherId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('vouchers')
    .update({ status: 'used', used_at: new Date().toISOString() })
    .eq('id', voucherId)
    .eq('user_id', userId);
}

export async function insertLedgerEntriesInCloud(
  userId: string,
  entries: LedgerEntry[]
): Promise<void> {
  if (!supabase || entries.length === 0) return;
  const { error } = await supabase.from('coin_ledger').insert(
    entries.map((entry) => ({
      id: entry.id,
      user_id: userId,
      amount: entry.amount,
      event_type: entry.eventType,
      label: entry.label,
      effective_date: entry.effectiveDate ?? getLocalDateKey(),
    }))
  );
  if (error && /effective_date/i.test(error.message)) {
    await supabase.from('coin_ledger').insert(
      entries.map((entry) => ({
        id: entry.id,
        user_id: userId,
        amount: entry.amount,
        event_type: entry.eventType,
        label: entry.label,
      }))
    );
  }
}
