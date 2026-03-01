/**
 * MetaShift – incident replay API. GET /api/incidents/:id/replay
 */

import { Router } from 'express';
import { getConflictById, getSystemEventsInWindow } from '../services/supabase.js';

const WINDOW_BEFORE_MS = 2 * 60 * 1000;
const WINDOW_AFTER_MS = 5 * 60 * 1000;

const router = Router();

router.get('/:id/replay', async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({ app: 'MetaShift', error: 'Missing incident id' });
    }

    const tenantId = req.tenantId ?? 'default';
    const conflictResult = await getConflictById(id, tenantId);
    if (conflictResult.error || !conflictResult.data) {
      return res.status(404).json({
        app: 'MetaShift',
        error: conflictResult.error?.message ?? 'Incident not found',
      });
    }

    const conflict = conflictResult.data;
    const created = new Date(conflict.created_at).getTime();
    const resolvedAt = conflict.resolved_at ? new Date(conflict.resolved_at).getTime() : null;
    const from = new Date(created - WINDOW_BEFORE_MS).toISOString();
    const to = new Date((resolvedAt ?? created) + WINDOW_AFTER_MS).toISOString();

    const eventsResult = await getSystemEventsInWindow(from, to, tenantId);
    const system_events = eventsResult.error ? [] : (eventsResult.data ?? []);

    const resolution = conflict.context?.resolution ?? null;
    const verification = {
      failed: conflict.context?.resolution_failed === true,
      failed_at: conflict.context?.verification_failed_at ?? null,
    };

    const replay = {
      conflict,
      system_events,
      resolution,
      verification,
      replay_window: { from, to },
    };

    return res.json({ app: 'MetaShift', ...replay });
  } catch (err) {
    console.error('[incidents] replay error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      error: err.message ?? 'Internal server error',
    });
  }
});

export default router;
