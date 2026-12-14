-- Orbit Habit Gamification PWA — 2 Starter Streak Shields + Permanent Store Shield Item
-- 1. Sets profiles.streak_shields default to 2 for all new users.
-- 2. Adds rewards.system_item_type to mark permanent non-deletable system items ('streak_shield').
-- 3. Updates handle_new_user() trigger to grant 2 starter shields and seed the permanent Streak Shield store item.
-- 4. Backfills existing users with the permanent Streak Shield store item (80 coins default, customizable).

-- 1. Default 2 starter streak shields for new accounts
alter table public.profiles
  alter column streak_shields set default 2;

-- 2. Add system_item_type column to public.rewards
alter table public.rewards
  add column if not exists system_item_type text
  check (system_item_type is null or system_item_type in ('streak_shield'));

create unique index if not exists idx_rewards_user_system_item
  on public.rewards (user_id, system_item_type)
  where system_item_type is not null and is_active = true;

-- 3. Update handle_new_user() trigger so new signups automatically get 2 shields + permanent Store Shield
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, streak_shields)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'Explorador'), '@', 1)
    ),
    2
  )
  on conflict (id) do nothing;

  insert into public.rewards (
    user_id,
    title,
    icon_key,
    cost_coins,
    rarity,
    is_pinned,
    is_recurring,
    weekly_limit,
    voucher_expiry_days,
    is_active,
    system_item_type
  )
  select
    new.id,
    'Escudo de Sequência',
    'streak_shield',
    80,
    'rare',
    false,
    true,
    null,
    15,
    true,
    'streak_shield'
  where not exists (
    select 1 from public.rewards
    where user_id = new.id
      and system_item_type = 'streak_shield'
      and is_active = true
  );

  return new;
end;
$$;

-- 4. Backfill existing users who do not yet have the permanent Streak Shield reward in their Store
insert into public.rewards (
  user_id,
  title,
  icon_key,
  cost_coins,
  rarity,
  is_pinned,
  is_recurring,
  weekly_limit,
  voucher_expiry_days,
  is_active,
  system_item_type
)
select
  p.id,
  case
    when p.language = 'en' then 'Streak Shield'
    when p.language = 'es' then 'Escudo de Racha'
    else 'Escudo de Sequência'
  end,
  'streak_shield',
  80,
  'rare',
  false,
  true,
  null,
  15,
  true,
  'streak_shield'
from public.profiles p
where not exists (
  select 1 from public.rewards r
  where r.user_id = p.id
    and r.system_item_type = 'streak_shield'
    and r.is_active = true
);
