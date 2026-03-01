-- RLS: tenant-scoped access for authenticated users (tenant_members).
-- Backend uses service_role and bypasses RLS; these policies protect direct Supabase (anon/authenticated) access.

create or replace function public.user_tenant_ids()
returns setof text
language sql
security definer
stable
as $$
  select tenant_id from public.tenant_members where user_id = auth.uid();
$$;

grant execute on function public.user_tenant_ids() to authenticated;

-- system_health
drop policy if exists "Demo: allow read system_health" on public.system_health;
create policy "Tenant: select system_health"
  on public.system_health for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert system_health"
  on public.system_health for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update system_health"
  on public.system_health for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete system_health"
  on public.system_health for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- system_events
drop policy if exists "Demo: allow read system_events" on public.system_events;
create policy "Tenant: select system_events"
  on public.system_events for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert system_events"
  on public.system_events for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update system_events"
  on public.system_events for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete system_events"
  on public.system_events for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- conflicts
drop policy if exists "Demo: allow read conflicts" on public.conflicts;
create policy "Tenant: select conflicts"
  on public.conflicts for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert conflicts"
  on public.conflicts for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update conflicts"
  on public.conflicts for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete conflicts"
  on public.conflicts for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- system_topology
drop policy if exists "Demo: allow read system_topology" on public.system_topology;
create policy "Tenant: select system_topology"
  on public.system_topology for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert system_topology"
  on public.system_topology for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update system_topology"
  on public.system_topology for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete system_topology"
  on public.system_topology for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- topology_edges
drop policy if exists "Demo: allow read topology_edges" on public.topology_edges;
create policy "Tenant: select topology_edges"
  on public.topology_edges for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert topology_edges"
  on public.topology_edges for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update topology_edges"
  on public.topology_edges for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete topology_edges"
  on public.topology_edges for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- conflict_engine_cache
drop policy if exists "Service: allow all conflict_engine_cache" on public.conflict_engine_cache;
create policy "Tenant: select conflict_engine_cache"
  on public.conflict_engine_cache for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert conflict_engine_cache"
  on public.conflict_engine_cache for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update conflict_engine_cache"
  on public.conflict_engine_cache for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete conflict_engine_cache"
  on public.conflict_engine_cache for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
