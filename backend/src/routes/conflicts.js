/**
 * MetaShift – conflicts API (ObserverShift layer).
 * GET /api/conflicts/active, POST /api/conflicts/:id/resolve
 */

import { Router } from 'express';
import { listActiveConflicts, resolveConflict, appendAuditLog } from '../services/supabase.js';
import { fireWebhooks } from '../services/notifications.js';
import { broadcast } from '../ws.js';
import { idempotencyMiddleware } from '../middleware/idempotency.js';
import { setLastConflict } from '../services/pipelineStatus.js';

const router = Router();

router.get('/active', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const result = await listActiveConflicts(tenantId);
    const conflicts = result.error ? [] : (result.data ?? []);
    return res.json({
      app: 'MetaShift',
      conflicts,
    });
  } catch (err) {
    console.error('[conflicts] active error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      conflicts: [],
      error: err.message || 'Internal server error',
    });
  }
});

router.post('/:id/resolve', idempotencyMiddleware, async (req, res) => {
  try {
    const id = req.params.id;
    const resolution = req.body?.resolution ?? req.body ?? {};

    if (!id) {
      return res.status(400).json({
        app: 'MetaShift',
        error: 'Missing conflict id',
      });
    }

    const tenantId = req.tenantId ?? 'default';
    const result = await resolveConflict(id, resolution, tenantId);
    if (result.error) {
      const status = result.error.message === 'Conflict already resolved' ? 409 : 500;
      return res.status(status).json({
        app: 'MetaShift',
        error: result.error.message,
      });
    }

    const resolved = result.data;
    broadcast({
      type: 'conflict_resolved',
      id: resolved.id,
      resolution: resolved.resolution ?? resolution,
      app: 'MetaShift',
    });
    broadcast({ type: 'dashboard_invalidate', app: 'MetaShift' });
    setLastConflict();
    fireWebhooks(tenantId, 'conflict_resolved', resolved).catch(() => {});
    appendAuditLog(tenantId, req.userId, 'conflict_resolved', 'conflict', id, { resolution: resolved.resolution });

    return res.json({
      app: 'MetaShift',
      conflict: resolved,
    });
  } catch (err) {
    console.error('[conflicts] resolve error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      error: err.message || 'Internal server error',
    });
  }
});

export default router;
