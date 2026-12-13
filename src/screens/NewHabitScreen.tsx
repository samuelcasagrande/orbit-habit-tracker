import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../assets/clay';
import { HabitIconBadge } from '../components/habits/HabitIconBadge';
import { HabitIconPickerModal } from '../components/habits/HabitIconPickerModal';
import { SchedulePicker } from '../components/habits/SchedulePicker';
import { useOrbit } from '../context/OrbitContext';
import { createDefaultSchedule, validateHabitSchedule } from '../engine/scheduleEngine';
import {
  DEFAULT_HABIT_ICON_SLUG,
  FALLBACK_HABIT_ICONS,
  fetchHabitIcons,
  findDefaultHabitIcon,
  getSuggestedHabitIcons,
  type HabitIcon,
} from '../services/habitIcons';
import { ATTRIBUTE_STYLES, classifyHabitAttribute } from '../utils/gamification';
import type {
  AttributeKey,
  Difficulty,
  EpicTemplate,
  Habit,
  HabitSchedule,
  HabitType,
  RecurringMode,
} from '../types/orbit';

const DIFFICULTY_PRESETS: Record<
  Difficulty,
  { reward: number; penalty: number; epicStepReward: number; epicBonus: number }
> = {
  easy: { reward: 5, penalty: 2, epicStepReward: 20, epicBonus: 200 },
  medium: { reward: 10, penalty: 5, epicStepReward: 40, epicBonus: 400 },
  hard: { reward: 20, penalty: 10, epicStepReward: 60, epicBonus: 650 },
  epic: { reward: 40, penalty: 15, epicStepReward: 80, epicBonus: 1000 },
};

const QUICK_MINUTES = [15, 30, 60];

function normalizeDifficulty(raw?: string | null): Difficulty {
  if (!raw) return 'medium';
  const lower = raw.toLowerCase();
  if (lower === 'easy' || lower === 'medium' || lower === 'hard' || lower === 'epic') {
    return lower;
  }
  if (lower === 'extreme') return 'epic';
  return 'medium';
}

