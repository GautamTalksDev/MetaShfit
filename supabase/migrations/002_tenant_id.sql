-- Multi-tenant: add tenant_id to all ObserverShift tables.
-- Default 'default' for existing rows; API filters by X-Tenant-ID header.

alter table public.system_health
  add column if not exists tenant_id text not null default 'default';
alter table public.system_events
  add column if not exists tenant_id text not null default 'default';
alter table public.conflicts
  add column if not exists tenant_id text not null default 'default';
alter table public.system_topology
  add column if not exists tenant_id text not null default 'default';

create index if not exists idx_system_health_tenant_id on public.system_health(tenant_id);
create index if not exists idx_system_events_tenant_id on public.system_events(tenant_id);
create index if not exists idx_conflicts_tenant_id on public.conflicts(tenant_id);
create index if not exists idx_system_topology_tenant_id on public.system_topology(tenant_id);

comment on column public.system_health.tenant_id is 'Tenant/environment scope (from X-Tenant-ID or default).';
comment on column public.system_events.tenant_id is 'Tenant/environment scope.';
comment on column public.conflicts.tenant_id is 'Tenant/environment scope.';
comment on column public.system_topology.tenant_id is 'Tenant/environment scope.';
