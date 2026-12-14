import type {
  AvailableVoucher,
  Habit,
  HabitLogRecord,
  HistoryVoucher,
  LedgerEntry,
  Reward,
  UserProfile,
} from '../types/orbit';
import {
  getLocalDateKey,
  getNextFreeShieldLevel,
  getPerfectDayBonusPercent,
  xpRequiredForLevel,
} from '../engine/gamificationEngine';

function daysFromNowIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export const INITIAL_PROFILE: UserProfile = {
  displayName: 'Samuel',
  age: 24,
  email: 'samuel.silva@gmail.com',
  language: 'pt-BR',
  coins: 1240,
  xp: 1450,
  xpForNextLevel: xpRequiredForLevel(7), // 1750 XP at Lv. 7 (250 * 7)
  level: 7,
  streakShields: 2,
  currentStreak: 11,
  bestStreak: 14,
  perfectDaysCount: 9,
  perfectDayBonusPercent: getPerfectDayBonusPercent(7), // +23% (20 + floor(6/2))
  nextFreeShieldLevel: getNextFreeShieldLevel(7), // Lv. 10
  lastRolloverDate: getLocalDateKey(),
  avatar: { gender: 'male', photoUrl: null },
  attributes: {
    vitality: { key: 'vitality', level: 8, progressPercent: 78, xp: 936 },
    intellect: { key: 'intellect', level: 6, progressPercent: 64, xp: 576 },
    order: { key: 'order', level: 7, progressPercent: 72, xp: 756 },
    creation: { key: 'creation', level: 5, progressPercent: 52, xp: 390 },
  },
  connectedProviders: {
    google: true,
    facebook: false,
    apple: false,
  },
  notificationPrefs: {
    habitReminders: true,
    streakRiskAlert: true,
    perfectDaySummary: false,
  },
};

