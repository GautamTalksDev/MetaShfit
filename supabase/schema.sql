-- MetaShift (ObserverShift layer) – schema for Supabase
-- Privacy: telemetry only; no user content, screen data, camera/mic, or PII.
-- Run this in Supabase: Project → SQL Editor → New query → paste → Run.

-- =============================================================================
-- TABLES
-- =============================================================================

-- Health check results (periodic pings / status from components)
create table if not exists public.system_health (
  id uuid primary key default gen_random_uuid(),
  checked_at timestamptz not null default now(),
  component text not null,
  status text not null check (status in ('ok', 'degraded', 'error')),
  details jsonb,
  created_at timestamptz not null default now()
);

comment on table public.system_health is 'ObserverShift: component health checks (telemetry only).';

-- Telemetry events (event types and source only; no PII/user content)
create table if not exists public.system_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  source text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);  

comment on table public.system_events is 'ObserverShift: system/telemetry events (no PII).';

-- Detected conflicts (open / resolving / resolved)
create table if not exists public.conflicts (
  id uuid primary key default gen_random_uuid(),
  conflict_type text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'resolving', 'resolved')),
  context jsonb,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.conflicts is 'ObserverShift: detected conflicts and resolution state.';

-- System topology (nodes: backend, frontend, ObserverShift layer, etc.)
create table if not exists public.system_topology (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('service', 'layer', 'component')),
  meta jsonb,
  created_at timestamptz not null default now()
);

comment on table public.system_topology is 'ObserverShift: topology nodes (services, layers).';

-- =============================================================================
-- SEED: initial topology
-- =============================================================================

insert into public.system_topology (name, kind, meta)
values
  ('backend', 'service', '{"description": "MetaShift Express API"}'::jsonb),
  ('frontend', 'service', '{"description": "MetaShift React UI"}'::jsonb),
  ('observer_shift', 'layer', '{"description": "System Intelligence Layer: telemetry, conflicts, auto-resolution"}'::jsonb)
on conflict (name) do nothing;

-- =============================================================================
-- RLS: enable on all tables
-- =============================================================================

alter table public.system_health enable row level security;
alter table public.system_events enable row level security;
alter table public.conflicts enable row level security;
alter table public.system_topology enable row level security;

-- =============================================================================
-- DEMO READ POLICIES (allow read for anon + authenticated; restrict writes in production)
-- =============================================================================

drop policy if exists "Demo: allow read system_health" on public.system_health;
create policy "Demo: allow read system_health"
  on public.system_health for select
  to anon, authenticated
  using (true);

drop policy if exists "Demo: allow read system_events" on public.system_events;
create policy "Demo: allow read system_events"
  on public.system_events for select
  to anon, authenticated
  using (true);

drop policy if exists "Demo: allow read conflicts" on public.conflicts;
create policy "Demo: allow read conflicts"
  on public.conflicts for select
  to anon, authenticated
  using (true);

drop policy if exists "Demo: allow read system_topology" on public.system_topology;
create policy "Demo: allow read system_topology"
  on public.system_topology for select
  to anon, authenticated
  using (true);
