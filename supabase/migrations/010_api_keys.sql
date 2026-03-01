-- API keys per tenant (hashed; full key shown only on create).

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  name text,
  key_prefix text not null,
  key_hash text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

comment on table public.api_keys is 'API keys for programmatic access (key_hash only stored; prefix for display).';

create index if not exists idx_api_keys_tenant on public.api_keys(tenant_id);
create unique index if not exists idx_api_keys_key_hash on public.api_keys(key_hash) where revoked_at is null;

alter table public.api_keys enable row level security;

create policy "Tenant: select own api_keys"
  on public.api_keys for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert own api_keys"
  on public.api_keys for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update own api_keys"
  on public.api_keys for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