export const INITIAL_HABITS: Habit[] = [
  {
    id: 'habit-brush-teeth',
    title: 'Escovar os dentes',
    type: 'recurring',
    attribute: 'vitality',
    completionMode: 'check',
    targetValue: 1,
    currentValue: 1,
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '08:00',
    difficulty: 'easy',
    rewardCoins: 5,
    penaltyCoins: 2,
    isCompletedToday: true,
    xpAwardedToday: true,
  },
  {
    id: 'habit-drink-water',
    title: 'Beber água',
    type: 'recurring',
    attribute: 'vitality',
    completionMode: 'counter',
    targetValue: 8,
    currentValue: 5,
    unit: 'copos',
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '09:00',
    difficulty: 'medium',
    rewardCoins: 10,
    penaltyCoins: 5,
    isCompletedToday: false,
    xpAwardedToday: false,
  },
  {
    id: 'habit-practice-3d',
    title: 'Praticar 3D',
    type: 'recurring',
    attribute: 'creation',
    completionMode: 'timer',
    targetValue: 30,
    currentValue: 0,
    unit: 'min',
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '18:30',
    difficulty: 'hard',
    rewardCoins: 25,
    penaltyCoins: 10,
    isCompletedToday: false,
    xpAwardedToday: false,
    timerElapsedSeconds: 0,
  },
  {
    id: 'habit-read-pages',
    title: 'Ler 15 páginas',
    type: 'recurring',
    attribute: 'intellect',
    completionMode: 'check',
    targetValue: 1,
    currentValue: 1,
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '21:00',
    difficulty: 'easy',
    rewardCoins: 10,
    penaltyCoins: 3,
    isCompletedToday: true,
    xpAwardedToday: true,
  },
  {
    id: 'habit-desk-reset',
    title: 'Organizar mesa de trabalho',
    type: 'recurring',
    attribute: 'order',
    completionMode: 'check',
    targetValue: 1,
    currentValue: 1,
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '19:00',
    difficulty: 'easy',
    rewardCoins: 8,
    penaltyCoins: 2,
    isCompletedToday: true,
    xpAwardedToday: true,
  },
  {
    id: 'habit-stretch',
    title: 'Alongamento matinal',
    type: 'recurring',
    attribute: 'vitality',
    completionMode: 'check',
    targetValue: 1,
    currentValue: 1,
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '07:30',
    difficulty: 'easy',
    rewardCoins: 8,
    penaltyCoins: 2,
    isCompletedToday: true,
    xpAwardedToday: true,
  },
  {
    id: 'epic-html-course',
    title: 'Curso de HTML',
    type: 'epic',
    attribute: 'intellect',
    completionMode: 'modules',
    targetValue: 12,
    currentValue: 3,
    recurrenceDays: [],
    difficulty: 'epic',
    rewardCoins: 40,
    penaltyCoins: 0,
    completionBonusCoins: 500,
    completionBonusClaimed: false,
    isCompletedToday: false,
    steps: [
      { id: 'm1', title: 'Módulo 1: Fundamentos da Web', isCompleted: true, rewardCoins: 40, xpAwarded: true },
      { id: 'm2', title: 'Módulo 2: Estrutura Semântica', isCompleted: true, rewardCoins: 40, xpAwarded: true },
      { id: 'm3', title: 'Módulo 3: Mídia e Links', isCompleted: true, rewardCoins: 40, xpAwarded: true },
      { id: 'm4', title: 'Módulo 4: Formulários', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm5', title: 'Módulo 5: Tabelas e Acessibilidade', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm6', title: 'Módulo 6: ARIA e Leitores de Tela', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm7', title: 'Módulo 7: SEO Técnico', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm8', title: 'Módulo 8: Imagens Responsivas', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm9', title: 'Módulo 9: Canvas e SVG', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm10', title: 'Módulo 10: Web Components', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm11', title: 'Módulo 11: Performance HTML', isCompleted: false, rewardCoins: 40, xpAwarded: false },
      { id: 'm12', title: 'Módulo 12: Projeto Final', isCompleted: false, rewardCoins: 40, xpAwarded: false },
    ],
  },
];

export const INITIAL_REWARDS: Reward[] = [
  {
    id: 'reward-streak-shield',
    title: 'Escudo de Sequência',
    iconKey: 'streak_shield',
    costCoins: 80,
    rarity: 'rare',
    isPinned: false,
    isRecurring: true,
    weeklyLimit: null,
    voucherExpiryDays: 15,
    purchaseTimestamps: [],
    systemItemType: 'streak_shield',
  },
  {
    id: 'reward-pizza',
    title: 'Pizza Artesanal',
    iconKey: 'pizza',
    costCoins: 180,
    rarity: 'common',
    isPinned: false,
    isRecurring: true,
    weeklyLimit: 1,
    voucherExpiryDays: 15,
    purchaseTimestamps: [],
  },
  {
    id: 'reward-milkshake',
    title: 'Milkshake Especial',
    iconKey: 'milkshake',
    costCoins: 250,
    rarity: 'rare',
    isPinned: false,
    isRecurring: true,
    weeklyLimit: 2,
    voucherExpiryDays: 15,
    purchaseTimestamps: [daysFromNowIso(-2)],
  },
  {
    id: 'reward-console',
    title: 'Console Novo',
    iconKey: 'gamepad',
    costCoins: 2500,
    rarity: 'legendary',
    isPinned: false,
    isRecurring: false,
    weeklyLimit: null,
    voucherExpiryDays: 30,
    purchaseTimestamps: [],
  },
  {
    id: 'reward-weekend-trip',
    title: 'Viagem de Fim de Semana',
    iconKey: 'suitcase',
    costCoins: 2760,
    rarity: 'legendary',
    isPinned: true,
    isRecurring: false,
    weeklyLimit: null,
    voucherExpiryDays: 30,
    purchaseTimestamps: [],
  },
];

export const INITIAL_AVAILABLE_VOUCHERS: AvailableVoucher[] = [
  {
    id: 'v-icecream',
    rewardId: 'reward-icecream',
    title: 'Sorvete Artesanal',
    iconKey: 'icecream',
    expiresInDays: 14,
    purchasedAt: daysFromNowIso(-1),
    expiresAt: daysFromNowIso(14),
  },
  {
    id: 'v-milkshake',
    rewardId: 'reward-milkshake',
    title: 'Milkshake Especial',
    iconKey: 'milkshake',
    expiresInDays: 9,
    purchasedAt: daysFromNowIso(-6),
    expiresAt: daysFromNowIso(9),
  },
  {
    id: 'v-cinema',
    rewardId: 'reward-cinema',
    title: 'Noite de Cinema',
    iconKey: 'ticket',
    expiresInDays: 3,
    purchasedAt: daysFromNowIso(-12),
    expiresAt: daysFromNowIso(3),
  },
];

export const INITIAL_HISTORY_VOUCHERS: HistoryVoucher[] = [
  {
    id: 'h-coffee',
    rewardId: 'reward-coffee',
    title: 'Café Especial',
    iconKey: 'coffee',
    lastUsedLabel: '04 dez',
    lastUsedAt: daysFromNowIso(-4),
    redeemedCount: 5,
  },
  {
    id: 'h-pizza',
    rewardId: 'reward-pizza',
    title: 'Pizza Artesanal',
    iconKey: 'pizza',
    lastUsedLabel: '01 dez',
    lastUsedAt: daysFromNowIso(-7),
    redeemedCount: 3,
  },
  {
    id: 'h-gaming',
    rewardId: 'reward-gaming',
    title: '1h de Videogame',
    iconKey: 'gamepad',
    lastUsedLabel: '27 nov',
    lastUsedAt: daysFromNowIso(-11),
    redeemedCount: 8,
  },
  {
    id: 'h-book',
    rewardId: 'reward-book',
    title: 'Livro Novo',
    iconKey: 'book',
    lastUsedLabel: '19 nov',
    lastUsedAt: daysFromNowIso(-19),
    redeemedCount: 2,
  },
];

function daysFromNowDateKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateKey(d);
}

