/**
 * MetaShift – API keys (create, list, revoke).
 */

import { Router } from 'express';
import { createApiKey, listApiKeys, revokeApiKey } from '../services/apiKeys.js';
import { appendAuditLog } from '../services/supabase.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const keys = await listApiKeys(tenantId);
    return res.json({ api_keys: keys });
  } catch (err) {
    console.error('[apiKeys] list error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error', api_keys: [] });
  }
});

router.post('/', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const name = req.body?.name;
    const row = await createApiKey(tenantId, name);
    appendAuditLog(tenantId, req.userId, 'api_key_created', 'api_key', row.id, { name: row.name });
    return res.status(201).json({
      api_key: {
        id: row.id,
        name: row.name,
        key_prefix: row.key_prefix,
        created_at: row.created_at,
      },
      key: row.key,
    });
  } catch (err) {
    console.error('[apiKeys] create error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const id = req.params.id;
    await revokeApiKey(id, tenantId);
    appendAuditLog(tenantId, req.userId, 'api_key_revoked', 'api_key', id, {});
    return res.json({ ok: true });
  } catch (err) {
    console.error('[apiKeys] revoke error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
