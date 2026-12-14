import React, { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  HEATMAP_CELLS,
  INITIAL_AVAILABLE_VOUCHERS,
  INITIAL_HABITS,
  INITIAL_HABIT_LOGS,
  INITIAL_HISTORY_VOUCHERS,
  INITIAL_LEDGER,
  INITIAL_PROFILE,
  INITIAL_REWARDS,
} from '../data/mockData';
import { normalizeAvatarConfig } from '../components/avatar/UserAvatar';
import {
  applyPermanentXp,
  evaluateDailyRollover,
  evaluateInstantPerfectDayBonus,
  getHabitXpForDifficulty,
  getLocalDateKey,
  getOrbitWeekdayIndex,
  getRewardCooldownStatus,
  hasPerfectDayBonusForDate,
  parseLocalDateKey,
} from '../engine/gamificationEngine';
import { formatTimeDisplay } from '../engine/scheduleEngine';
import { useAuth } from './AuthContext';
import {
  archiveHabitInCloud,
  archiveRewardInCloud,
  fetchUserOrbitState,
  insertHabitInCloud,
  insertLedgerEntriesInCloud,
  insertRewardInCloud,
  insertVoucherInCloud,
  markVoucherUsedInCloud,
  pinRewardInCloud,
  syncProfileToCloud,
  updateEpicStepInCloud,
  updateHabitCompletedOnceInCloud,
  updateHabitInCloud,
  updateRewardInCloud,
  upsertHabitLogInCloud,
} from '../services/orbitRepository';
import type {
  AttributeKey,
  AvailableVoucher,
  AvatarConfig,
  Habit,
  HabitLogRecord,
  HistoryVoucher,
  Language,
  LedgerEntry,
  LevelUpCelebration,
  NotificationPrefs,
  Reward,
  RolloverSummary,
  UserProfile,
} from '../types/orbit';

const STORAGE_KEY = 'orbit_state_v2';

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

interface PersistedOrbitState {
  profile: UserProfile;
  habits: Habit[];
  habitLogs: HabitLogRecord[];
  rewards: Reward[];
  availableVouchers: AvailableVoucher[];
  historyVouchers: HistoryVoucher[];
  ledger: LedgerEntry[];
  heatmapCells: number[];
}

function upsertLocalHabitLog(
  logs: HabitLogRecord[],
  habitId: string,
  progressValue: number,
  isCompleted: boolean,
  logDate: string = getLocalDateKey()
): HabitLogRecord[] {
  const existingIdx = logs.findIndex((l) => l.habitId === habitId && l.logDate === logDate);
  const nextEntry: HabitLogRecord = {
    id: existingIdx >= 0 ? logs[existingIdx].id : makeUuid(),
    habitId,
    logDate,
    progressValue,
    isCompleted,
    completedAt: isCompleted ? new Date().toISOString() : null,
  };
  if (existingIdx >= 0) {
    const copy = [...logs];
    copy[existingIdx] = nextEntry;
    return copy;
  }
  return [nextEntry, ...logs];
}

function sortRewardsWithSystemFirst(rewards: Reward[]): Reward[] {
  return [...rewards].sort((a, b) => {
    const aSys = a.systemItemType === 'streak_shield' ? 0 : 1;
    const bSys = b.systemItemType === 'streak_shield' ? 0 : 1;
    if (aSys !== bSys) return aSys - bSys;
    return a.costCoins - b.costCoins || a.title.localeCompare(b.title);
  });
}

function ensureSystemShieldReward(rewards: Reward[]): Reward[] {
  const hasShield = rewards.some((r) => r.systemItemType === 'streak_shield');
  if (hasShield) return sortRewardsWithSystemFirst(rewards);
  const defaultShield = INITIAL_REWARDS.find((r) => r.systemItemType === 'streak_shield');
  if (!defaultShield) return sortRewardsWithSystemFirst(rewards);
  return sortRewardsWithSystemFirst([defaultShield, ...rewards]);
}

function loadLocalDemoState(defaultLang: Language): PersistedOrbitState {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedOrbitState>;
        if (parsed.profile && Array.isArray(parsed.habits) && Array.isArray(parsed.rewards)) {
          return {
            profile: {
              ...INITIAL_PROFILE,
              ...parsed.profile,
              avatar: normalizeAvatarConfig(parsed.profile.avatar),
              language: defaultLang,
            },
            habits: parsed.habits,
            habitLogs: Array.isArray(parsed.habitLogs) ? parsed.habitLogs : INITIAL_HABIT_LOGS,
            rewards: ensureSystemShieldReward(parsed.rewards),
            availableVouchers: parsed.availableVouchers ?? INITIAL_AVAILABLE_VOUCHERS,
            historyVouchers: parsed.historyVouchers ?? INITIAL_HISTORY_VOUCHERS,
            ledger: parsed.ledger ?? INITIAL_LEDGER,
            heatmapCells: parsed.heatmapCells ?? HEATMAP_CELLS,
          };
        }
      }
    } catch {
      // Fallback to seed on corrupted storage
    }
  }

  return {
    profile: { ...INITIAL_PROFILE, language: defaultLang },
    habits: INITIAL_HABITS,
    habitLogs: INITIAL_HABIT_LOGS,
    rewards: INITIAL_REWARDS,
    availableVouchers: INITIAL_AVAILABLE_VOUCHERS,
    historyVouchers: INITIAL_HISTORY_VOUCHERS,
    ledger: INITIAL_LEDGER,
    heatmapCells: HEATMAP_CELLS,
  };
}

function formatShortDate(date: Date, lang: Language): string {
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  return date
    .toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    .replace('.', '');
}

function formatPerfectDayToast(lang: Language, bonusCoins: number, bonusPercent: number): string {
  if (lang === 'en') {
    return `Perfect Day! +${bonusCoins} bonus coins (+${bonusPercent}%) earned!`;
  }
  if (lang === 'es') {
    return `¡Día Perfecto! ¡+${bonusCoins} monedas de bono (+${bonusPercent}%) ganadas!`;
  }
  return `Dia Perfeito! +${bonusCoins} moedas de bônus (+${bonusPercent}%) garantidas!`;
}
function formatTimeNow(lang: Language): string {
  const now = new Date();
  const prefix = lang === 'en' ? 'Today' : lang === 'es' ? 'Hoy' : 'Hoje';
  const raw24 = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return `${prefix}, ${formatTimeDisplay(raw24, lang)}`;
}