export const INITIAL_HABIT_LOGS: HabitLogRecord[] = (() => {
  const logs: HabitLogRecord[] = [];
  const demoSchedules: { habitId: string; target: number; missedOffsets: number[] }[] = [
    { habitId: 'habit-brush-teeth', target: 1, missedOffsets: [4, 11] },
    { habitId: 'habit-drink-water', target: 8, missedOffsets: [1, 3, 6, 9] },
    { habitId: 'habit-practice-3d', target: 30, missedOffsets: [2, 5, 8, 12] },
    { habitId: 'habit-read-pages', target: 1, missedOffsets: [3, 7] },
    { habitId: 'habit-desk-reset', target: 1, missedOffsets: [2, 6, 10] },
    { habitId: 'habit-stretch', target: 1, missedOffsets: [5, 11] },
  ];
  for (const item of demoSchedules) {
    for (let offset = 1; offset <= 14; offset += 1) {
      if (item.missedOffsets.includes(offset)) continue;
      const dateKey = daysFromNowDateKey(-offset);
      logs.push({
        id: `demo-log-${item.habitId}-${dateKey}`,
        habitId: item.habitId,
        logDate: dateKey,
        progressValue: item.target,
        isCompleted: true,
        completedAt: daysFromNowIso(-offset),
      });
    }
  }
  return logs;
})();

export const INITIAL_LEDGER: LedgerEntry[] = [
  {
    id: 'l-1',
    label: 'Praticar 3D',
    timestampLabel: 'Hoje, 14:20',
    effectiveDate: daysFromNowDateKey(0),
    amount: 25,
    eventType: 'habit',
  },
  {
    id: 'l-2',
    label: 'Bônus de Dia Perfeito',
    timestampLabel: 'Ontem, 23:59',
    effectiveDate: daysFromNowDateKey(-1),
    amount: 34,
    eventType: 'perfect_day',
  },
  {
    id: 'l-3',
    label: 'Penalidade (fechamento) • Beber água',
    timestampLabel: 'Ontem, 23:59',
    effectiveDate: daysFromNowDateKey(-1),
    amount: -5,
    eventType: 'penalty',
  },
];

// 12 columns x 5 rows = 60 cells matching the Stitch consistency heatmap intensity pattern
export const HEATMAP_CELLS: number[] = [
  0, 1, 2, 3, 0, 1, 2, 2, 3, 1, 3, 3,
  1, 2, 3, 3, 1, 0, 1, 3, 2, 3, 2, 3,
  0, 0, 1, 2, 3, 2, 3, 3, 1, 2, 3, 2,
  2, 3, 3, 0, 1, 2, 1, 2, 3, 3, 3, 1,
  1, 2, 0, 1, 3, 3, 2, 3, 3, 2, 3, 3,
];
