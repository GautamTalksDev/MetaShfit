/**
 * Fire webhooks for conflict_detected / conflict_resolved (fire-and-forget).
 */

import { getWebhooksForTenant } from './supabase.js';

/**
 * Notify webhooks for an event. Does not await; logs errors.
 * @param {string} tenantId
 * @param {string} event - 'conflict_detected' | 'conflict_resolved'
 * @param {object} payload - conflict data to send in body
 */
export async function fireWebhooks(tenantId, event, payload) {
  const { data: webhooks } = await getWebhooksForTenant(tenantId, event);
  if (!webhooks?.length) return;
  const body = JSON.stringify({
    event,
    app: 'MetaShift',
    tenant_id: tenantId,
    payload,
    at: new Date().toISOString(),
  });
  for (const w of webhooks) {
    fetch(w.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    }).catch((err) => console.error('[notifications] webhook failed:', w.url, err.message));
  }
}
