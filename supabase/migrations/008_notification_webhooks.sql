-- Notification webhooks per tenant: call when conflicts are detected or resolved.

create table if not exists public.notification_webhooks (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  url text not null,
  events text[] not null default array['conflict_detected', 'conflict_resolved'],
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.notification_webhooks is 'Webhook URLs to notify on conflict events (per tenant).';

create index if not exists idx_notification_webhooks_tenant on public.notification_webhooks(tenant_id);

alter table public.notification_webhooks enable row level security;

create policy "Tenant: select own notification_webhooks"
  on public.notification_webhooks for select to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: insert own notification_webhooks"
  on public.notification_webhooks for insert to authenticated
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: update own notification_webhooks"
  on public.notification_webhooks for update to authenticated
  using (tenant_id in (select public.user_tenant_ids()))
  with check (tenant_id in (select public.user_tenant_ids()));
create policy "Tenant: delete own notification_webhooks"
  on public.notification_webhooks for delete to authenticated
  using (tenant_id in (select public.user_tenant_ids()));
