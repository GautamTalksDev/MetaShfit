/**
 * MetaShift – demo API. Start/stop scripted demo; broadcast phase for UI.
 */

import { Router } from 'express';
import { start, stop, status } from '../services/demoRunner.js';
import { broadcast } from '../ws.js';

const router = Router();

router.post('/start', (req, res) => {
  try {
    const port = req.app.get('port') ?? process.env.PORT ?? 3001;
    const result = start(port, {
      onPhaseChange: (phase, phaseLabel) => {
        broadcast({ type: 'demo_phase', phase, phaseLabel, app: 'MetaShift' });
      },
    });
    return res.json({ app: 'MetaShift', ...result });
  } catch (err) {
    console.error('[demo] start error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      ok: false,
      instructions: 'Start the simulator manually: in backend run `npm run sim`.',
    });
  }
});

router.post('/stop', (_req, res) => {
  try {
    const result = stop();
    return res.json({ app: 'MetaShift', ...result });
  } catch (err) {
    console.error('[demo] stop error:', err);
    return res.status(500).json({ app: 'MetaShift', ok: false, error: err.message });
  }
});

router.get('/status', (_req, res) => {
  try {
    const result = status();
    return res.json({ app: 'MetaShift', running: result.running, phase: result.phase, phaseLabel: result.phaseLabel });
  } catch (err) {
    return res.status(500).json({ app: 'MetaShift', running: false, error: err.message });
  }
});

export default router;