interface OrbitContextValue {
  profile: UserProfile;
  habits: Habit[];
  habitLogs: HabitLogRecord[];
  rewards: Reward[];
  availableVouchers: AvailableVoucher[];
  historyVouchers: HistoryVoucher[];
  ledger: LedgerEntry[];
  heatmapCells: number[];
  isHydratingCloud: boolean;
  toastMessage: string | null;
  rolloverSummary: RolloverSummary | null;
  levelUpCelebration: LevelUpCelebration | null;
  dismissRolloverSummary: () => void;
  dismissLevelUp: () => void;
  showToast: (msg: string) => void;
  setLanguage: (lang: Language) => void;
  toggleHabitCheck: (habitId: string) => void;
  incrementCounterHabit: (habitId: string) => void;
  decrementCounterHabit: (habitId: string) => void;
  updateTimerProgress: (habitId: string, elapsedSeconds: number) => void;
  completeTimerHabit: (habitId: string) => void;
  toggleEpicStep: (habitId: string, stepId: string) => void;
  logEpicHours: (habitId: string, hoursDelta: number) => void;
  addHabit: (habit: Omit<Habit, 'id'>) => void;
  updateHabit: (habitId: string, updates: Omit<Habit, 'id'>) => void;
  deleteHabit: (habitId: string) => void;
  addReward: (reward: Omit<Reward, 'id'>) => void;
  updateReward: (rewardId: string, updates: Omit<Reward, 'id' | 'purchaseTimestamps'>) => void;
  deleteReward: (rewardId: string) => void;
  pinReward: (rewardId: string) => void;
  purchaseReward: (rewardId: string) => {
    ok: boolean;
    reason?: string;
    grantedShield?: boolean;
    newShieldCount?: number;
  };
  redeemVoucher: (voucherId: string) => void;
  updateProfileOnboarding: (displayName: string, age: number, avatar: AvatarConfig) => void;
  toggleNotificationPref: (key: keyof NotificationPrefs) => void;
  toggleProviderConnection: (provider: 'google' | 'facebook' | 'apple') => void;
  simulateDayRollover: () => void;
  resetDemoData: () => void;
  exportMockDataJson: () => void;
  formatNumber: (n: number) => string;
}

const OrbitContext = createContext<OrbitContextValue | null>(null);

