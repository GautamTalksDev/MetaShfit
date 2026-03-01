-- Usage metrics per tenant/period for billing (see docs/PACKAGING.md).

create table if not exists public.usage_metrics (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  period_start date not null,
  period_end date not null,
  event_count integer not null default 0,
  resolution_count integer not null default 0,
  environment_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(tenant_id, period_start)
);

comment on table public.usage_metrics is 'Aggregated usage per tenant/period for billing.';

create index if not exists idx_usage_metrics_tenant_period on public.usage_metrics(tenant_id, period_start);

alter table public.usage_metrics enable row level security;

create policy "Tenant: select own usage_metrics"
  on public.usage_metrics for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));

-- Service role (backend) can do all; no policy for anon/authenticated insert/update (backend uses service key).
