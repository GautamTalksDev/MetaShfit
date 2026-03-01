/**
 * MetaShift – telemetry ingest API (ObserverShift layer).
 * POST /api/telemetry/ingest: validate, score health, write system_events + system_health.
 */

import { Router } from 'express';
import { logEvent, updateSystemHealth } from '../services/supabase.js';
import { broadcast } from '../ws.js';
import { evaluate as evaluateConflicts } from '../services/conflictEngine.js';
import { setLastTelemetry } from '../services/pipelineStatus.js';

const ALLOWED_SYSTEMS = ['omni', 'hypershift', 'workshift'];

function scoreLatency(ms) {
  if (ms == null || typeof ms !== 'number' || Number.isNaN(ms)) return 100;
  if (ms <= 50) return 100;
  if (ms <= 100) return 90;
  if (ms <= 200) return 80;
  if (ms <= 500) return 60;
  if (ms <= 1000) return 40;
  return 20;
}

function scoreErrorRate(rate) {
  if (rate == null || typeof rate !== 'number' || Number.isNaN(rate)) return 100;
  if (rate <= 0) return 100;
  if (rate <= 0.01) return 80;
  if (rate <= 0.05) return 60;
  if (rate <= 0.1) return 40;
  return 20;
}

function scoreLoad(load) {
  if (load == null || typeof load !== 'number' || Number.isNaN(load)) return 100;
  if (load <= 0) return 100;
  if (load <= 0.3) return 80;
  if (load <= 0.5) return 60;
  if (load <= 0.7) return 40;
  return 20;
}

/**
 * Compute health score 0–100 from metrics (latency, error_rate, load).
 */
function calculateHealthScore(metrics) {
  const m = metrics && typeof metrics === 'object' ? metrics : {};
  const lat = scoreLatency(m.latency);
  const err = scoreErrorRate(m.error_rate);
  const ld = scoreLoad(m.load);
  const sum = lat + err + ld;
  const count = [m.latency, m.error_rate, m.load].filter(
    (v) => v != null && typeof v === 'number' && !Number.isNaN(v)
  ).length;
  const divisor = count > 0 ? 3 : 1;
  return Math.round(sum / divisor);
}

function statusFromScore(healthScore) {
  if (healthScore >= 80) return 'ok';
  if (healthScore >= 50) return 'degraded';
  return 'error';
}

const router = Router();

router.post('/ingest', async (req, res) => {
  try {
    const { system, metrics } = req.body ?? {};

    if (!system || typeof system !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid body.system (required string).',
        app: 'MetaShift',
      });
    }
    const sys = system.toLowerCase().trim();
    if (!ALLOWED_SYSTEMS.includes(sys)) {
      return res.status(400).json({
        success: false,
        error: `Invalid system. Allowed: ${ALLOWED_SYSTEMS.join(', ')}.`,
        app: 'MetaShift',
      });
    }

    const m = metrics != null && typeof metrics === 'object' ? metrics : {};
    const healthScore = Math.min(100, Math.max(0, calculateHealthScore(m)));
    const status = statusFromScore(healthScore);

    const payload = { ...m, healthScore, status };

    const tenantId = req.tenantId ?? 'default';
    const eventResult = await logEvent('telemetry_ingest', sys, payload, undefined, tenantId);
    if (eventResult.error) {
      return res.status(500).json({
        success: false,
        error: eventResult.error.message || 'Failed to write system_events.',
        app: 'MetaShift',
      });
    }

    const healthResult = await updateSystemHealth(sys, {
      status,
      details: { healthScore, latency: m.latency, error_rate: m.error_rate, load: m.load },
    }, tenantId);
    if (healthResult.error) {
      return res.status(500).json({
        success: false,
        error: healthResult.error.message || 'Failed to write system_health.',
        app: 'MetaShift',
      });
    }

    const timestamp = new Date().toISOString();
    setLastTelemetry();
    broadcast({
      type: 'telemetry_ingested',
      system: sys,
      metrics: m,
      healthScore,
      timestamp,
      app: 'MetaShift',
    });
    broadcast({
      type: 'health_updated',
      system: sys,
      healthScore,
      timestamp,
      app: 'MetaShift',
    });
    broadcast({ type: 'dashboard_invalidate', app: 'MetaShift' });

    await evaluateConflicts(sys, m, tenantId).catch((err) =>
      console.error('[telemetry] conflict engine:', err.message)
    );

    return res.status(200).json({
      success: true,
      healthScore,
      app: 'MetaShift',
    });
  } catch (err) {
    console.error('[telemetry] ingest error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Internal server error.',
      app: 'MetaShift',
    });
  }
});

export default router;