export const NewHabitScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { habitId } = useParams<{ habitId?: string }>();
  const { habits, addHabit, updateHabit, deleteHabit, showToast } = useOrbit();

  const editingHabit = useMemo(
    () => (habitId ? habits.find((h) => h.id === habitId) ?? null : null),
    [habitId, habits]
  );
  const isEditMode = Boolean(editingHabit);

  const [habitType, setHabitType] = useState<HabitType>(editingHabit?.type ?? 'recurring');
  const [title, setTitle] = useState(editingHabit?.title ?? '');
  const [attribute, setAttribute] = useState<AttributeKey>(editingHabit?.attribute ?? 'vitality');
  const [manualAttribute, setManualAttribute] = useState(Boolean(editingHabit));

  // Supabase-backed Habit Icons (strictly defaults to 'orbit_default' unless user picks one)
  const [habitIcons, setHabitIcons] = useState<HabitIcon[]>(FALLBACK_HABIT_ICONS);
  const [selectedIconSlug, setSelectedIconSlug] = useState<string>(
    editingHabit?.iconSlug || DEFAULT_HABIT_ICON_SLUG
  );
  const [iconModalOpen, setIconModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchHabitIcons().then((list) => {
      if (!active) return;
      setHabitIcons(list);
      if (!editingHabit) {
        const def = findDefaultHabitIcon(list);
        setSelectedIconSlug((prev) => (prev === DEFAULT_HABIT_ICON_SLUG ? def.slug : prev));
      }
    });
    return () => {
      active = false;
    };
  }, [editingHabit]);

  const suggestedIcons = useMemo(() => {
    const baseSuggestions = getSuggestedHabitIcons(title, habitIcons, 5);
    if (!baseSuggestions.some((i) => i.slug === selectedIconSlug)) {
      const picked = habitIcons.find((i) => i.slug === selectedIconSlug);
      if (picked) {
        return [picked, ...baseSuggestions.slice(0, 4)];
      }
    }
    return baseSuggestions;
  }, [title, habitIcons, selectedIconSlug]);

  // Recurring mode state
  const [recurringMode, setRecurringMode] = useState<RecurringMode>(
    editingHabit && editingHabit.type === 'recurring'
      ? (editingHabit.completionMode as RecurringMode)
      : 'counter'
  );
  const [counterTarget, setCounterTarget] = useState(
    editingHabit && editingHabit.completionMode === 'counter' ? editingHabit.targetValue : 8
  );
  const [counterUnit, setCounterUnit] = useState(
    editingHabit && editingHabit.completionMode === 'counter' ? editingHabit.unit ?? 'copos' : 'copos'
  );
  const [timerMinutes, setTimerMinutes] = useState(
    editingHabit && editingHabit.completionMode === 'timer' ? editingHabit.targetValue : 30
  );
  const [schedule, setSchedule] = useState<HabitSchedule>(() => createDefaultSchedule(editingHabit));
  const [showScheduleValidation, setShowScheduleValidation] = useState(false);

  // Epic quest template state
  const [epicTemplate, setEpicTemplate] = useState<EpicTemplate>(
    editingHabit && editingHabit.type === 'epic'
      ? (editingHabit.completionMode as EpicTemplate)
      : 'modules'
  );
  const [moduleCount, setModuleCount] = useState(
    editingHabit && editingHabit.completionMode === 'modules' ? editingHabit.targetValue : 12
  );
  const [milestones, setMilestones] = useState<string[]>(
    editingHabit && editingHabit.completionMode === 'milestones' && editingHabit.steps?.length
      ? editingHabit.steps.map((s) => s.title)
      : ['Definir escopo do projeto', 'Montar primeira versão', 'Revisão e publicação']
  );
  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [targetHours, setTargetHours] = useState(
    editingHabit && editingHabit.completionMode === 'hours' ? editingHabit.targetValue : 20
  );

  // Difficulty & Economy
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    normalizeDifficulty(editingHabit?.difficulty)
  );
  const [rewardCoins, setRewardCoins] = useState(editingHabit?.rewardCoins ?? 10);
  const [penaltyCoins, setPenaltyCoins] = useState(editingHabit?.penaltyCoins ?? 5);
  const [completionBonus, setCompletionBonus] = useState(editingHabit?.completionBonusCoins ?? 500);

  // Sync all form fields when editingHabit hydrates asynchronously or habitId changes
  useEffect(() => {
    if (!editingHabit) return;
    setHabitType(editingHabit.type);
    setTitle(editingHabit.title);
    setAttribute(editingHabit.attribute);
    setManualAttribute(true);
    setSelectedIconSlug(editingHabit.iconSlug || DEFAULT_HABIT_ICON_SLUG);
    setDifficulty(normalizeDifficulty(editingHabit.difficulty));
    setRewardCoins(editingHabit.rewardCoins);
    setPenaltyCoins(editingHabit.penaltyCoins);
    setCompletionBonus(editingHabit.completionBonusCoins ?? 500);

    if (editingHabit.type === 'recurring') {
      setRecurringMode(editingHabit.completionMode as RecurringMode);
      if (editingHabit.completionMode === 'counter') {
        setCounterTarget(editingHabit.targetValue);
        setCounterUnit(editingHabit.unit ?? 'copos');
      } else if (editingHabit.completionMode === 'timer') {
        setTimerMinutes(editingHabit.targetValue);
      }
      setSchedule(createDefaultSchedule(editingHabit));
    } else {
      setEpicTemplate(editingHabit.completionMode as EpicTemplate);
      if (editingHabit.completionMode === 'modules') {
        setModuleCount(editingHabit.targetValue);
      } else if (editingHabit.completionMode === 'milestones' && editingHabit.steps?.length) {
        setMilestones(editingHabit.steps.map((s) => s.title));
      } else if (editingHabit.completionMode === 'hours') {
        setTargetHours(editingHabit.targetValue);
      }
    }
  }, [editingHabit]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!manualAttribute) {
      const detected = classifyHabitAttribute(val);
      if (detected) setAttribute(detected);
    }
  };

  const handleSwitchType = (nextType: HabitType) => {
    setHabitType(nextType);
    if (nextType === 'epic') {
      setRewardCoins(DIFFICULTY_PRESETS[difficulty].epicStepReward);
      setCompletionBonus(DIFFICULTY_PRESETS[difficulty].epicBonus);
    } else {
      setRewardCoins(DIFFICULTY_PRESETS[difficulty].reward);
      setPenaltyCoins(DIFFICULTY_PRESETS[difficulty].penalty);
    }
  };

  const handleSelectDifficulty = (diff: Difficulty) => {
    setDifficulty(diff);
    const preset = DIFFICULTY_PRESETS[diff];
    if (habitType === 'epic') {
      setRewardCoins(preset.epicStepReward);
      setCompletionBonus(preset.epicBonus);
    } else {
      setRewardCoins(preset.reward);
      setPenaltyCoins(preset.penalty);
    }
  };

  const handleAddMilestone = () => {
    const trimmed = newMilestoneText.trim();
    if (!trimmed) return;
    setMilestones((prev) => [...prev, trimmed]);
    setNewMilestoneText('');
  };

  const handleDelete = () => {
    if (!editingHabit) return;
    if (window.confirm(t('newHabit.confirmDelete', { title: editingHabit.title }))) {
      deleteHabit(editingHabit.id);
      showToast(t('newHabit.deletedToast', { title: editingHabit.title }));
      navigate('/');
    }
  };

  const handleSave = () => {
    const cleanTitle = title.trim() || (habitType === 'epic' ? 'Nova Missão Épica' : 'Novo Hábito');

    let payload: Omit<Habit, 'id'>;

    if (habitType === 'recurring') {
      const scheduleErr = validateHabitSchedule(schedule);
      if (scheduleErr) {
        setShowScheduleValidation(true);
        showToast(t(`schedule.errors.${scheduleErr}`));
        return;
      }

      const syncedWeekdays =
        schedule.frequency === 'daily'
          ? [0, 1, 2, 3, 4, 5, 6]
          : schedule.frequency === 'weekly' ||
              (schedule.frequency === 'custom' && schedule.customUnit === 'week')
            ? schedule.weekdays
            : [];

      payload = {
        title: cleanTitle,
        iconSlug: selectedIconSlug,
        type: 'recurring',
        attribute,
        completionMode: recurringMode,
        targetValue:
          recurringMode === 'counter' ? counterTarget : recurringMode === 'timer' ? timerMinutes : 1,
        currentValue: 0,
        unit:
          recurringMode === 'counter'
            ? counterUnit.trim() || 'x'
            : recurringMode === 'timer'
              ? 'min'
              : undefined,
        recurrenceDays: syncedWeekdays,
        reminderTime: schedule.dueTime ?? undefined,
        schedule,
        difficulty,
        rewardCoins,
        penaltyCoins,
        isCompletedToday: false,
      };
    } else {
      const steps =
        epicTemplate === 'modules'
          ? Array.from({ length: moduleCount }, (_, i) => ({
              id: `step-${i + 1}`,
              title: `Módulo ${i + 1}`,
              isCompleted: false,
              rewardCoins,
            }))
          : epicTemplate === 'milestones'
            ? (milestones.length ? milestones : ['Etapa 1']).map((m, i) => ({
                id: `ms-${i + 1}`,
                title: m,
                isCompleted: false,
                rewardCoins,
              }))
            : undefined;

      payload = {
        title: cleanTitle,
        iconSlug: selectedIconSlug,
        type: 'epic',
        attribute,
        completionMode: epicTemplate,
        targetValue:
          epicTemplate === 'modules'
            ? moduleCount
            : epicTemplate === 'milestones'
              ? (steps?.length ?? 1)
              : targetHours,
        currentValue: 0,
        recurrenceDays: [],
        difficulty,
        rewardCoins,
        penaltyCoins: 0,
        completionBonusCoins: completionBonus,
        isCompletedToday: false,
        steps,
      };
    }

    if (editingHabit) {
      updateHabit(editingHabit.id, payload);
      showToast(t('newHabit.updatedToast', { title: cleanTitle }));
    } else {
      addHabit(payload);
      showToast(`"${cleanTitle}" salvo!`);
    }
    navigate('/');
  };

  return (
    <div className="min-h-dvh bg-surface gemini-top-glow text-on-surface flex flex-col">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col relative">
        {/* Contextual Header + Top Segmented Control */}
        <header className="px-page-margin pt-gutter-xl pb-gutter-md flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-md">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Voltar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container border border-outline-variant text-on-surface transition-colors duration-state-change hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-headline-md">arrow_back</span>
            </button>
            <h1 className="font-headline text-headline-md text-on-surface">
              {isEditMode
                ? habitType === 'epic'
                  ? t('newHabit.editTitleEpic')
                  : t('newHabit.editTitle')
                : habitType === 'epic'
                  ? t('newHabit.titleEpic')
                  : t('newHabit.title')}
            </h1>
            {isEditMode ? (
              <button
                type="button"
                onClick={handleDelete}
                aria-label={t('newHabit.deleteHabit')}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container border border-error/35 text-error hover:bg-error-container/30 transition-colors"
              >
                <span className="material-symbols-outlined text-title-md">delete</span>
              </button>
            ) : (
              <div className="w-10" aria-hidden="true" />
            )}
          </div>

          {/* Segmented Control: Hábito Recorrente vs Missão Épica */}
          <div
            role="tablist"
            aria-label="Tipo de objetivo"
            className="grid grid-cols-2 gap-gutter-xs rounded-full bg-surface-container border border-outline-variant p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={habitType === 'recurring'}
              onClick={() => handleSwitchType('recurring')}
              className={`rounded-full px-3 py-2 font-label text-label-sm transition-colors duration-state-change ${
                habitType === 'recurring'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('newHabit.recurringTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={habitType === 'epic'}
              onClick={() => handleSwitchType('epic')}
              className={`rounded-full px-3 py-2 font-label text-label-sm transition-colors duration-state-change ${
                habitType === 'epic'
                  ? 'bg-criacao text-on-criacao'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('newHabit.epicTab')}
            </button>
          </div>
        </header>

        {/* Main Form */}
        <main className="flex-1 px-page-margin pb-28 flex flex-col gap-gutter-xl">
          {/* Habit / Quest Title + Smart Icon Suggestion Strip */}
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="habit-name-input" className="font-label text-label-sm text-on-surface-variant">
                {habitType === 'epic' ? t('newHabit.epicNameLabel') : t('newHabit.nameLabel')}
              </label>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setIconModalOpen(true)}
                  aria-label={t('habitIcons.chooseIcon')}
                  className="shrink-0 rounded-full p-[3px] border-2 border-[#60A5FA]/70 hover:border-[#60A5FA] bg-surface-container transition-colors"
                >
                  <HabitIconBadge slug={selectedIconSlug} icons={habitIcons} size={42} shape="circle" />
                </button>
                <input
                  id="habit-name-input"
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder={
                    habitType === 'epic'
                      ? t('newHabit.epicNamePlaceholder')
                      : t('newHabit.namePlaceholder')
                  }
                  className="flex-1 min-w-0 rounded-md bg-surface-container border border-outline-variant px-gutter-lg py-3 font-title text-title-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
                />
              </div>
            </div>

            {/* Compact Horizontal Strip of Top 4-5 Matching Icons + "Ver todos" Button */}
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-2 -mx-2 flex-1 min-w-0">
                {suggestedIcons.map((icon) => {
                  const isSelected = icon.slug === selectedIconSlug;
                  return (
                    <button
                      key={icon.slug}
                      type="button"
                      onClick={() => setSelectedIconSlug(icon.slug)}
                      title={icon.label}
                      aria-label={icon.label}
                      aria-pressed={isSelected}
                      className={`shrink-0 rounded-full p-[3px] border-2 transition-colors duration-state-change active:scale-95 ${
                        isSelected
                          ? 'border-[#60A5FA] bg-[#60A5FA]/15'
                          : 'border-transparent opacity-75 hover:opacity-100 hover:border-outline-variant'
                      }`}
                    >
                      <HabitIconBadge slug={icon.slug} icons={habitIcons} size={38} shape="circle" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIconModalOpen(true)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-surface-container-high border border-outline-variant px-3 py-1.5 font-label text-label-sm text-intelecto hover:border-intelecto/40 transition-colors"
              >
                <span>{t('habitIcons.seeAll')}</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  grid_view
                </span>
              </button>
            </div>
          </section>

          {/* RPG Attribute Selector (100% opacity active, 40% opacity inactive per PROJECT_SPEC.md) */}
          <section aria-label={t('newHabit.rpgAttribute')} className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant">
                {t('newHabit.rpgAttribute')}
              </span>
              {!manualAttribute && (
                <span className="font-label text-label-sm text-intelecto">
                  {t('newHabit.autoDetected')}
                </span>
              )}
            </div>
            <div role="radiogroup" aria-label="Escolher atributo" className="grid grid-cols-4 gap-gutter-xs">
              {(['vitality', 'intellect', 'order', 'creation'] as AttributeKey[]).map((key) => {
                const active = attribute === key;
                const styles = ATTRIBUTE_STYLES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setAttribute(key);
                      setManualAttribute(true);
                    }}
                    className={`rounded-full border px-2 py-2 font-label text-label-sm text-center transition-opacity duration-state-change ${
                      active ? styles.activePill : styles.inactivePill
                    }`}
                  >
                    {t(`attributes.${key}`)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* CONDITIONAL BLOCK A: RECURRING HABIT */}
          {habitType === 'recurring' && (
            <>
              {/* How will you complete it? (3 segmented cards — never a dropdown) */}
              <section aria-label={t('newHabit.howComplete')} className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('newHabit.howComplete')}
                </span>

                <div role="radiogroup" aria-label="Modo de conclusão" className="grid grid-cols-3 gap-gutter-sm">
                  {(
                    [
                      { key: 'check', icon: 'check_circle', label: t('newHabit.checkMode') },
                      { key: 'counter', icon: 'exposure_plus_1', label: t('newHabit.counterMode') },
                      { key: 'timer', icon: 'timer', label: t('newHabit.timerMode') },
                    ] as const
                  ).map((mode) => {
                    const active = recurringMode === mode.key;
                    return (
                      <button
                        key={mode.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setRecurringMode(mode.key)}
                        className={`flex flex-col items-center justify-center gap-gutter-xs rounded-md border p-gutter-md transition-colors duration-state-change ${
                          active
                            ? 'bg-intelecto-container/50 border-intelecto active-mode-glow text-on-surface'
                            : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-headline-md ${
                            active ? 'text-intelecto' : ''
                          }`}
                          aria-hidden="true"
                        >
                          {mode.icon}
                        </span>
                        <span className="font-label text-label-sm text-center">{mode.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Conditional Sub-Input: Counter */}
                {recurringMode === 'counter' && (
                  <div className="rounded-lg bg-surface-container border border-intelecto/30 p-gutter-lg flex items-center justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setCounterTarget((v) => Math.max(1, v - 1))}
                        aria-label="Diminuir meta"
                        className="h-9 w-9 rounded-full bg-surface-container-high border border-outline-variant text-on-surface flex items-center justify-center hover:border-intelecto active:scale-95 transition-transform duration-state-change"
                      >
                        <span className="material-symbols-outlined text-title-md">remove</span>
                      </button>
                      <span className="font-headline text-headline-md text-intelecto tabular-nums min-w-[2.5ch] text-center">
                        {counterTarget}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCounterTarget((v) => v + 1)}
                        aria-label="Aumentar meta"
                        className="h-9 w-9 rounded-full bg-intelecto-container border border-intelecto/40 text-on-intelecto-container flex items-center justify-center hover:bg-primary hover:text-on-primary active:scale-95 transition-transform duration-state-change"
                      >
                        <span className="material-symbols-outlined text-title-md">add</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-gutter-sm flex-1 max-w-[140px]">
                      <label htmlFor="unit-input" className="sr-only">
                        Unidade
                      </label>
                      <input
                        id="unit-input"
                        type="text"
                        value={counterUnit}
                        onChange={(e) => setCounterUnit(e.target.value)}
                        placeholder={t('newHabit.unitPlaceholder')}
                        className="w-full rounded-md bg-surface-container-high border border-outline-variant px-3 py-2 font-body text-body-md text-on-surface text-center focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Conditional Sub-Input: Timer (same styling + quick chips 15m, 30m, 60m) */}
                {recurringMode === 'timer' && (
                  <div className="rounded-lg bg-surface-container border border-intelecto/30 p-gutter-lg flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between gap-gutter-md">
                      <div className="flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => setTimerMinutes((v) => Math.max(5, v - 5))}
                          aria-label="Diminuir minutos"
                          className="h-9 w-9 rounded-full bg-surface-container-high border border-outline-variant text-on-surface flex items-center justify-center hover:border-intelecto active:scale-95 transition-transform duration-state-change"
                        >
                          <span className="material-symbols-outlined text-title-md">remove</span>
                        </button>
                        <span className="font-headline text-headline-md text-intelecto tabular-nums min-w-[2.5ch] text-center">
                          {timerMinutes}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTimerMinutes((v) => v + 5)}
                          aria-label="Aumentar minutos"
                          className="h-9 w-9 rounded-full bg-intelecto-container border border-intelecto/40 text-on-intelecto-container flex items-center justify-center hover:bg-primary hover:text-on-primary active:scale-95 transition-transform duration-state-change"
                        >
                          <span className="material-symbols-outlined text-title-md">add</span>
                        </button>
                      </div>

                      <span className="rounded-md bg-surface-container-high border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface">
                        {t('newHabit.minutesLabel')}
                      </span>
                    </div>

                    <div className="flex items-center gap-gutter-sm">
                      {QUICK_MINUTES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setTimerMinutes(m)}
                          className={`flex-1 rounded-full py-1.5 font-label text-label-sm tabular-nums border transition-colors ${
                            timerMinutes === m
                              ? 'bg-intelecto-container border-intelecto/50 text-on-intelecto-container'
                              : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Asana-style Due Date, Time, Validity Range & Recurrence Picker */}
              <SchedulePicker
                value={schedule}
                onChange={setSchedule}
                showValidation={showScheduleValidation}
              />
            </>
          )}

          {/* CONDITIONAL BLOCK B: EPIC QUEST STRUCTURE */}
          {habitType === 'epic' && (
            <section
              aria-label={t('newHabit.epicStructure')}
              className="flex flex-col gap-gutter-md rounded-lg bg-surface-container border border-criacao/35 p-gutter-lg"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs text-criacao">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-title-md"
                    aria-hidden="true"
                  >
                    auto_fix_high
                  </span>
                  <span className="font-label text-label-sm text-criacao">
                    {t('newHabit.epicStructure')}
                  </span>
                </span>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('home.longTerm')}
                </span>
              </div>

              {/* 3 Template Selectors */}
              <div className="grid grid-cols-3 gap-gutter-xs">
                {(
                  [
                    { key: 'modules', label: t('newHabit.byModules') },
                    { key: 'milestones', label: t('newHabit.freeMilestones') },
                    { key: 'hours', label: t('newHabit.accumulatedHours') },
                  ] as const
                ).map((tpl) => {
                  const active = epicTemplate === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => setEpicTemplate(tpl.key)}
                      className={`rounded-md border py-2 px-2 text-center font-label text-label-sm transition-colors duration-state-change ${
                        active
                          ? 'bg-criacao-container/70 border-criacao/60 text-on-criacao-container'
                          : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              {/* Template 1: By Modules */}
              {epicTemplate === 'modules' && (
                <div className="rounded-md bg-surface-container-high border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-body text-body-md text-on-surface">
                      {t('newHabit.modulesCount')}
                    </span>
                    <div className="flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setModuleCount((c) => Math.max(2, c - 1))}
                        className="h-8 w-8 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-body-md">remove</span>
                      </button>
                      <span className="font-headline text-title-md text-criacao tabular-nums min-w-[2ch] text-center">
                        {moduleCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setModuleCount((c) => Math.min(50, c + 1))}
                        className="h-8 w-8 rounded-full bg-criacao-container border border-criacao/40 text-on-criacao-container flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-body-md">add</span>
                      </button>
                    </div>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {t('newHabit.modulesPreview', { count: moduleCount })}
                  </p>
                </div>
              )}

              {/* Template 2: Free Milestones */}
              {epicTemplate === 'milestones' && (
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    {milestones.map((ms, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-gutter-sm rounded-md bg-surface-container-high border border-outline-variant px-gutter-md py-2"
                      >
                        <span className="font-body text-body-md text-on-surface truncate">
                          {idx + 1}. {ms}
                        </span>
                        <button
                          type="button"
                          onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Remover etapa"
                          className="text-on-surface-variant hover:text-error transition-colors"
                        >
                          <span className="material-symbols-outlined text-title-md">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <input
                      type="text"
                      value={newMilestoneText}
                      onChange={(e) => setNewMilestoneText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddMilestone();
                        }
                      }}
                      placeholder={t('newHabit.milestonePlaceholder')}
                      className="flex-1 rounded-md bg-surface-container-high border border-outline-variant px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-criacao focus:ring-1 focus:ring-criacao focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddMilestone}
                      className="rounded-full bg-criacao-container border border-criacao/40 px-3.5 py-2 font-label text-label-sm text-on-criacao-container hover:bg-criacao hover:text-on-criacao transition-colors"
                    >
                      {t('newHabit.addMilestone')}
                    </button>
                  </div>
                </div>
              )}

              {/* Template 3: Accumulated Hours */}
              {epicTemplate === 'hours' && (
                <div className="rounded-md bg-surface-container-high border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
                  <span className="font-body text-body-md text-on-surface">
                    {t('newHabit.targetHours')}
                  </span>
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setTargetHours((h) => Math.max(1, h - 1))}
                      className="h-8 w-8 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">remove</span>
                    </button>
                    <span className="font-headline text-title-md text-criacao tabular-nums">
                      {targetHours} {t('newHabit.hoursUnit')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTargetHours((h) => h + 1)}
                      className="h-8 w-8 rounded-full bg-criacao-container border border-criacao/40 text-on-criacao-container flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">add</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Difficulty & Economy Card */}
          <section
            aria-label={t('newHabit.difficultyAndEconomy')}
            className="flex flex-col gap-gutter-md rounded-lg bg-surface-container border border-outline-variant p-gutter-lg"
          >
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('newHabit.difficultyAndEconomy')}
            </span>

            <div className="grid grid-cols-4 gap-gutter-xs">
              {(['easy', 'medium', 'hard', 'epic'] as Difficulty[]).map((diff) => {
                const active = difficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => handleSelectDifficulty(diff)}
                    className={`rounded-full border py-1.5 px-2 font-label text-label-sm transition-colors duration-state-change ${
                      active
                        ? 'bg-intelecto-container border-intelecto/40 text-on-intelecto-container'
                        : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {t(`difficulty.${diff}`)}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              {/* Reward Stepper */}
              <div className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-high border border-moeda/30 p-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {habitType === 'epic' ? t('newHabit.perStepReward') : t('newHabit.reward')}
                </span>
                <div className="flex items-center justify-between gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setRewardCoins((v) => Math.max(1, v - 1))}
                    aria-label="Diminuir recompensa"
                    className="h-7 w-7 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-body-md">remove</span>
                  </button>
                  <span className="inline-flex items-center gap-1 font-label text-label-lg text-moeda tabular-nums">
                    +{rewardCoins}
                    <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-5 w-5 shrink-0" />
                  </span>
                  <button
                    type="button"
                    onClick={() => setRewardCoins((v) => v + 1)}
                    aria-label="Aumentar recompensa"
                    className="h-7 w-7 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-body-md">add</span>
                  </button>
                </div>
              </div>

              {/* Penalty (Recurring) OR Completion Bonus (Epic Quest) */}
              {habitType === 'recurring' ? (
                <div className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-high border border-error/30 p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t('newHabit.withoutShield')}
                  </span>
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => setPenaltyCoins((v) => Math.max(0, v - 1))}
                      aria-label="Diminuir penalidade"
                      className="h-7 w-7 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">remove</span>
                    </button>
                    <span className="inline-flex items-center gap-1 font-label text-label-lg text-error tabular-nums">
                      -{penaltyCoins}
                      <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-5 w-5 shrink-0" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setPenaltyCoins((v) => v + 1)}
                      aria-label="Aumentar penalidade"
                      className="h-7 w-7 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">add</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-high border border-lendario/35 p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t('newHabit.completionBonus')}
                  </span>
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => setCompletionBonus((v) => Math.max(50, v - 50))}
                      aria-label="Diminuir bônus"
                      className="h-7 w-7 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">remove</span>
                    </button>
                    <span className="inline-flex items-center gap-1 font-label text-label-lg text-lendario tabular-nums">
                      +{completionBonus}
                      <img src={CLAY_ASSETS.clayCoin} alt={t('currency')} className="h-5 w-5 shrink-0" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setCompletionBonus((v) => v + 50)}
                      aria-label="Aumentar bônus"
                      className="h-7 w-7 rounded-full bg-surface-container border border-outline-variant text-on-surface flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">add</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Fixed Bottom CTA */}
        <footer className="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-20 bg-surface/95 backdrop-blur-sm border-t border-outline-variant px-page-margin py-gutter-lg">
          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center rounded-full bg-primary px-5 py-3.5 text-on-primary transition-colors duration-state-change hover:bg-intelecto active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
          >
            <span className="font-label text-label-lg">
              {isEditMode
                ? t('newHabit.updateHabit')
                : habitType === 'epic'
                  ? t('newHabit.saveEpic')
                  : t('newHabit.saveHabit')}
            </span>
          </button>
        </footer>
      </div>

      <HabitIconPickerModal
        open={iconModalOpen}
        onClose={() => setIconModalOpen(false)}
        icons={habitIcons}
        selectedSlug={selectedIconSlug}
        onSelect={(slug) => setSelectedIconSlug(slug)}
      />
    </div>
  );
};
