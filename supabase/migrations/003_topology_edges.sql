-- Topology edges: links between nodes (by name). Used for graph UI.
create table if not exists public.topology_edges (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null default 'default',
  from_name text not null,
  to_name text not null,
  created_at timestamptz not null default now(),
  unique(tenant_id, from_name, to_name)
);

comment on table public.topology_edges is 'ObserverShift: topology edges (from_name -> to_name) per tenant.';

create index if not exists idx_topology_edges_tenant on public.topology_edges(tenant_id);

-- Seed: link seed topology nodes (backend, frontend, observer_shift)
insert into public.topology_edges (tenant_id, from_name, to_name)
values
  ('default', 'backend', 'observer_shift'),
  ('default', 'frontend', 'observer_shift'),
  ('default', 'observer_shift', 'backend'),
  ('default', 'observer_shift', 'frontend')
on conflict (tenant_id, from_name, to_name) do nothing;

alter table public.topology_edges enable row level security;

drop policy if exists "Demo: allow read topology_edges" on public.topology_edges;
create policy "Demo: allow read topology_edges"
  on public.topology_edges for select
  to anon, authenticated
  using (true);
