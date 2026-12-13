-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Stores failed admin logins so the lockout works across all of Vercel's servers.
create table if not exists public.admin_login_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists admin_login_attempts_lookup
  on public.admin_login_attempts (ip_hash, created_at desc);

-- Row Level Security ON with no policies = the public key can never read or write this table.
-- Only the server (service-role key) can.
alter table public.admin_login_attempts enable row level security;
