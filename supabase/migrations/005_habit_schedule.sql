-- Orbit Habit Gamification PWA — Rich Asana-Style Schedule & One-Time Task Columns
-- Adds structured schedule JSONB and one-time completion date to public.habits.

alter table public.habits
  add column if not exists schedule_config jsonb,
  add column if not exists completed_once_at date;

comment on column public.habits.schedule_config is
  'Structured due date, start/end validity range, time, and recurrence config (none, daily, weekly, monthly, yearly, custom).';

comment on column public.habits.completed_once_at is
  'Local YYYY-MM-DD date when a non-recurring (one-time) task was completed so it stays hidden permanently afterward.';
