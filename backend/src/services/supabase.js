/**
 * MetaShift backend – Supabase service (ObserverShift layer).
 * Uses SUPABASE_URL + SUPABASE_SERVICE_KEY (service_role) for server-side writes.
 */

import { createClient } from '@supabase/supabase-js';

let client = null;

/**
 * Initialize Supabase client. Call once at startup (e.g. after dotenv).
 * @returns {import('@supabase/supabase-js').SupabaseClient | null} Client or null if env missing
 */
export function initSupabase() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !serviceKey) {
    console.warn('[supabase] SUPABASE_URL or SUPABASE_SERVICE_KEY missing; Supabase disabled.');
    return null;
  }
  try {
    client = createClient(url, serviceKey, { auth: { persistSession: false } });
    return client;
  } catch (err) {
    console.error('[supabase] init failed:', err.message);
    return null;
  }
}

export function getClient() {
  if (!client) {
    throw new Error('Supabase not initialized. Set SUPABASE_URL and SUPABASE_SERVICE_KEY and call initSupabase().');
  }
  return client;
}

/**
 * Log a system/telemetry event (no PII).
 * @param {string} eventType
 * @param {string} system - source component name
 * @param {object} [data] - optional payload (no user content/PII)
 * @param {string} [severity] - optional: low, medium, high, critical
 * @returns {Promise<{ data?: object, error?: object }>}
 */
export async function logEvent(eventType, system, data = {}, severity, tenantId = 'default') {
  try {
    const payload = typeof data === 'object' && data !== null ? { ...data } : {};
    if (severity) payload.severity = severity;
    const supabase = getClient();
    const { data: row, error } = await supabase
      .from('system_events')
      .insert({ event_type: eventType, source: system, payload: Object.keys(payload).length ? payload : null, tenant_id: tenantId })
      .select('id, created_at')
      .single();
    if (error) throw error;
    return { data: row };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] logEvent failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Record a system health snapshot.
 * @param {string} system - component name
 * @param {{ status: 'ok'|'degraded'|'error', details?: object }} healthData
 * @returns {Promise<{ data?: object, error?: object }>}
 */
export async function updateSystemHealth(system, healthData, tenantId = 'default') {
  try {
    const status = healthData?.status ?? 'ok';
    const details = healthData?.details ?? (healthData && typeof healthData === 'object' ? { ...healthData } : null);
    if (details && 'status' in details) delete details.status;
    const supabase = getClient();
    const { data: row, error } = await supabase
      .from('system_health')
      .insert({ component: system, status, details: details && Object.keys(details).length ? details : null, tenant_id: tenantId })
      .select('id, checked_at, created_at')
      .single();
    if (error) throw error;
    return { data: row };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] updateSystemHealth failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Log a detected conflict.
 * @param {{ conflict_type?: string, conflictType?: string, severity: string, status?: string, context?: object }} conflictData
 * @returns {Promise<{ data?: object, error?: object }>}
 */
export async function logConflict(conflictData, tenantId = 'default') {
  try {
    const raw = conflictData ?? {};
    const conflictType = raw.conflict_type ?? raw.conflictType;
    const severity = raw.severity;
    const status = raw.status ?? 'open';
    const context = raw.context ?? null;
    if (!conflictType || !severity) {
      throw new Error('conflictData must include conflict_type (or conflictType) and severity');
    }
    const supabase = getClient();
    const { data: row, error } = await supabase
      .from('conflicts')
      .insert({
        conflict_type: conflictType,
        severity,
        status,
        context: context && typeof context === 'object' && Object.keys(context).length ? context : null,
        tenant_id: tenantId,
      })
      .select('id, created_at')
      .single();
    if (error) throw error;
    return { data: row };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] logConflict failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * List conflicts that are not resolved (open or resolving).
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function listActiveConflicts(tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('conflicts')
      .select('id, conflict_type, severity, status, context, created_at, resolved_at')
      .eq('tenant_id', tenantId)
      .in('status', ['open', 'resolving'])
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] listActiveConflicts failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Get a single conflict by id.
 * @param {string} id - conflict uuid
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: object, error?: object }>}
 */
export async function getConflictById(id, tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('conflicts')
      .select('id, conflict_type, severity, status, context, created_at, resolved_at')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .single();
    if (error) throw error;
    return { data };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getConflictById failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Mark conflict as resolved and store resolution in context.
 * @param {string} id - conflict uuid
 * @param {object} resolution - arbitrary JSON to store
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: object, error?: object }>}
 */
