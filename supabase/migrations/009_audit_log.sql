-- Audit log for tenant actions (who did what, when).

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  user_id text,
  action text not null,
  resource_type text,
  resource_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

comment on table public.audit_log is 'Audit trail for tenant actions (conflict resolve, webhook, API key, etc.).';

create index if not exists idx_audit_log_tenant_created on public.audit_log(tenant_id, created_at desc);

alter table public.audit_log enable row level security;

create policy "Tenant: select own audit_log"
  on public.audit_log for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- Inserts done by backend (service_role); no insert policy for authenticated (optional: allow with check tenant membership).
