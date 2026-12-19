-- FOG MODE 2.0 — Supabase schema for shared passenger reports + push subscriptions.
-- Run this whole file once in Supabase Dashboard → SQL Editor → New query → Run.

create extension if not exists pgcrypto;

-- 1) Shared passenger reports -------------------------------------------------
create table if not exists public.passenger_reports (
  id uuid primary key default gen_random_uuid(),
  station_code text not null check (station_code ~ '^[A-Z0-9]{2,6}$'),
  train_number text check (train_number is null or train_number ~ '^[0-9]{4,6}$'),
  category text not null check (category in ('platform','crowding','disruption','cleanliness','other')),
  message text not null check (char_length(message) between 1 and 280),
  crowd_level text check (crowd_level is null or crowd_level in ('Low','Moderate','High','Very high')),
  confirmations int not null default 0 check (confirmations >= 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours')
);
create index if not exists passenger_reports_station_idx
  on public.passenger_reports (station_code, expires_at desc);

alter table public.passenger_reports enable row level security;

drop policy if exists "anyone can read live reports" on public.passenger_reports;
create policy "anyone can read live reports"
  on public.passenger_reports for select
  to anon, authenticated
  using (expires_at > now());

drop policy if exists "anyone can post a report" on public.passenger_reports;
create policy "anyone can post a report"
  on public.passenger_reports for insert
  to anon, authenticated
  with check (
    char_length(message) between 1 and 280
    and expires_at <= now() + interval '3 hours'
    and confirmations = 0
  );
-- No update/delete policies: reports cannot be edited or deleted via anon key.

-- Confirm ("I see this too") via RPC so anon cannot edit other fields.
create or replace function public.confirm_passenger_report(report_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.passenger_reports
     set confirmations = confirmations + 1
   where id = report_id and expires_at > now();
$$;
revoke all on function public.confirm_passenger_report(uuid) from public;
grant execute on function public.confirm_passenger_report(uuid) to anon, authenticated;

-- 2) Push subscriptions --------------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  keys jsonb not null,
  journey jsonb not null,
  last_notified_key text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '48 hours')
);
create index if not exists push_subscriptions_expiry_idx
  on public.push_subscriptions (expires_at);

alter table public.push_subscriptions enable row level security;

drop policy if exists "anyone can save own subscription" on public.push_subscriptions;
create policy "anyone can save own subscription"
  on public.push_subscriptions for insert
  to anon, authenticated
  with check (char_length(endpoint) between 10 and 2000);
-- Browser upsert (merge-duplicates on endpoint) also needs UPDATE.
-- Endpoint URLs are unguessable capability URLs; still, no SELECT for anon,
-- so subscriptions can only be read by the server (api/push-check) using
-- the service-role key, which bypasses RLS.
drop policy if exists "anyone can refresh own subscription" on public.push_subscriptions;
create policy "anyone can refresh own subscription"
  on public.push_subscriptions for update
  to anon, authenticated
  using (true)
  with check (char_length(endpoint) between 10 and 2000);

-- Explicit Data API grants (RLS policies above still apply on top).
grant select, insert on public.passenger_reports to anon, authenticated;
grant insert, update on public.push_subscriptions to anon, authenticated;
