-- Tenants and tenant membership for auth and multi-tenant SaaS.
-- Links Supabase auth.users to tenants via tenant_members.

-- Tenants (workspaces)
create table if not exists public.tenants (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.tenants is 'Tenant/workspace for multi-tenant SaaS.';

-- Tenant membership: which users belong to which tenants (Supabase auth.uid())
create table if not exists public.tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  unique(tenant_id, user_id)
);

create index if not exists idx_tenant_members_user_id on public.tenant_members(user_id);
create index if not exists idx_tenant_members_tenant_id on public.tenant_members(tenant_id);

comment on table public.tenant_members is 'Links auth.users to tenants; used for RLS and access control.';

-- Ensure default tenant exists (for existing data and demo)
insert into public.tenants (id, name, slug)
values ('default', 'Default', 'default')
on conflict (id) do nothing;

-- RLS
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;

-- Users can read tenants they are members of
create policy "Users can read own tenants"
  on public.tenants for select
  to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenants.id and tm.user_id = auth.uid()
    )
  );

-- Users can read their memberships
create policy "Users can read own memberships"
  on public.tenant_members for select
  to authenticated
  using (user_id = auth.uid());

-- Service role can do anything (backend)
-- authenticated insert/update for tenant_members: allow user to join if invited (later); for now backend creates via service role