export const OrbitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { i18n } = useTranslation();
  const { user, isCloudMode, linkedProviders } = useAuth();
  const initialLang = (i18n.language as Language) || 'pt-BR';

  const [state, setState] = useState<PersistedOrbitState>(() => loadLocalDemoState(initialLang));
  const [isHydratingCloud, setIsHydratingCloud] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [rolloverSummary, setRolloverSummary] = useState<RolloverSummary | null>(null);
  const [levelUpCelebration, setLevelUpCelebration] = useState<LevelUpCelebration | null>(null);

  const cloudUserId = isCloudMode && user ? user.id : null;
  const hydratedUserRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Hydrate live state from Supabase Postgres when authenticated in Cloud Mode
  useEffect(() => {
    if (!cloudUserId || !user) {
      hydratedUserRef.current = null;
      return;
    }
    if (hydratedUserRef.current === cloudUserId) return;

    let cancelled = false;
    setIsHydratingCloud(true);

    fetchUserOrbitState(cloudUserId, user.email ?? '', linkedProviders)
      .then((hydrated) => {
        if (cancelled || !hydrated) return;
        hydratedUserRef.current = cloudUserId;

        // Apply saved user language immediately
        if (hydrated.profile.language && hydrated.profile.language !== i18n.language) {
          i18n.changeLanguage(hydrated.profile.language);
          localStorage.setItem('orbit_lang', hydrated.profile.language);
        }

        // Evaluate automatic Daily Rollover if last_rollover_date < today
        const todayKey = getLocalDateKey();
        if (hydrated.profile.lastRolloverDate && hydrated.profile.lastRolloverDate < todayKey) {
          const evaluatedDate = parseLocalDateKey(hydrated.profile.lastRolloverDate);
          const rolled = evaluateDailyRollover({
            profile: hydrated.profile,
            habits: hydrated.rolloverHabits ?? hydrated.habits,
            evaluatedDateKey: hydrated.profile.lastRolloverDate,
            evaluatedWeekdayIndex: getOrbitWeekdayIndex(evaluatedDate),
            newDateKey: todayKey,
            alreadyClaimedPerfectDay: hasPerfectDayBonusForDate(
              hydrated.ledger,
              hydrated.profile.lastRolloverDate
            ),
          });
          setState({
            ...hydrated,
            profile: rolled.profile,
            // Preserve today's freshly hydrated habits (0 for unstarted recurring habits,
            // or any progress already synced today from another device)
            habits: hydrated.habits,
            ledger: [...rolled.newLedgerEntries, ...hydrated.ledger],
            heatmapCells: hydrated.heatmapCells,
          });
          setRolloverSummary(rolled.summary);
          void syncProfileToCloud(cloudUserId, rolled.profile);
          void insertLedgerEntriesInCloud(cloudUserId, rolled.newLedgerEntries);
        } else {
          // Auto-reconcile instant Perfect Day Bonus if all today's scheduled habits are
          // already 100% done and the bonus has not been paid for today yet.
          const instant = evaluateInstantPerfectDayBonus({
            profile: hydrated.profile,
            habits: hydrated.habits,
            ledger: hydrated.ledger,
            todayKey,
            timestampLabel: formatTimeNow(hydrated.profile.language),
          });
          if (instant.awarded && instant.ledgerEntry) {
            setState({
              ...hydrated,
              profile: instant.profile,
              ledger: [instant.ledgerEntry, ...hydrated.ledger],
            });
            void syncProfileToCloud(cloudUserId, instant.profile);
            void insertLedgerEntriesInCloud(cloudUserId, [instant.ledgerEntry]);
            const msg = formatPerfectDayToast(
              instant.profile.language,
              instant.bonusCoins,
              instant.bonusPercent
            );
            window.setTimeout(() => showToast(msg), 250);
          } else {
            setState(hydrated);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsHydratingCloud(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cloudUserId, user, linkedProviders, i18n, showToast]);

  // Persist local demo state to localStorage when NOT in live cloud mode
  useEffect(() => {
    if (cloudUserId) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, cloudUserId]);

  // Automatic Daily Rollover Check on mount in Local Demo Mode
  useEffect(() => {
    if (isCloudMode) return;
    const todayKey = getLocalDateKey();
    if (state.profile.lastRolloverDate && state.profile.lastRolloverDate < todayKey) {
      const evaluatedDate = parseLocalDateKey(state.profile.lastRolloverDate);
      const result = evaluateDailyRollover({
        profile: state.profile,
        habits: state.habits,
        evaluatedDateKey: state.profile.lastRolloverDate,
        evaluatedWeekdayIndex: getOrbitWeekdayIndex(evaluatedDate),
        newDateKey: todayKey,
        alreadyClaimedPerfectDay: hasPerfectDayBonusForDate(
          state.ledger,
          state.profile.lastRolloverDate
        ),
      });

      setState((prev) => ({
        ...prev,
        profile: result.profile,
        habits: result.habits,
        ledger: [...result.newLedgerEntries, ...prev.ledger],
        heatmapCells: [...prev.heatmapCells.slice(1), result.heatmapLevel],
      }));
      setRolloverSummary(result.summary);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissRolloverSummary = useCallback(() => setRolloverSummary(null), []);
  const dismissLevelUp = useCallback(() => setLevelUpCelebration(null), []);

  const setLanguage = useCallback(
    (lang: Language) => {
      i18n.changeLanguage(lang);
      localStorage.setItem('orbit_lang', lang);
      setState((prev) => {
        const nextProfile = { ...prev.profile, language: lang };
        if (cloudUserId) void syncProfileToCloud(cloudUserId, nextProfile);
        return { ...prev, profile: nextProfile };
      });
    },
    [i18n, cloudUserId]
  );

  // Pure helper to apply coin delta + permanent XP + cloud sync
  const applyEconomyUpdate = useCallback(
    (
      prev: PersistedOrbitState,
      opts: {
        coinDelta: number;
        xpGain: number;
        attribute?: AttributeKey;
        ledgerLabel?: string;
        eventType?: LedgerEntry['eventType'];
      }
    ): { nextState: PersistedOrbitState; createdLedger?: LedgerEntry } => {
      const { coinDelta, xpGain, attribute, ledgerLabel, eventType } = opts;

      const withCoins: UserProfile = {
        ...prev.profile,
        coins: Math.max(0, prev.profile.coins + coinDelta),
      };

      const xpResult = applyPermanentXp(withCoins, Math.max(0, xpGain), attribute);

      if (xpResult.leveledUp) {
        setLevelUpCelebration({
          newLevel: xpResult.profile.level,
          grantedFreeShield: xpResult.grantedFreeShields > 0,
          newPerfectDayBonusPercent: xpResult.profile.perfectDayBonusPercent,
        });
      }

      let createdLedger: LedgerEntry | undefined;
      let nextLedger = prev.ledger;

      if (ledgerLabel && eventType && coinDelta !== 0) {
        createdLedger = {
          id: makeUuid(),
          label: ledgerLabel,
          timestampLabel: formatTimeNow(prev.profile.language),
          effectiveDate: getLocalDateKey(),
          amount: coinDelta,
          eventType,
        };
        nextLedger = [createdLedger, ...prev.ledger];
      }

      return {
        createdLedger,
        nextState: {
          ...prev,
          profile: xpResult.profile,
          ledger: nextLedger,
        },
      };
    },
    []
  );

  const toggleHabitCheck = useCallback(
    (habitId: string) => {
      setState((prev) => {
        const target = prev.habits.find((h) => h.id === habitId);
        if (!target) return prev;

        const nextDone = !target.isCompletedToday;
        const shouldAwardXp = nextDone && !target.xpAwardedToday;
        const xpGain = shouldAwardXp ? getHabitXpForDifficulty(target.difficulty) : 0;
        const nextVal = nextDone ? target.targetValue : 0;
        const isOneTime = target.schedule?.frequency === 'none';
        const nextCompletedOnceAt = isOneTime ? (nextDone ? getLocalDateKey() : null) : target.completedOnceAt;

        const updatedHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                isCompletedToday: nextDone,
                currentValue: nextVal,
                xpAwardedToday: h.xpAwardedToday || nextDone,
                completedOnceAt: nextCompletedOnceAt,
              }
            : h
        );

        const updatedLogs = upsertLocalHabitLog(prev.habitLogs, habitId, nextVal, nextDone);

        const { nextState: baseNextState, createdLedger } = applyEconomyUpdate(
          { ...prev, habits: updatedHabits, habitLogs: updatedLogs },
          {
            coinDelta: nextDone ? target.rewardCoins : -target.rewardCoins,
            xpGain,
            attribute: target.attribute,
            ledgerLabel: target.title,
            eventType: 'habit',
          }
        );

        let finalState = baseNextState;
        const ledgersToSync: LedgerEntry[] = createdLedger ? [createdLedger] : [];

        if (nextDone) {
          const instant = evaluateInstantPerfectDayBonus({
            profile: finalState.profile,
            habits: finalState.habits,
            ledger: finalState.ledger,
            timestampLabel: formatTimeNow(finalState.profile.language),
          });
          if (instant.awarded && instant.ledgerEntry) {
            finalState = {
              ...finalState,
              profile: instant.profile,
              ledger: [instant.ledgerEntry, ...finalState.ledger],
            };
            ledgersToSync.push(instant.ledgerEntry);
            const msg = formatPerfectDayToast(
              instant.profile.language,
              instant.bonusCoins,
              instant.bonusPercent
            );
            window.setTimeout(() => showToast(msg), 0);
          }
        }

        if (cloudUserId) {
          void upsertHabitLogInCloud(cloudUserId, habitId, nextVal, nextDone);
          if (isOneTime) {
            void updateHabitCompletedOnceInCloud(cloudUserId, habitId, nextCompletedOnceAt ?? null);
          }
          void syncProfileToCloud(cloudUserId, finalState.profile);
          if (ledgersToSync.length > 0) void insertLedgerEntriesInCloud(cloudUserId, ledgersToSync);
        }

        return finalState;
      });
    },
    [applyEconomyUpdate, cloudUserId, showToast]
  );

  const incrementCounterHabit = useCallback(
    (habitId: string) => {
      setState((prev) => {
        const target = prev.habits.find((h) => h.id === habitId);
        if (!target || target.currentValue >= target.targetValue) return prev;

        const nextVal = Math.min(target.targetValue, target.currentValue + 1);
        const nowDone = nextVal >= target.targetValue;
        const justCompleted = !target.isCompletedToday && nowDone;
        const shouldAwardXp = justCompleted && !target.xpAwardedToday;
        const isOneTime = target.schedule?.frequency === 'none';
        const nextCompletedOnceAt = isOneTime && nowDone ? getLocalDateKey() : target.completedOnceAt;

        const updatedHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                currentValue: nextVal,
                isCompletedToday: nowDone,
                xpAwardedToday: h.xpAwardedToday || justCompleted,
                completedOnceAt: nextCompletedOnceAt,
              }
            : h
        );

        const updatedLogs = upsertLocalHabitLog(prev.habitLogs, habitId, nextVal, nowDone);

        if (!justCompleted) {
          if (cloudUserId) void upsertHabitLogInCloud(cloudUserId, habitId, nextVal, false);
          return { ...prev, habits: updatedHabits, habitLogs: updatedLogs };
        }

        const { nextState: baseNextState, createdLedger } = applyEconomyUpdate(
          { ...prev, habits: updatedHabits, habitLogs: updatedLogs },
          {
            coinDelta: target.rewardCoins,
            xpGain: shouldAwardXp ? getHabitXpForDifficulty(target.difficulty) : 0,
            attribute: target.attribute,
            ledgerLabel: target.title,
            eventType: 'habit',
          }
        );

        let finalState = baseNextState;
        const ledgersToSync: LedgerEntry[] = createdLedger ? [createdLedger] : [];
        const instant = evaluateInstantPerfectDayBonus({
          profile: finalState.profile,
          habits: finalState.habits,
          ledger: finalState.ledger,
          timestampLabel: formatTimeNow(finalState.profile.language),
        });
        if (instant.awarded && instant.ledgerEntry) {
          finalState = {
            ...finalState,
            profile: instant.profile,
            ledger: [instant.ledgerEntry, ...finalState.ledger],
          };
          ledgersToSync.push(instant.ledgerEntry);
          const msg = formatPerfectDayToast(
            instant.profile.language,
            instant.bonusCoins,
            instant.bonusPercent
          );
          window.setTimeout(() => showToast(msg), 0);
        }

        if (cloudUserId) {
          void upsertHabitLogInCloud(cloudUserId, habitId, nextVal, true);
          if (isOneTime) {
            void updateHabitCompletedOnceInCloud(cloudUserId, habitId, nextCompletedOnceAt ?? null);
          }
          void syncProfileToCloud(cloudUserId, finalState.profile);
          if (ledgersToSync.length > 0) void insertLedgerEntriesInCloud(cloudUserId, ledgersToSync);
        }

        return finalState;
      });
    },
    [applyEconomyUpdate, cloudUserId, showToast]
  );

  const decrementCounterHabit = useCallback(
    (habitId: string) => {
      setState((prev) => {
        const target = prev.habits.find((h) => h.id === habitId);
        if (!target || target.currentValue <= 0) return prev;

        const wasCompleted = target.isCompletedToday;
        const nextVal = Math.max(0, target.currentValue - 1);
        const stillCompleted = nextVal >= target.targetValue;
        const isOneTime = target.schedule?.frequency === 'none';
        const nextCompletedOnceAt = isOneTime && !stillCompleted ? null : target.completedOnceAt;

        const updatedHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                currentValue: nextVal,
                isCompletedToday: stillCompleted,
                completedOnceAt: nextCompletedOnceAt,
              }
            : h
        );

        const updatedLogs = upsertLocalHabitLog(prev.habitLogs, habitId, nextVal, stillCompleted);

        if (wasCompleted && !stillCompleted) {
          const { nextState, createdLedger } = applyEconomyUpdate(
            { ...prev, habits: updatedHabits, habitLogs: updatedLogs },
            {
              coinDelta: -target.rewardCoins,
              xpGain: 0,
              attribute: target.attribute,
              ledgerLabel: target.title,
              eventType: 'habit',
            }
          );
          if (cloudUserId) {
            void upsertHabitLogInCloud(cloudUserId, habitId, nextVal, false);
            if (isOneTime) {
              void updateHabitCompletedOnceInCloud(cloudUserId, habitId, null);
            }
            void syncProfileToCloud(cloudUserId, nextState.profile);
            if (createdLedger) void insertLedgerEntriesInCloud(cloudUserId, [createdLedger]);
          }
          return nextState;
        }

        if (cloudUserId) void upsertHabitLogInCloud(cloudUserId, habitId, nextVal, stillCompleted);
        return { ...prev, habits: updatedHabits, habitLogs: updatedLogs };
      });
    },
    [applyEconomyUpdate, cloudUserId]
  );

  const updateTimerProgress = useCallback((habitId: string, elapsedSeconds: number) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId ? { ...h, timerElapsedSeconds: Math.max(0, elapsedSeconds) } : h
      ),
    }));
  }, []);

  const completeTimerHabit = useCallback(
    (habitId: string) => {
      setState((prev) => {
        const target = prev.habits.find((h) => h.id === habitId);
        if (!target || target.isCompletedToday) return prev;

        const shouldAwardXp = !target.xpAwardedToday;
        const isOneTime = target.schedule?.frequency === 'none';
        const nextCompletedOnceAt = isOneTime ? getLocalDateKey() : target.completedOnceAt;
        const updatedHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                currentValue: h.targetValue,
                timerElapsedSeconds: h.targetValue * 60,
                isCompletedToday: true,
                xpAwardedToday: true,
                completedOnceAt: nextCompletedOnceAt,
              }
            : h
        );

        const updatedLogs = upsertLocalHabitLog(prev.habitLogs, habitId, target.targetValue, true);

        const { nextState: baseNextState, createdLedger } = applyEconomyUpdate(
          { ...prev, habits: updatedHabits, habitLogs: updatedLogs },
          {
            coinDelta: target.rewardCoins,
            xpGain: shouldAwardXp ? getHabitXpForDifficulty(target.difficulty) : 0,
            attribute: target.attribute,
            ledgerLabel: target.title,
            eventType: 'habit',
          }
        );

        let finalState = baseNextState;
        const ledgersToSync: LedgerEntry[] = createdLedger ? [createdLedger] : [];
        const instant = evaluateInstantPerfectDayBonus({
          profile: finalState.profile,
          habits: finalState.habits,
          ledger: finalState.ledger,
          timestampLabel: formatTimeNow(finalState.profile.language),
        });
        if (instant.awarded && instant.ledgerEntry) {
          finalState = {
            ...finalState,
            profile: instant.profile,
            ledger: [instant.ledgerEntry, ...finalState.ledger],
          };
          ledgersToSync.push(instant.ledgerEntry);
          const msg = formatPerfectDayToast(
            instant.profile.language,
            instant.bonusCoins,
            instant.bonusPercent
          );
          window.setTimeout(() => showToast(msg), 0);
        }

        if (cloudUserId) {
          void upsertHabitLogInCloud(cloudUserId, habitId, target.targetValue, true);
          if (isOneTime) {
            void updateHabitCompletedOnceInCloud(cloudUserId, habitId, nextCompletedOnceAt ?? null);
          }
          void syncProfileToCloud(cloudUserId, finalState.profile);
          if (ledgersToSync.length > 0) void insertLedgerEntriesInCloud(cloudUserId, ledgersToSync);
        }

        return finalState;
      });
    },
    [applyEconomyUpdate, cloudUserId, showToast]
  );

  const toggleEpicStep = useCallback(
    (habitId: string, stepId: string) => {
      setState((prev) => {
        const quest = prev.habits.find((h) => h.id === habitId);
        if (!quest || !quest.steps) return prev;

        const targetStep = quest.steps.find((s) => s.id === stepId);
        if (!targetStep) return prev;

        const nextStepDone = !targetStep.isCompleted;
        const shouldAwardStepXp = nextStepDone && !targetStep.xpAwarded;

        const updatedSteps = quest.steps.map((s) =>
          s.id === stepId
            ? { ...s, isCompleted: nextStepDone, xpAwarded: s.xpAwarded || nextStepDone }
            : s
        );

        const completedCount = updatedSteps.filter((s) => s.isCompleted).length;
        const reached100 = completedCount === updatedSteps.length;
        const shouldPayCompletionBonus =
          reached100 && !quest.completionBonusClaimed && (quest.completionBonusCoins ?? 0) > 0;

        const updatedHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                steps: updatedSteps,
                currentValue: completedCount,
                isCompletedToday: reached100,
                completionBonusClaimed: h.completionBonusClaimed || shouldPayCompletionBonus,
              }
            : h
        );

        const createdLedgers: LedgerEntry[] = [];
        const stepUpdate = applyEconomyUpdate(
          { ...prev, habits: updatedHabits },
          {
            coinDelta: nextStepDone ? targetStep.rewardCoins : -targetStep.rewardCoins,
            xpGain: shouldAwardStepXp ? 45 : 0,
            attribute: quest.attribute,
            ledgerLabel: `${quest.title} — ${targetStep.title}`,
            eventType: 'epic_step',
          }
        );
        let nextState = stepUpdate.nextState;
        if (stepUpdate.createdLedger) createdLedgers.push(stepUpdate.createdLedger);

        if (shouldPayCompletionBonus && quest.completionBonusCoins) {
          const bonusUpdate = applyEconomyUpdate(nextState, {
            coinDelta: quest.completionBonusCoins,
            xpGain: 180,
            attribute: quest.attribute,
            ledgerLabel: `${quest.title} (100%)`,
            eventType: 'epic_bonus',
          });
          nextState = bonusUpdate.nextState;
          if (bonusUpdate.createdLedger) createdLedgers.push(bonusUpdate.createdLedger);
          showToast(`+${quest.completionBonusCoins} — ${quest.title} (100%)!`);
        }

        if (cloudUserId) {
          void updateEpicStepInCloud(
            cloudUserId,
            habitId,
            stepId,
            nextStepDone,
            shouldPayCompletionBonus
          );
          void syncProfileToCloud(cloudUserId, nextState.profile);
          if (createdLedgers.length) void insertLedgerEntriesInCloud(cloudUserId, createdLedgers);
        }

        return nextState;
      });
    },
    [applyEconomyUpdate, showToast, cloudUserId]
  );

  const logEpicHours = useCallback(
    (habitId: string, hoursDelta: number) => {
      if (hoursDelta <= 0) return;
      setState((prev) => {
        const quest = prev.habits.find((h) => h.id === habitId);
        if (!quest || quest.completionMode !== 'hours') return prev;
        if (quest.currentValue >= quest.targetValue) return prev;

        const remaining = Math.max(0, quest.targetValue - quest.currentValue);
        const appliedHours = Math.min(remaining, hoursDelta);
        const nextValue = Math.round((quest.currentValue + appliedHours) * 10) / 10;
        const reached100 = nextValue >= quest.targetValue;
        const shouldPayBonus =
          reached100 && !quest.completionBonusClaimed && (quest.completionBonusCoins ?? 0) > 0;

        const proportionalCoins = Math.max(1, Math.round(appliedHours * quest.rewardCoins));
        const proportionalXp = Math.max(10, Math.round(appliedHours * 40));

        const updatedHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                currentValue: nextValue,
                isCompletedToday: reached100,
                completionBonusClaimed: h.completionBonusClaimed || shouldPayBonus,
              }
            : h
        );

        const updatedLogs = upsertLocalHabitLog(prev.habitLogs, habitId, nextValue, reached100);

        const createdLedgers: LedgerEntry[] = [];
        const stepUpdate = applyEconomyUpdate(
          { ...prev, habits: updatedHabits, habitLogs: updatedLogs },
          {
            coinDelta: proportionalCoins,
            xpGain: proportionalXp,
            attribute: quest.attribute,
            ledgerLabel: `${quest.title} (+${appliedHours}h)`,
            eventType: 'epic_step',
          }
        );
        let nextState = stepUpdate.nextState;
        if (stepUpdate.createdLedger) createdLedgers.push(stepUpdate.createdLedger);

        if (shouldPayBonus && quest.completionBonusCoins) {
          const bonusUpdate = applyEconomyUpdate(nextState, {
            coinDelta: quest.completionBonusCoins,
            xpGain: 180,
            attribute: quest.attribute,
            ledgerLabel: `${quest.title} (100%)`,
            eventType: 'epic_bonus',
          });
          nextState = bonusUpdate.nextState;
          if (bonusUpdate.createdLedger) createdLedgers.push(bonusUpdate.createdLedger);
          showToast(`+${quest.completionBonusCoins} — ${quest.title} (100%)!`);
        } else {
          showToast(`+${appliedHours}h (+${proportionalCoins})`);
        }

        if (cloudUserId) {
          void upsertHabitLogInCloud(cloudUserId, habitId, nextValue, reached100);
          void syncProfileToCloud(cloudUserId, nextState.profile);
          if (createdLedgers.length) void insertLedgerEntriesInCloud(cloudUserId, createdLedgers);
        }

        return nextState;
      });
    },
    [applyEconomyUpdate, showToast, cloudUserId]
  );

  const addHabit = useCallback(
    (habit: Omit<Habit, 'id'>) => {
      const newHabit: Habit = {
        ...habit,
        id: makeUuid(),
        xpAwardedToday: false,
        completionBonusClaimed: false,
        timerElapsedSeconds: 0,
        createdAt: getLocalDateKey(),
        steps: habit.steps?.map((s) => ({ ...s, id: makeUuid() })),
      };
      setState((prev) => ({
        ...prev,
        habits: [newHabit, ...prev.habits],
      }));
      if (cloudUserId) {
        void insertHabitInCloud(cloudUserId, newHabit);
      }
    },
    [cloudUserId]
  );

  const updateHabit = useCallback(
    (habitId: string, updates: Omit<Habit, 'id'>) => {
      setState((prev) => {
        const existing = prev.habits.find((h) => h.id === habitId);
        if (!existing) return prev;

        const nextSteps = updates.steps?.map((s, idx) => {
          const prevStep = existing.steps?.[idx];
          return {
            ...s,
            id: prevStep?.id ?? makeUuid(),
            isCompleted: prevStep ? prevStep.isCompleted : s.isCompleted,
            xpAwarded: prevStep ? prevStep.xpAwarded : s.xpAwarded,
          };
        });

        const nextCurrentValue =
          updates.type === 'epic'
            ? updates.completionMode === 'hours'
              ? Math.min(existing.currentValue, updates.targetValue)
              : (nextSteps ?? []).filter((s) => s.isCompleted).length
            : Math.min(existing.currentValue, updates.targetValue);

        const nextIsCompleted =
          updates.type === 'epic'
            ? updates.completionMode === 'hours'
              ? nextCurrentValue >= updates.targetValue
              : Boolean(nextSteps && nextSteps.length > 0 && nextCurrentValue === nextSteps.length)
            : updates.completionMode === 'check'
              ? existing.isCompletedToday
              : nextCurrentValue >= updates.targetValue;

        const rescheduledOneTime =
          updates.schedule?.frequency === 'none' &&
          updates.schedule?.dueDate !== existing.schedule?.dueDate;

        const mergedHabit: Habit = {
          ...existing,
          ...updates,
          id: habitId,
          currentValue: nextCurrentValue,
          isCompletedToday: nextIsCompleted,
          completedOnceAt: rescheduledOneTime ? null : existing.completedOnceAt,
          steps: updates.type === 'epic' && updates.completionMode !== 'hours' ? nextSteps : undefined,
        };

        if (cloudUserId) {
          void updateHabitInCloud(cloudUserId, mergedHabit);
        }

        return {
          ...prev,
          habits: prev.habits.map((h) => (h.id === habitId ? mergedHabit : h)),
        };
      });
    },
    [cloudUserId]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
      }));
      if (cloudUserId) {
        void archiveHabitInCloud(cloudUserId, habitId);
      }
    },
    [cloudUserId]
  );

  const addReward = useCallback(
    (reward: Omit<Reward, 'id'>) => {
      const newReward: Reward = {
        ...reward,
        id: makeUuid(),
        purchaseTimestamps: [],
      };
      setState((prev) => {
        const normalized = reward.isPinned
          ? prev.rewards.map((r) => ({ ...r, isPinned: false }))
          : prev.rewards;
        const sorted = sortRewardsWithSystemFirst([...normalized, newReward]);
        return { ...prev, rewards: sorted };
      });
      if (cloudUserId) {
        void insertRewardInCloud(cloudUserId, newReward);
      }
    },
    [cloudUserId]
  );

  const updateReward = useCallback(
    (rewardId: string, updates: Omit<Reward, 'id' | 'purchaseTimestamps'>) => {
      setState((prev) => {
        const existing = prev.rewards.find((r) => r.id === rewardId);
        if (!existing) return prev;

        const isSystemShield = existing.systemItemType === 'streak_shield';
        const merged: Reward = {
          ...existing,
          ...updates,
          id: rewardId,
          iconKey: isSystemShield ? 'streak_shield' : updates.iconKey,
          isRecurring: isSystemShield ? true : updates.isRecurring,
          systemItemType: existing.systemItemType ?? null,
          purchaseTimestamps: existing.purchaseTimestamps ?? [],
        };

        const normalized = prev.rewards.map((r) => {
          if (r.id === rewardId) return merged;
          return updates.isPinned ? { ...r, isPinned: false } : r;
        });

        const sorted = sortRewardsWithSystemFirst(normalized);

        if (cloudUserId) {
          void updateRewardInCloud(cloudUserId, merged);
        }

        return { ...prev, rewards: sorted };
      });
    },
    [cloudUserId]
  );

  const deleteReward = useCallback(
    (rewardId: string) => {
      const target = state.rewards.find((r) => r.id === rewardId);
      if (target?.systemItemType === 'streak_shield') return;
      setState((prev) => ({
        ...prev,
        rewards: prev.rewards.filter(
          (r) => r.id !== rewardId || r.systemItemType === 'streak_shield'
        ),
      }));
      if (cloudUserId) {
        void archiveRewardInCloud(cloudUserId, rewardId);
      }
    },
    [cloudUserId, state.rewards]
  );

  const pinReward = useCallback(
    (rewardId: string) => {
      setState((prev) => ({
        ...prev,
        rewards: prev.rewards.map((r) => ({
          ...r,
          isPinned: r.id === rewardId,
        })),
      }));
      if (cloudUserId) {
        void pinRewardInCloud(cloudUserId, rewardId);
      }
    },
    [cloudUserId]
  );

  const purchaseReward = useCallback(
    (
      rewardId: string
    ): { ok: boolean; reason?: string; grantedShield?: boolean; newShieldCount?: number } => {
      const target = state.rewards.find((r) => r.id === rewardId);
      if (!target) return { ok: false, reason: 'not_found' };
      if (state.profile.coins < target.costCoins) {
        return { ok: false, reason: 'insufficient_coins' };
      }

      const cooldown = getRewardCooldownStatus(target);
      if (!cooldown.canPurchase) {
        return { ok: false, reason: cooldown.reason };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const isSystemShield = target.systemItemType === 'streak_shield';

      if (isSystemShield) {
        const shieldTitle =
          state.profile.language === 'en'
            ? 'Streak Shield'
            : state.profile.language === 'es'
              ? 'Escudo de Racha'
              : 'Escudo de Sequência';

        const newShieldCount = state.profile.streakShields + 1;
        const newLedger: LedgerEntry = {
          id: makeUuid(),
          label: `${shieldTitle} (+1)`,
          timestampLabel: formatTimeNow(state.profile.language),
          effectiveDate: getLocalDateKey(),
          amount: -target.costCoins,
          eventType: 'reward_purchase',
        };

        setState((prev) => {
          const nextProfile: UserProfile = {
            ...prev.profile,
            coins: Math.max(0, prev.profile.coins - target.costCoins),
            streakShields: prev.profile.streakShields + 1,
          };
          if (cloudUserId) {
            void syncProfileToCloud(cloudUserId, nextProfile);
            void insertLedgerEntriesInCloud(cloudUserId, [newLedger]);
          }
          return {
            ...prev,
            profile: nextProfile,
            rewards: prev.rewards.map((r) =>
              r.id === rewardId
                ? { ...r, purchaseTimestamps: [...(r.purchaseTimestamps ?? []), nowIso] }
                : r
            ),
            ledger: [newLedger, ...prev.ledger],
          };
        });

        return { ok: true, grantedShield: true, newShieldCount };
      }

      const expiresAtDate = new Date(now.getTime() + target.voucherExpiryDays * 24 * 60 * 60 * 1000);

      const newVoucher: AvailableVoucher = {
        id: makeUuid(),
        rewardId: target.id,
        title: target.title,
        iconKey: target.iconKey,
        expiresInDays: target.voucherExpiryDays,
        purchasedAt: nowIso,
        expiresAt: expiresAtDate.toISOString(),
      };

      const newLedger: LedgerEntry = {
        id: makeUuid(),
        label: target.title,
        timestampLabel: formatTimeNow(state.profile.language),
        effectiveDate: getLocalDateKey(),
        amount: -target.costCoins,
        eventType: 'reward_purchase',
      };

      setState((prev) => {
        const nextProfile = {
          ...prev.profile,
          coins: Math.max(0, prev.profile.coins - target.costCoins),
        };
        if (cloudUserId) {
          void syncProfileToCloud(cloudUserId, nextProfile);
          void insertVoucherInCloud(cloudUserId, newVoucher);
          void insertLedgerEntriesInCloud(cloudUserId, [newLedger]);
        }
        return {
          ...prev,
          profile: nextProfile,
          rewards: prev.rewards.map((r) =>
            r.id === rewardId
              ? { ...r, purchaseTimestamps: [...(r.purchaseTimestamps ?? []), nowIso] }
              : r
          ),
          availableVouchers: [newVoucher, ...prev.availableVouchers],
          ledger: [newLedger, ...prev.ledger],
        };
      });

      return { ok: true };
    },
    [state.profile.coins, state.profile.streakShields, state.profile.language, state.rewards, cloudUserId]
  );

  const redeemVoucher = useCallback(
    (voucherId: string) => {
      setState((prev) => {
        const target = prev.availableVouchers.find((v) => v.id === voucherId);
        if (!target) return prev;

        const now = new Date();
        const dateLabel = formatShortDate(now, prev.profile.language);
        const existing = prev.historyVouchers.find((h) => h.title === target.title);

        const nextHistory = existing
          ? [
              {
                ...existing,
                lastUsedLabel: dateLabel,
                lastUsedAt: now.toISOString(),
                redeemedCount: existing.redeemedCount + 1,
              },
              ...prev.historyVouchers.filter((h) => h.id !== existing.id),
            ]
          : [
              {
                id: makeUuid(),
                rewardId: target.rewardId,
                title: target.title,
                iconKey: target.iconKey,
                lastUsedLabel: dateLabel,
                lastUsedAt: now.toISOString(),
                redeemedCount: 1,
              },
              ...prev.historyVouchers,
            ];

        if (cloudUserId) {
          void markVoucherUsedInCloud(cloudUserId, voucherId);
        }

        return {
          ...prev,
          availableVouchers: prev.availableVouchers.filter((v) => v.id !== voucherId),
          historyVouchers: nextHistory,
        };
      });
    },
    [cloudUserId]
  );

  const updateProfileOnboarding = useCallback(
    (displayName: string, age: number, avatar: AvatarConfig) => {
      setState((prev) => {
        const nextProfile: UserProfile = {
          ...prev.profile,
          displayName: displayName.trim() || prev.profile.displayName,
          age: Number.isFinite(age) && age >= 10 ? age : prev.profile.age,
          avatar: normalizeAvatarConfig(avatar),
          onboardingCompleted: true,
        };
        if (cloudUserId) {
          void syncProfileToCloud(cloudUserId, nextProfile);
        }
        return { ...prev, profile: nextProfile };
      });
    },
    [cloudUserId]
  );

  const toggleNotificationPref = useCallback(
    (key: keyof NotificationPrefs) => {
      setState((prev) => {
        const nextProfile: UserProfile = {
          ...prev.profile,
          notificationPrefs: {
            ...prev.profile.notificationPrefs,
            [key]: !prev.profile.notificationPrefs[key],
          },
        };
        if (cloudUserId) {
          void syncProfileToCloud(cloudUserId, nextProfile);
        }
        return { ...prev, profile: nextProfile };
      });
    },
    [cloudUserId]
  );

  const toggleProviderConnection = useCallback((provider: 'google' | 'facebook' | 'apple') => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        connectedProviders: {
          ...prev.profile.connectedProviders,
          [provider]: !prev.profile.connectedProviders[provider],
        },
      },
    }));
  }, []);

  const simulateDayRollover = useCallback(() => {
    setState((prev) => {
      const todayKey = getLocalDateKey();
      const evaluatedKey = prev.profile.lastRolloverDate || todayKey;
      const result = evaluateDailyRollover({
        profile: prev.profile,
        habits: prev.habits,
        evaluatedDateKey: evaluatedKey,
        newDateKey: todayKey,
        alreadyClaimedPerfectDay: hasPerfectDayBonusForDate(prev.ledger, evaluatedKey),
      });

      const cloudLedgers = result.newLedgerEntries.map((entry) => ({
        ...entry,
        id: makeUuid(),
      }));

      setRolloverSummary(result.summary);

      if (cloudUserId) {
        void syncProfileToCloud(cloudUserId, result.profile);
        void insertLedgerEntriesInCloud(cloudUserId, cloudLedgers);
      }

      return {
        ...prev,
        profile: result.profile,
        habits: result.habits,
        ledger: [...cloudLedgers, ...prev.ledger],
        heatmapCells: [...prev.heatmapCells.slice(1), result.heatmapLevel],
      };
    });
  }, [cloudUserId]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      profile: { ...INITIAL_PROFILE, language: state.profile.language },
      habits: INITIAL_HABITS,
      habitLogs: INITIAL_HABIT_LOGS,
      rewards: INITIAL_REWARDS,
      availableVouchers: INITIAL_AVAILABLE_VOUCHERS,
      historyVouchers: INITIAL_HISTORY_VOUCHERS,
      ledger: INITIAL_LEDGER,
      heatmapCells: HEATMAP_CELLS,
    });
    setRolloverSummary(null);
    setLevelUpCelebration(null);
  }, [state.profile.language]);

  const exportMockDataJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Orbit PWA v1.0',
      mode: cloudUserId ? 'supabase-cloud' : 'local-demo',
      ...state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orbit-backup-${getLocalDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [state, cloudUserId]);

  const formatNumber = useCallback(
    (n: number) => {
      const locale =
        state.profile.language === 'en'
          ? 'en-US'
          : state.profile.language === 'es'
            ? 'es-ES'
            : 'pt-BR';
      return n.toLocaleString(locale);
    },
    [state.profile.language]
  );

  const value = useMemo<OrbitContextValue>(
    () => ({
      profile: state.profile,
      habits: state.habits,
      habitLogs: state.habitLogs,
      rewards: state.rewards,
      availableVouchers: state.availableVouchers,
      historyVouchers: state.historyVouchers,
      ledger: state.ledger,
      heatmapCells: state.heatmapCells,
      isHydratingCloud,
      toastMessage,
      rolloverSummary,
      levelUpCelebration,
      dismissRolloverSummary,
      dismissLevelUp,
      showToast,
      setLanguage,
      toggleHabitCheck,
      incrementCounterHabit,
      decrementCounterHabit,
      updateTimerProgress,
      completeTimerHabit,
      toggleEpicStep,
      logEpicHours,
      addHabit,
      updateHabit,
      deleteHabit,
      addReward,
      updateReward,
      deleteReward,
      pinReward,
      purchaseReward,
      redeemVoucher,
      updateProfileOnboarding,
      toggleNotificationPref,
      toggleProviderConnection,
      simulateDayRollover,
      resetDemoData,
      exportMockDataJson,
      formatNumber,
    }),
    [
      state,
      isHydratingCloud,
      toastMessage,
      rolloverSummary,
      levelUpCelebration,
      dismissRolloverSummary,
      dismissLevelUp,
      showToast,
      setLanguage,
      toggleHabitCheck,
      incrementCounterHabit,
      decrementCounterHabit,
      updateTimerProgress,
      completeTimerHabit,
      toggleEpicStep,
      logEpicHours,
      addHabit,
      updateHabit,
      deleteHabit,
      addReward,
      updateReward,
      deleteReward,
      pinReward,
      purchaseReward,
      redeemVoucher,
      updateProfileOnboarding,
      toggleNotificationPref,
      toggleProviderConnection,
      simulateDayRollover,
      resetDemoData,
      exportMockDataJson,
      formatNumber,
    ]
  );

  return <OrbitContext.Provider value={value}>{children}</OrbitContext.Provider>;
};

export function useOrbit(): OrbitContextValue {
  const ctx = useContext(OrbitContext);
  if (!ctx) throw new Error('useOrbit must be used within OrbitProvider');
  return ctx;
}
