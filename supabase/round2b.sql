-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Adds the tables for News/Offers and "Suggest a tool".

-- 1. Offers. Visitors can only read the ones you have published.
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  tool_slug text,
  title text not null,
  summary text,
  kind text not null default 'other',
  value_text text,
  starts_on date,
  ends_on date,
  source_url text,
  evidence text,
  verified boolean not null default false,
  origin text not null default 'manual',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists offers_status_idx on public.offers (status, published_at desc);
create index if not exists offers_tool_idx on public.offers (tool_slug);
alter table public.offers enable row level security;
drop policy if exists "public can read published offers" on public.offers;
create policy "public can read published offers" on public.offers
  for select using (status = 'published');

-- 2. Suggestions from visitors (a tool or an offer). Only your server can read or write these.
create table if not exists public.tool_suggestions (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'tool',
  name text not null,
  url text,
  note text,
  status text not null default 'new',
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists tool_suggestions_status_idx on public.tool_suggestions (status, created_at desc);
alter table public.tool_suggestions enable row level security;
