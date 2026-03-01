/**
 * MetaShift – notification webhooks API (list, create, delete).
 */

import { Router } from 'express';
import { listWebhooks, createWebhook, deleteWebhook, appendAuditLog } from '../services/supabase.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const result = await listWebhooks(tenantId);
    if (result.error) {
      return res.status(500).json({ error: result.error.message, webhooks: [] });
    }
    return res.json({ webhooks: result.data ?? [] });
  } catch (err) {
    console.error('[webhooks] list error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error', webhooks: [] });
  }
});

router.post('/', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const url = req.body?.url;
    const events = req.body?.events;
    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({ error: 'url is required' });
    }
    const result = await createWebhook(tenantId, url.trim(), events);
    if (result.error) {
      return res.status(500).json({ error: result.error.message });
    }
    appendAuditLog(tenantId, req.userId, 'webhook_created', 'webhook', result.data?.id, { url: url.trim() });
    return res.status(201).json({ webhook: result.data });
  } catch (err) {
    console.error('[webhooks] create error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const id = req.params.id;
    const result = await deleteWebhook(id, tenantId);
    if (result.error) {
      return res.status(500).json({ error: result.error.message });
    }
    appendAuditLog(tenantId, req.userId, 'webhook_deleted', 'webhook', id, {});
    return res.json({ ok: true });
  } catch (err) {
    console.error('[webhooks] delete error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
