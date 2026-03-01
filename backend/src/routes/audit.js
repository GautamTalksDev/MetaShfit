/**
 * MetaShift – audit log API (read-only for current tenant).
 */

import { Router } from 'express';
import { getAuditLog } from '../services/supabase.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const limit = req.query.limit ?? 50;
    const result = await getAuditLog(tenantId, limit);
    if (result.error) {
      return res.status(500).json({ error: result.error.message, entries: [] });
    }
    return res.json({ entries: result.data ?? [] });
  } catch (err) {
    console.error('[audit] list error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error', entries: [] });
  }
});

export default router;
