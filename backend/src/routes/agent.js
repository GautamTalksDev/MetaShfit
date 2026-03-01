/**
 * MetaShift – agent (Vision) events API. POST /api/agent/events
 * Session: opt-in realtime (StreamCallInputSource). Camera/mic not used unless session started.
 */

import { Router } from 'express';
import { logEvent } from '../services/supabase.js';
import { broadcast } from '../ws.js';

// In-memory: realtime session active (agent-service can poll GET /api/agent/session/status)
let sessionActive = false;

const ALLOWED_EVENT_TYPES = new Set([
  'video_detection',
  'video_caption',
  'agent_decision',
  'tool_request',
  'tool_result',
]);

const SOURCE = 'agent-service';

const router = Router();

router.post('/events', async (req, res) => {
  try {
    const body = req.body ?? {};
    let events = Array.isArray(body.events) ? body.events : [];
    if (events.length === 0 && body.event_type) {
      events = [{ event_type: body.event_type, payload: body.payload ?? {} }];
    }

    const received = [];
    for (const ev of events) {
      const type = ev?.event_type;
      const payload = ev?.payload ?? {};
      if (!type || typeof type !== 'string' || !ALLOWED_EVENT_TYPES.has(type)) {
        continue;
      }
      const timestamp = new Date().toISOString();
      try {
        await logEvent(type, SOURCE, payload);
      } catch (e) {
        console.error('[agent] logEvent failed:', e.message);
      }
      broadcast({
        type: 'agent_event',
        event_type: type,
        payload,
        timestamp,
        app: 'MetaShift',
      });
      received.push(type);
    }

    return res.json({
      app: 'MetaShift',
      ok: true,
      received: received.length,
    });
  } catch (err) {
    console.error('[agent] events error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      ok: false,
      error: err.message ?? 'Internal server error',
    });
  }
});

// Opt-in realtime session: start StreamCallInputSource when agent-service has ENABLE_STREAM_CALL and polls this.
router.post('/session/start', (_req, res) => {
  sessionActive = true;
  return res.json({ app: 'MetaShift', ok: true, session: 'active' });
});

router.post('/session/stop', (_req, res) => {
  sessionActive = false;
  return res.json({ app: 'MetaShift', ok: true, session: 'inactive' });
});

router.get('/session/status', (_req, res) => {
  return res.json({ app: 'MetaShift', active: sessionActive });
});

export default router;
export { sessionActive };
