-- ============================================================
-- GSTGuard — Migration 002: Indexes & RLS hardening
-- Run after 001_init.sql
-- ============================================================

-- ── Performance indexes ───────────────────────────────────────────────────────

-- Primary dashboard query: user's records sorted by date
create index if not exists idx_analysis_user_date
  on public.analysis_records(user_id, processed_at desc);

-- Filter by ITC status (reports page)
create index if not exists idx_analysis_itc_status
  on public.analysis_records(user_id, itc_status);

-- Filter invoices with errors for compliance alerts
create index if not exists idx_analysis_errors
  on public.analysis_records(user_id, flag_errors)
  where flag_errors > 0;

-- Stripe customer lookup in webhook handler
create index if not exists idx_profiles_stripe_customer
  on public.profiles(stripe_customer_id)
  where stripe_customer_id is not null;

-- Email lookup for auth
create index if not exists idx_profiles_email
  on public.profiles(email);

-- ── Additional RLS policies ───────────────────────────────────────────────────

-- Ensure no policy allows insert to profiles from client
-- (Profiles are only created via the handle_new_user trigger)
drop policy if exists "profiles_insert_own" on public.profiles;

-- Users can delete their own analysis records (GDPR right to erasure)
drop policy if exists "records_delete_own" on public.analysis_records;
create policy "records_delete_own" on public.analysis_records
  for delete using (auth.uid() = user_id);

-- ── Materialized view: monthly ITC summary (optional, refresh via cron) ───────
create materialized view if not exists public.monthly_itc_summary as
  select
    user_id,
    date_trunc('month', processed_at) as month,
    count(*)                          as invoice_count,
    sum(eligible_itc)                 as total_eligible,
    sum(blocked_itc)                  as total_blocked,
    sum(pending_itc)                  as total_pending,
    sum(total_gst)                    as total_gst_paid
  from public.analysis_records
  group by user_id, date_trunc('month', processed_at);

create unique index if not exists idx_monthly_itc_summary_unique
  on public.monthly_itc_summary(user_id, month);

-- RLS on materialized view (via security definer function — views don't support RLS directly)
-- Users access this only through the API layer with service role.

-- ── Refresh function (call from Supabase Edge Function cron) ─────────────────
create or replace function public.refresh_monthly_summary()
returns void language plpgsql security definer
as $$
begin
  refresh materialized view concurrently public.monthly_itc_summary;
end;
$$;

-- ── Audit: confirm all tables have RLS enabled ────────────────────────────────
do $$
begin
  -- This will raise if RLS is accidentally disabled
  if not (
    select relrowsecurity
    from   pg_class
    where  relname = 'profiles'
    and    relnamespace = 'public'::regnamespace
  ) then
    raise exception 'RLS is not enabled on profiles table!';
  end if;

  if not (
    select relrowsecurity
    from   pg_class
    where  relname = 'analysis_records'
    and    relnamespace = 'public'::regnamespace
  ) then
    raise exception 'RLS is not enabled on analysis_records table!';
  end if;
end;
$$;
