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

export type AvatarSkinTone = 'light' | 'medium' | 'tan' | 'brown' | 'deep';

export type AvatarHairStyle =
  | 'bald'
  | 'short_fade'
  | 'curly_top'
  | 'wavy_medium'
  | 'long_straight'
  | 'ponytail'
  | 'bob_cut';

export type AvatarBeardStyle = 'none' | 'stubble' | 'short' | 'full' | 'goatee';

export type AvatarAccessory =
  | 'none'
  | 'cap'
  | 'glasses'
  | 'sunglasses'
  | 'beanie'
  | 'headphones';

export interface AvatarConfig {
  gender: 'male' | 'female';
  skinTone: AvatarSkinTone;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  beardStyle: AvatarBeardStyle;
  accessory: AvatarAccessory;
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
  recurrenceDays: number[]; // 0 = Mon .. 6 = Sun
  reminderTime?: string;
  difficulty: Difficulty;
  rewardCoins: number;
  penaltyCoins: number;
  completionBonusCoins?: number;
  completionBonusClaimed?: boolean;
  isCompletedToday: boolean;
  xpAwardedToday?: boolean;
  timerElapsedSeconds?: number;
  steps?: HabitStep[];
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