export async function resolveConflict(id, resolution, tenantId = 'default') {
  try {
    const supabase = getClient();
    const existing = await getConflictById(id, tenantId);
    if (existing.error) return existing;
    const row = existing.data;
    if (row.status === 'resolved') {
      return { error: { message: 'Conflict already resolved' } };
    }
    const mergedContext = {
      ...(row.context && typeof row.context === 'object' ? row.context : {}),
      resolution: resolution ?? {},
    };
    const resolvedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from('conflicts')
      .update({
        status: 'resolved',
        resolved_at: resolvedAt,
        context: mergedContext,
      })
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select('id, conflict_type, severity, status, context, resolved_at, created_at')
      .single();
    if (error) throw error;
    return { data: { ...data, resolution: mergedContext.resolution } };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] resolveConflict failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Re-open a resolved conflict (e.g. after verification failed).
 * @param {string} id - conflict uuid
 * @param {object} contextUpdate - merged into context (e.g. resolution_failed, verification_failed_at)
 * @returns {Promise<{ data?: object, error?: object }>}
 */
export async function reopenConflict(id, contextUpdate = {}, tenantId = 'default') {
  try {
    const supabase = getClient();
    const existing = await getConflictById(id, tenantId);
    if (existing.error) return existing;
    const row = existing.data;
    const mergedContext = {
      ...(row.context && typeof row.context === 'object' ? row.context : {}),
      ...contextUpdate,
    };
    const { data, error } = await supabase
      .from('conflicts')
      .update({
        status: 'open',
        resolved_at: null,
        context: mergedContext,
      })
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select('id, conflict_type, severity, status, context, created_at')
      .single();
    if (error) throw error;
    return { data };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] reopenConflict failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Fetch recent system_health rows (for overall health aggregation).
 * @param {number} [limit=100]
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function getRecentSystemHealth(limit = 100, tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('system_health')
      .select('id, component, status, details, checked_at, created_at')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getRecentSystemHealth failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Fetch recent system_events rows.
 * @param {number} [limit=20]
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function getRecentSystemEvents(limit = 20, tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('system_events')
      .select('id, event_type, source, payload, created_at')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getRecentSystemEvents failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Fetch system_events in a time window (for incident replay).
 * @param {string} fromIso - ISO timestamp
 * @param {string} toIso - ISO timestamp
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function getSystemEventsInWindow(fromIso, toIso, tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('system_events')
      .select('id, event_type, source, payload, created_at')
      .eq('tenant_id', tenantId)
      .gte('created_at', fromIso)
      .lte('created_at', toIso)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getSystemEventsInWindow failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Fetch conflicts in a time window (for export).
 */
export async function getConflictsInWindow(fromIso, toIso, tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('conflicts')
      .select('id, conflict_type, severity, status, context, created_at, resolved_at')
      .eq('tenant_id', tenantId)
      .gte('created_at', fromIso)
      .lte('created_at', toIso)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getConflictsInWindow failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Fetch all system_topology rows (nodes).
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function getSystemTopology(tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('system_topology')
      .select('id, name, kind, meta, created_at')
      .eq('tenant_id', tenantId)
      .order('name');
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getSystemTopology failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Fetch topology_edges for a tenant.
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function getTopologyEdges(tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('topology_edges')
      .select('from_name, to_name')
      .eq('tenant_id', tenantId);
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getTopologyEdges failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Load conflict engine cache for a tenant (for multi-instance).
 * @param {string} [tenantId='default']
 * @returns {Promise<{ data?: { omni?: object, hypershift?: object, workshift?: object }, error?: object }>}
 */
export async function getConflictEngineCache(tenantId = 'default') {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('conflict_engine_cache')
      .select('system, state')
      .eq('tenant_id', tenantId);
    if (error) throw error;
    const out = { omni: null, hypershift: null, workshift: null };
    for (const row of data ?? []) {
      if (row.system === 'omni') out.omni = row.state;
      else if (row.system === 'hypershift') out.hypershift = row.state;
      else if (row.system === 'workshift') out.workshift = row.state;
    }
    return { data: out };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getConflictEngineCache failed:', msg);
    return { error: { message: msg }, data: { omni: null, hypershift: null, workshift: null } };
  }
}

/**
 * Upsert one conflict engine cache entry.
 * @param {string} tenantId
 * @param {string} system - omni | hypershift | workshift
 * @param {object} state
 */
export async function setConflictEngineCacheEntry(tenantId, system, state) {
  try {
    const supabase = getClient();
    await supabase
      .from('conflict_engine_cache')
      .upsert(
        { tenant_id: tenantId, system, state: state ?? {}, updated_at: new Date().toISOString() },
        { onConflict: 'tenant_id,system' }
      );
  } catch (err) {
    console.error('[supabase] setConflictEngineCacheEntry failed:', err.message);
  }
}

/**
 * List tenants the user is a member of (for tenant selector).
 * @param {string} userId - auth.uid()
 * @returns {Promise<{ data?: array, error?: object }>}
 */
export async function getTenantsForUser(userId) {
  try {
    const supabase = getClient();
    const { data: members, error: memErr } = await supabase
      .from('tenant_members')
      .select('tenant_id')
      .eq('user_id', userId);
    if (memErr) throw memErr;
    const tenantIds = (members ?? []).map((m) => m.tenant_id);
    if (tenantIds.length === 0) {
      return { data: [{ id: 'default', name: 'Default', slug: 'default' }] };
    }
    const { data: tenants, error: tenErr } = await supabase
      .from('tenants')
      .select('id, name, slug')
      .in('id', tenantIds)
      .order('name');
    if (tenErr) throw tenErr;
    return { data: tenants ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getTenantsForUser failed:', msg);
    return { error: { message: msg }, data: [{ id: 'default', name: 'Default', slug: 'default' }] };
  }
}

/**
 * Ensure user is a member of the default tenant (for new users / demo).
 * @param {string} userId
 * @returns {Promise<void>}
 */
export async function ensureDefaultTenantMembership(userId) {
  try {
    const supabase = getClient();
    await supabase
      .from('tenant_members')
      .upsert(
        { tenant_id: 'default', user_id: userId, role: 'member' },
        { onConflict: 'tenant_id,user_id' }
      );
  } catch (err) {
    console.error('[supabase] ensureDefaultTenantMembership failed:', err.message);
  }
}

/**
 * Get usage_metrics for a tenant in a period.
 * @param {string} tenantId
 * @param {string} periodStart - YYYY-MM-DD
 * @param {string} periodEnd - YYYY-MM-DD
 */
export async function getUsageForTenant(tenantId, periodStart, periodEnd) {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usage_metrics')
      .select('*')
      .eq('tenant_id', tenantId)
      .gte('period_start', periodStart)
      .lte('period_end', periodEnd)
      .order('period_start', { ascending: false });
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getUsageForTenant failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Aggregate usage from system_events and conflicts for a tenant/period and upsert into usage_metrics.
 * @param {string} tenantId
 * @param {string} periodStart - YYYY-MM-DD
 * @param {string} periodEnd - YYYY-MM-DD
 */
export async function aggregateUsageForTenant(tenantId, periodStart, periodEnd) {
  try {
    const supabase = getClient();
    const start = new Date(periodStart);
    const end = new Date(periodEnd);
    const startIso = start.toISOString();
    const endIso = end.toISOString();

    const { count: eventCount, error: eErr } = await supabase
      .from('system_events')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .gte('created_at', startIso)
      .lte('created_at', endIso);
    if (eErr) throw eErr;

    const { data: resolvedRows, error: cErr } = await supabase
      .from('conflicts')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('status', 'resolved')
      .not('resolved_at', 'is', null)
      .gte('resolved_at', startIso)
      .lte('resolved_at', endIso);
    if (cErr) throw cErr;
    const resolutionCount = (resolvedRows ?? []).length;

    const { data: existing } = await supabase
      .from('usage_metrics')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('period_start', periodStart)
      .maybeSingle();

    const row = {
      tenant_id: tenantId,
      period_start: periodStart,
      period_end: periodEnd,
      event_count: eventCount ?? 0,
      resolution_count: resolutionCount,
      environment_count: 1,
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      await supabase.from('usage_metrics').update(row).eq('id', existing.id);
    } else {
      await supabase.from('usage_metrics').insert(row);
    }
    return { data: row };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] aggregateUsageForTenant failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Get enabled webhooks for a tenant that include the given event.
 * @param {string} tenantId
 * @param {string} event - e.g. 'conflict_detected', 'conflict_resolved'
 */
export async function getWebhooksForTenant(tenantId, event) {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('notification_webhooks')
      .select('id, url, events')
      .eq('tenant_id', tenantId)
      .eq('enabled', true);
    if (error) throw error;
    const filtered = (data ?? []).filter(
      (w) => w.events && Array.isArray(w.events) && w.events.includes(event)
    );
    return { data: filtered };
  } catch (err) {
    console.error('[supabase] getWebhooksForTenant failed:', err.message);
    return { data: [] };
  }
}

/**
 * List all webhooks for a tenant (for settings UI).
 */
export async function listWebhooks(tenantId) {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('notification_webhooks')
      .select('id, url, events, enabled, created_at')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] listWebhooks failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}

/**
 * Create a webhook for a tenant.
 */
export async function createWebhook(tenantId, url, events = ['conflict_detected', 'conflict_resolved']) {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('notification_webhooks')
      .insert({
        tenant_id: tenantId,
        url: url.trim(),
        events: Array.isArray(events) ? events : ['conflict_detected', 'conflict_resolved'],
        enabled: true,
        updated_at: new Date().toISOString(),
      })
      .select('id, url, events, enabled, created_at')
      .single();
    if (error) throw error;
    return { data };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] createWebhook failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Delete a webhook (tenant-scoped).
 */
export async function deleteWebhook(id, tenantId) {
  try {
    const supabase = getClient();
    const { error } = await supabase
      .from('notification_webhooks')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
    return {};
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] deleteWebhook failed:', msg);
    return { error: { message: msg } };
  }
}

/**
 * Append an audit log entry (backend/service only).
 */
export async function appendAuditLog(tenantId, userId, action, resourceType = null, resourceId = null, details = null) {
  try {
    const supabase = getClient();
    await supabase.from('audit_log').insert({
      tenant_id: tenantId,
      user_id: userId ?? null,
      action,
      resource_type: resourceType ?? null,
      resource_id: resourceId ?? null,
      details: details && typeof details === 'object' ? details : null,
    });
  } catch (err) {
    console.error('[supabase] appendAuditLog failed:', err.message);
  }
}

/**
 * List audit log for a tenant (newest first).
 */
export async function getAuditLog(tenantId, limit = 50) {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('audit_log')
      .select('id, user_id, action, resource_type, resource_id, details, created_at')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(Math.min(Number(limit) || 50, 200));
    if (error) throw error;
    return { data: data ?? [] };
  } catch (err) {
    const msg = err.message || String(err);
    console.error('[supabase] getAuditLog failed:', msg);
    return { error: { message: msg }, data: [] };
  }
}
