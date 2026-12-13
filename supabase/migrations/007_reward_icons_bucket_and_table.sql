-- Orbit Habit Gamification PWA — Reward Icons Library & Public Storage Bucket
-- Creates public.reward_icons table + public 'reward-icons' Storage bucket with public SELECT RLS.

-- ============================================================================
-- 1. REWARD ICONS TABLE
-- ============================================================================
create table if not exists public.reward_icons (
  slug text primary key,
  label text not null,
  image_url text not null,
  category text not null default 'general',
  keywords text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_reward_icons_category on public.reward_icons(category);

alter table public.reward_icons enable row level security;

grant select on public.reward_icons to anon, authenticated;

drop policy if exists "Public read access to reward icons" on public.reward_icons;
create policy "Public read access to reward icons"
  on public.reward_icons for select
  to anon, authenticated
  using (true);

-- ============================================================================
-- 2. PUBLIC SUPABASE STORAGE BUCKET FOR 3D REWARD ICONS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('reward-icons', 'reward-icons', true)
on conflict (id) do nothing;

drop policy if exists "Public read reward-icons bucket" on storage.objects;
create policy "Public read reward-icons bucket"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'reward-icons');
