-- Orbit Habit Gamification PWA — Coin Ledger Effective Date & Streak Backfill
-- Adds `effective_date` to `public.coin_ledger` so overnight rollover penalties are attributed
-- to the day that was actually evaluated instead of the following day's 00:xx timestamp.

alter table public.coin_ledger
  add column if not exists effective_date date not null default current_date;

-- Backfill existing rows using user's local calendar date (falling back to America/Sao_Paulo),
-- shifting overnight (00:00-05:59 local) rollover closing events back to the previous day.
update public.coin_ledger cl
set effective_date = case
  when cl.event_type in ('penalty', 'shield_used', 'perfect_day')
       and extract(hour from (cl.created_at at time zone coalesce(p.timezone, 'America/Sao_Paulo'))) < 6
    then ((cl.created_at at time zone coalesce(p.timezone, 'America/Sao_Paulo'))::date - interval '1 day')::date
  else (cl.created_at at time zone coalesce(p.timezone, 'America/Sao_Paulo'))::date
end
from public.profiles p
where p.id = cl.user_id;

create index if not exists idx_coin_ledger_user_effective_date
  on public.coin_ledger(user_id, effective_date desc, created_at desc);

comment on column public.coin_ledger.effective_date is
  'Calendar date (YYYY-MM-DD) this ledger event belongs to (previous day for overnight daily rollover penalties/bonuses).';
