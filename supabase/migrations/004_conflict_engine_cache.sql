-- Conflict engine cache: shared state per tenant/system for multi-instance backends.
create table if not exists public.conflict_engine_cache (
  tenant_id text not null,
  system text not null,
  state jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (tenant_id, system)
);

comment on table public.conflict_engine_cache is 'ObserverShift: conflict engine cache (omni, hypershift, workshift) per tenant.';

create index if not exists idx_conflict_engine_cache_tenant on public.conflict_engine_cache(tenant_id);

alter table public.conflict_engine_cache enable row level security;

drop policy if exists "Service: allow all conflict_engine_cache" on public.conflict_engine_cache;
create policy "Service: allow all conflict_engine_cache"
  on public.conflict_engine_cache for all
  to anon, authenticated
  using (true)
  with check (true);
