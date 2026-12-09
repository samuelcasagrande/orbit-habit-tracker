-- Orbit Habit Gamification PWA — Initial Postgres Schema & Strict RLS Policies
-- Run this script in the Supabase SQL Editor (Project -> SQL Editor -> New Query)

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Explorador',
  age integer check (age is null or (age >= 10 and age <= 120)),
  avatar_config jsonb not null default '{
    "gender": "male",
    "skinTone": "#DCA77D",
    "hairColor": "#1F1F24",
    "beard": "none",
    "accessory": "none"
  }'::jsonb,
  language text not null default 'pt-BR' check (language in ('pt-BR', 'en', 'es')),
  coins integer not null default 0 check (coins >= 0),
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  streak_shields integer not null default 1 check (streak_shields >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  perfect_days_count integer not null default 0 check (perfect_days_count >= 0),
  last_rollover_date date not null default current_date,
  attribute_xp jsonb not null default '{
    "vitality": { "key": "vitality", "level": 1, "progressPercent": 0, "xp": 0 },
    "intellect": { "key": "intellect", "level": 1, "progressPercent": 0, "xp": 0 },
    "order": { "key": "order", "level": 1, "progressPercent": 0, "xp": 0 },
    "creation": { "key": "creation", "level": 1, "progressPercent": 0, "xp": 0 }
  }'::jsonb,
  notification_prefs jsonb not null default '{
    "habitReminders": true,
    "streakRiskAlert": true,
    "perfectDaySummary": false
  }'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create a profile row when a new auth.users entry is registered
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'Explorador'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. HABITS (Recurring Habits & Epic Quests)
-- ============================================================================
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  type text not null check (type in ('recurring', 'epic')),
  attribute text not null check (attribute in ('vitality', 'intellect', 'order', 'creation')),
  completion_mode text not null check (completion_mode in ('check', 'counter', 'timer', 'modules', 'milestones', 'hours')),
  target_value numeric not null default 1 check (target_value > 0),
  unit text,
  recurrence_days integer[] not null default '{}',
  reminder_time time,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard', 'epic')),
  reward_coins integer not null default 10 check (reward_coins >= 0),
  penalty_coins integer not null default 0 check (penalty_coins >= 0),
  completion_bonus_coins integer not null default 0 check (completion_bonus_coins >= 0),
  completion_bonus_claimed boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_habits_user_id on public.habits(user_id);

alter table public.habits enable row level security;

drop policy if exists "Users manage own habits" on public.habits;
create policy "Users manage own habits"
  on public.habits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 3. HABIT STEPS (Epic Quest Modules & Custom Milestones)
-- ============================================================================
create table if not exists public.habit_steps (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  step_order integer not null default 0,
  reward_coins integer not null default 0 check (reward_coins >= 0),
  is_completed boolean not null default false,
  completed_at timestamptz
);

create index if not exists idx_habit_steps_habit_id on public.habit_steps(habit_id);
create index if not exists idx_habit_steps_user_id on public.habit_steps(user_id);

alter table public.habit_steps enable row level security;

drop policy if exists "Users manage own habit steps" on public.habit_steps;
create policy "Users manage own habit steps"
  on public.habit_steps for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 4. HABIT LOGS (Daily Completion Progress & Hours Sessions)
-- ============================================================================
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  progress_value numeric not null default 0 check (progress_value >= 0),
  is_completed boolean not null default false,
  completed_at timestamptz,
  unique (habit_id, log_date)
);

create index if not exists idx_habit_logs_user_date on public.habit_logs(user_id, log_date desc);

alter table public.habit_logs enable row level security;

drop policy if exists "Users manage own habit logs" on public.habit_logs;
create policy "Users manage own habit logs"
  on public.habit_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 5. REWARDS (Personal Store Economy)
-- ============================================================================
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  icon_key text not null default 'milkshake',
  cost_coins integer not null check (cost_coins > 0),
  rarity text not null default 'common' check (rarity in ('common', 'rare', 'epic', 'legendary')),
  is_pinned boolean not null default false,
  is_recurring boolean not null default true,
  weekly_limit integer check (weekly_limit is null or weekly_limit > 0),
  voucher_expiry_days integer not null default 15 check (voucher_expiry_days > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_rewards_user_id on public.rewards(user_id);

alter table public.rewards enable row level security;

drop policy if exists "Users manage own rewards" on public.rewards;
create policy "Users manage own rewards"
  on public.rewards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 6. VOUCHERS (Available, Used & Expired Reward Vouchers)
-- ============================================================================
create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid references public.rewards(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_title text not null,
  reward_icon_key text not null default 'milkshake',
  status text not null default 'available' check (status in ('available', 'used', 'expired')),
  purchased_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);

create index if not exists idx_vouchers_user_status on public.vouchers(user_id, status);

alter table public.vouchers enable row level security;

drop policy if exists "Users manage own vouchers" on public.vouchers;
create policy "Users manage own vouchers"
  on public.vouchers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 7. COIN LEDGER (Audit Trail of Earnings, Bonuses, Shields & Purchases)
-- ============================================================================
create table if not exists public.coin_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  event_type text not null check (
    event_type in (
      'habit',
      'epic_step',
      'epic_bonus',
      'perfect_day',
      'penalty',
      'shield_used',
      'reward_purchase'
    )
  ),
  reference_id uuid,
  label text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_coin_ledger_user_created on public.coin_ledger(user_id, created_at desc);

alter table public.coin_ledger enable row level security;

drop policy if exists "Users manage own coin ledger" on public.coin_ledger;
create policy "Users manage own coin ledger"
  on public.coin_ledger for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
