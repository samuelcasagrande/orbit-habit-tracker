export type Language = 'pt-BR' | 'en' | 'es';

export type AttributeKey = 'vitality' | 'intellect' | 'order' | 'creation';

export type HabitType = 'recurring' | 'epic';

export type RecurringMode = 'check' | 'counter' | 'timer';

export type EpicTemplate = 'modules' | 'milestones' | 'hours';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'epic';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type RewardIconKey =
  | 'icecream'
  | 'milkshake'
  | 'pizza'
  | 'gamepad'
  | 'ticket'
  | 'coffee'
  | 'book'
  | 'suitcase';

export type UserGender = 'male' | 'female' | 'other';

export interface AvatarConfig {
  gender: UserGender;
  photoUrl?: string | null;
}

export interface AttributeStat {
  key: AttributeKey;
  level: number;
  progressPercent: number;
  xp: number;
}

export interface NotificationPrefs {
  habitReminders: boolean;
  streakRiskAlert: boolean;
  perfectDaySummary: boolean;
}

export interface UserProfile {
  displayName: string;
  age: number;
  email: string;
  language: Language;
  coins: number;
  xp: number;
  xpForNextLevel: number;
  level: number;
  streakShields: number;
  currentStreak: number;
  bestStreak: number;
  perfectDaysCount: number;
  perfectDayBonusPercent: number;
  nextFreeShieldLevel: number;
  lastRolloverDate: string; // Local YYYY-MM-DD
  onboardingCompleted?: boolean;
  avatar: AvatarConfig;
  attributes: Record<AttributeKey, AttributeStat>;
  connectedProviders: {
    google: boolean;
    facebook: boolean;
    apple: boolean;
  };
  notificationPrefs: NotificationPrefs;
}

export interface HabitStep {
  id: string;
  title: string;
  isCompleted: boolean;
  rewardCoins: number;
  xpAwarded?: boolean;
}

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export type MonthlyRuleMode = 'weekday_ordinal' | 'day_of_month';

export type WeekdayOrdinal = 1 | 2 | 3 | 4 | -1;

export type CustomRecurrenceUnit = 'day' | 'week' | 'month';

export interface HabitSchedule {
  frequency: RecurrenceFrequency;
  dueDate: string | null; // YYYY-MM-DD (one-time date or primary anchor)
  startDate: string | null; // YYYY-MM-DD (optional start of validity window)
  endDate: string | null; // YYYY-MM-DD (optional end of validity window)
  dueTime: string | null; // HH:mm (24h)
  weekdays: number[]; // 0 = Mon .. 6 = Sun
  monthlyMode?: MonthlyRuleMode;
  monthlyOrdinal?: WeekdayOrdinal; // 1..4 or -1 (last)
  monthlyWeekday?: number | 'workday'; // 0..6 (Mon..Sun) or 'workday'
  monthlyDay?: number | 'last'; // 1..28 or 'last'
  yearlyMonth?: number; // 1..12
  yearlyDay?: number; // 1..31
  customInterval?: number; // N >= 1
  customUnit?: CustomRecurrenceUnit; // 'day' | 'week' | 'month'
}

export interface Habit {
  id: string;
  title: string;
  iconSlug?: string;
  type: HabitType;
  attribute: AttributeKey;
  completionMode: RecurringMode | EpicTemplate;
  targetValue: number;
  currentValue: number;
  unit?: string;
  recurrenceDays: number[]; // 0 = Mon .. 6 = Sun (kept in sync for backwards compatibility)
  reminderTime?: string;
  schedule?: HabitSchedule;
  completedOnceAt?: string | null; // YYYY-MM-DD when a one-time task was completed
  difficulty: Difficulty;
  rewardCoins: number;
  penaltyCoins: number;
  completionBonusCoins?: number;
  completionBonusClaimed?: boolean;
  isCompletedToday: boolean;
  xpAwardedToday?: boolean;
  timerElapsedSeconds?: number;
  steps?: HabitStep[];
  createdAt?: string; // Local YYYY-MM-DD when habit was created
}

export interface HabitLogRecord {
  id: string;
  habitId: string;
  logDate: string; // Local YYYY-MM-DD
  progressValue: number;
  isCompleted: boolean;
  completedAt?: string | null; // ISO timestamp
}

export interface Reward {
  id: string;
  title: string;
  iconKey: RewardIconKey;
  costCoins: number;
  rarity: Rarity;
  isPinned: boolean;
  isRecurring: boolean;
  weeklyLimit: number | null;
  voucherExpiryDays: number;
  purchaseTimestamps?: string[]; // ISO strings for cooldown & one-time validation
}

export interface AvailableVoucher {
  id: string;
  rewardId: string;
  title: string;
  iconKey: RewardIconKey;
  expiresInDays: number;
  purchasedAt: string; // ISO string
  expiresAt: string;   // ISO string
}

export interface HistoryVoucher {
  id: string;
  rewardId: string;
  title: string;
  iconKey: RewardIconKey;
  lastUsedLabel: string;
  lastUsedAt: string; // ISO string
  redeemedCount: number;
}

export interface LedgerEntry {
  id: string;
  label: string;
  timestampLabel: string;
  effectiveDate?: string; // Local YYYY-MM-DD this transaction belongs to
  amount: number;
  eventType:
    | 'habit'
    | 'epic_step'
    | 'epic_bonus'
    | 'perfect_day'
    | 'penalty'
    | 'shield_used'
    | 'reward_purchase';
}

export interface RolloverSummary {
  dateEvaluated: string;
  outcome: 'perfect_day' | 'shield_used' | 'penalties_applied' | 'rest_day';
  completedCount: number;
  scheduledCount: number;
  missedHabits: { title: string; penaltyCoins: number }[];
  perfectDayBonusCoins: number;
  totalPenaltyCoins: number;
  shieldConsumed: boolean;
  newStreak: number;
  shieldsRemaining: number;
}

export interface LevelUpCelebration {
  newLevel: number;
  grantedFreeShield: boolean;
  newPerfectDayBonusPercent: number;
}
