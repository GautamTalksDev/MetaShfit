/**
 * MetaShift frontend – backend API client (v1).
 * Sends Authorization (Bearer) and X-Tenant-ID from auth store.
 */

import { authStore } from '../store/authStore.js';

// Single backend URL from env (no hardcoded localhost). Derive API base.
const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? '';
const API_BASE = VITE_BACKEND_URL.replace(/\/$/, '');
const API_PREFIX = '/api/v1';

async function request(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const authHeaders = authStore.getState().getAuthHeaders();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || String(res.status));
  return data;
}

export async function getHealthOverall() {
  return request(`${API_PREFIX}/health/overall`);
}

export async function getHealthTopology() {
  return request(`${API_PREFIX}/health/topology`);
}

export async function getHealthPing() {
  return request(`${API_PREFIX}/health/ping`);
}

export async function getHealthStatus() {
  return request(`${API_PREFIX}/health/status`);
}

export async function postTelemetryIngest(system, metrics) {
  return request(`${API_PREFIX}/telemetry/ingest`, {
    method: 'POST',
    body: JSON.stringify({ system, metrics }),
  });
}

export async function getConflictsActive() {
  return request(`${API_PREFIX}/conflicts/active`);
}

export async function postConflictResolve(id, resolution, idempotencyKey) {
  const headers = {};
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  return request(`${API_PREFIX}/conflicts/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(typeof resolution === 'object' ? { resolution } : { resolution: { value: resolution } }),
  });
}

export async function postDemoStart() {
  return request(`${API_PREFIX}/demo/start`, { method: 'POST' });
}

export async function postDemoStop() {
  return request(`${API_PREFIX}/demo/stop`, { method: 'POST' });
}

export async function getDemoStatus() {
  return request(`${API_PREFIX}/demo/status`);
}

export async function getIncidentReplay(id) {
  return request(`${API_PREFIX}/incidents/${encodeURIComponent(id)}/replay`);
}

export async function postAgentSessionStart() {
  return request(`${API_PREFIX}/agent/session/start`, { method: 'POST' });
}

export async function postAgentSessionStop() {
  return request(`${API_PREFIX}/agent/session/stop`, { method: 'POST' });
}

export async function getAgentSessionStatus() {
  return request(`${API_PREFIX}/agent/session/status`);
}

export async function getTenants() {
  const data = await request(`${API_PREFIX}/tenants`);
  return data.tenants ?? [];
}

export async function getUsage(period) {
  const q = period ? `?period=${encodeURIComponent(period)}` : '';
  return request(`${API_PREFIX}/usage${q}`);
}

export async function postUsageAggregate() {
  return request(`${API_PREFIX}/usage/aggregate`, { method: 'POST' });
}

export async function getWebhooks() {
  const data = await request(`${API_PREFIX}/webhooks`);
  return data.webhooks ?? [];
}

export async function postWebhook(body) {
  return request(`${API_PREFIX}/webhooks`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function deleteWebhook(id) {
  return request(`${API_PREFIX}/webhooks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function getAuditLog(limit = 50) {
  const data = await request(`${API_PREFIX}/audit?limit=${Number(limit) || 50}`);
  return data.entries ?? [];
}

export async function getApiKeys() {
  const data = await request(`${API_PREFIX}/api-keys`);
  return data.api_keys ?? [];
}

export async function postApiKey(body) {
  return request(`${API_PREFIX}/api-keys`, {
    method: 'POST',
    body: JSON.stringify(body || {}),
  });
}

export async function deleteApiKey(id) {
  return request(`${API_PREFIX}/api-keys/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/** Export events or conflicts as JSON (returns parsed). */
export async function getExportEvents(from, to) {
  const q = new URLSearchParams();
  if (from) q.set('from', from);
  if (to) q.set('to', to);
  return request(`${API_PREFIX}/export/events?${q}`);
}

export async function getExportConflicts(from, to) {
  const q = new URLSearchParams();
  if (from) q.set('from', from);
  if (to) q.set('to', to);
  return request(`${API_PREFIX}/export/conflicts?${q}`);
}

/** Download CSV (uses fetch with auth, triggers download). */
export async function downloadExportCsv(type, from, to) {
  const authHeaders = authStore.getState().getAuthHeaders();
  const q = new URLSearchParams({ format: 'csv' });
  if (from) q.set('from', from);
  if (to) q.set('to', to);
  const url = `${API_BASE}${API_PREFIX}/export/${type}?${q}`;
  const res = await fetch(url, { headers: authHeaders });
  if (!res.ok) throw new Error(res.statusText || 'Export failed');
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${type}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
