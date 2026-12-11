-- SchemePulse PostgreSQL Schema & Row Level Security (RLS)
-- Strictly aligned with ARCHITECTURE.md & AGENTS.md

create extension if not exists pgcrypto;

-- 1. Curated Government Schemes Table
create table if not exists public.schemes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_kn text,
  title_hi text,
  authority text not null check (authority in ('Central', 'State')),
  region text not null default 'All India',
  target_genders text[] not null default array['Female', 'Male', 'Other'],
  min_age int not null default 0 check (min_age >= 0),
  max_age int not null default 120 check (max_age >= min_age),
  requires_student boolean,
  marital_status_req text,
  education_levels text[],
  max_annual_income numeric not null,
  benefit_summary text not null,
  benefit_value_numeric numeric not null default 0,
  deadline_date date not null,
  required_documents text[] not null default '{}',
  apply_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_schemes_region_deadline
  on public.schemes (region, deadline_date);

create index if not exists idx_schemes_max_annual_income
  on public.schemes (max_annual_income);

-- 2. WhatsApp & Browser Deadline Alerts Table (No-Login Session MVP)
create table if not exists public.scheme_alerts (
  id uuid primary key default gen_random_uuid(),
  scheme_id uuid not null references public.schemes(id) on delete cascade,
  device_session_id text not null,
  whatsapp_number text not null,
  reminder_days_before int not null default 3 check (reminder_days_before between 1 and 30),
  whatsapp_status text not null default 'queued' check (whatsapp_status in ('queued', 'sent', 'failed')),
  deadline_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Prevent duplicate alerts for the same scheme and device session
create unique index if not exists idx_scheme_alerts_session_scheme
  on public.scheme_alerts (device_session_id, scheme_id);

-- 3. Row Level Security (RLS)
alter table public.schemes enable row level security;
alter table public.scheme_alerts enable row level security;

-- Schemes: Public read-only for anon & authenticated; writes restricted to service_role
create policy "Public read access to schemes"
  on public.schemes for select
  to anon, authenticated
  using (true);

create policy "Service role full access to schemes"
  on public.schemes for all
  to service_role
  using (true)
  with check (true);

-- Scheme Alerts: Server-side service_role has full access;
-- Client sessions can only access their own device_session_id rows
create policy "Service role full access to scheme_alerts"
  on public.scheme_alerts for all
  to service_role
  using (true)
  with check (true);

create policy "Session-scoped select on scheme_alerts"
  on public.scheme_alerts for select
  to anon, authenticated
  using (
    device_session_id = coalesce(
      (current_setting('request.headers', true)::json ->> 'x-device-session-id'),
      ''
    )
  );

create policy "Session-scoped insert on scheme_alerts"
  on public.scheme_alerts for insert
  to anon, authenticated
  with check (
    device_session_id = coalesce(
      (current_setting('request.headers', true)::json ->> 'x-device-session-id'),
      ''
    )
  );

create policy "Session-scoped update on scheme_alerts"
  on public.scheme_alerts for update
  to anon, authenticated
  using (
    device_session_id = coalesce(
      (current_setting('request.headers', true)::json ->> 'x-device-session-id'),
      ''
    )
  )
  with check (
    device_session_id = coalesce(
      (current_setting('request.headers', true)::json ->> 'x-device-session-id'),
      ''
    )
  );

create policy "Session-scoped delete on scheme_alerts"
  on public.scheme_alerts for delete
  to anon, authenticated
  using (
    device_session_id = coalesce(
      (current_setting('request.headers', true)::json ->> 'x-device-session-id'),
      ''
    )
  );
