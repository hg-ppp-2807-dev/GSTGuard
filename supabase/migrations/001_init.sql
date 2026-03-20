-- ============================================================
-- GSTGuard — Supabase Initial Migration
-- Run via: supabase db push  OR paste in Supabase SQL editor
-- ============================================================

-- ── Extensions ────────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── profiles ──────────────────────────────────────────────────────────────────
-- Mirrors auth.users 1:1. Created via trigger on signup.
create table if not exists public.profiles (
  id              uuid        primary key references auth.users(id) on delete cascade,
  email           text        not null,
  full_name       text,
  gstin           text,
  business_name   text,
  credits_used    integer     not null default 0,
  credits_limit   integer     not null default 10,   -- Free plan: 10/month
  plan            text        not null default 'FREE' check (plan in ('FREE','PRO')),
  stripe_customer_id      text,
  stripe_subscription_id  text,
  subscription_status     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Auto-create profile on auth.users insert
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Update updated_at automatically
create or replace function public.set_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ── analysis_records ──────────────────────────────────────────────────────────
-- Stores ONLY invoice metadata — no file content, no raw OCR output.
create table if not exists public.analysis_records (
  id                uuid        primary key default uuid_generate_v4(),
  user_id           uuid        not null references public.profiles(id) on delete cascade,
  -- Invoice identifiers
  invoice_number    text        not null default '',
  supplier_name     text        not null default '',
  supplier_gstin    text        not null default '',
  invoice_date      date        not null,
  invoice_type      text        not null default 'B2B',
  -- Financial summary (metadata only)
  grand_total       numeric(14,2) not null default 0,
  total_gst         numeric(14,2) not null default 0,
  -- ITC decision
  eligible_itc      numeric(14,2) not null default 0,
  blocked_itc       numeric(14,2) not null default 0,
  pending_itc       numeric(14,2) not null default 0,
  itc_status        text        not null default 'ELIGIBLE',
  -- Compliance summary
  flag_errors       integer     not null default 0,
  flag_warnings     integer     not null default 0,
  reverse_charge    boolean     not null default false,
  -- Timestamps
  processed_at      timestamptz not null default now()
);

-- Index for dashboard queries
create index if not exists analysis_records_user_id_processed_at
  on public.analysis_records(user_id, processed_at desc);

-- ── Row Level Security ────────────────────────────────────────────────────────
alter table public.profiles       enable row level security;
alter table public.analysis_records enable row level security;

-- profiles: users can only read/update their own row
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- analysis_records: users can read/insert their own records
create policy "records_select_own" on public.analysis_records
  for select using (auth.uid() = user_id);

create policy "records_insert_own" on public.analysis_records
  for insert with check (auth.uid() = user_id);

-- Service-role bypass (used by API route with admin client)
-- Service role key bypasses RLS by default — no extra policy needed.

-- ── Monthly credit reset function ─────────────────────────────────────────────
-- Call this via a Supabase Edge Function cron on the 1st of each month.
create or replace function public.reset_monthly_credits()
returns void language plpgsql security definer
as $$
begin
  update public.profiles
  set    credits_used = 0,
         updated_at   = now();
end;
$$;

-- ── Atomic credit deduction ────────────────────────────────────────────────────
-- Used by the API route to safely deduct one credit.
-- Returns true if successful, false if already at limit.
create or replace function public.deduct_credit(p_user_id uuid)
returns boolean language plpgsql security definer
as $$
declare
  v_used   integer;
  v_limit  integer;
begin
  select credits_used, credits_limit
  into   v_used, v_limit
  from   public.profiles
  where  id = p_user_id
  for    update;

  if v_used >= v_limit then
    return false;
  end if;

  update public.profiles
  set    credits_used = credits_used + 1,
         updated_at   = now()
  where  id = p_user_id;

  return true;
end;
$$;

-- ── Stripe subscription helper ────────────────────────────────────────────────
create or replace function public.activate_pro_plan(
  p_user_id              uuid,
  p_stripe_customer_id   text,
  p_stripe_sub_id        text
)
returns void language plpgsql security definer
as $$
begin
  update public.profiles
  set
    plan                   = 'PRO',
    credits_limit          = 999999,  -- effectively unlimited
    credits_used           = 0,
    stripe_customer_id     = p_stripe_customer_id,
    stripe_subscription_id = p_stripe_sub_id,
    subscription_status    = 'active',
    updated_at             = now()
  where id = p_user_id;
end;
$$;

create or replace function public.cancel_pro_plan(p_user_id uuid)
returns void language plpgsql security definer
as $$
begin
  update public.profiles
  set
    plan                   = 'FREE',
    credits_limit          = 10,
    subscription_status    = 'canceled',
    stripe_subscription_id = null,
    updated_at             = now()
  where id = p_user_id;
end;
$$;

-- ── Seed: ensure test user gets 10 credits ────────────────────────────────────
-- (No-op in production; profiles are created via trigger)
