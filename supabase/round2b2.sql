-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Adds the tables for site settings (banner, featured tools, category names) and the admin activity log.

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "public can read site settings" on public.site_settings;
create policy "public can read site settings" on public.site_settings for select using (true);

create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists admin_log_time_idx on public.admin_log (created_at desc);
alter table public.admin_log enable row level security;
