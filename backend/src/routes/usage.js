/**
 * MetaShift – usage/billing API (current tenant).
 */

import { Router } from 'express';
import { getUsageForTenant, aggregateUsageForTenant } from '../services/supabase.js';

const router = Router();

function getCurrentPeriod() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const start = `${y}-${m}-01`;
  const lastDay = new Date(y, now.getMonth() + 1, 0);
  const end = `${y}-${m}-${String(lastDay.getDate()).padStart(2, '0')}`;
  return { start, end };
}

/**
 * GET /api/v1/usage?period=2025-02
 * Returns usage_metrics for the current tenant. Period is YYYY-MM (default: current month).
 */
router.get('/', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const periodParam = req.query.period;
    let start;
    let end;
    if (periodParam && /^\d{4}-\d{2}$/.test(periodParam)) {
      const [y, m] = periodParam.split('-');
      start = `${y}-${m}-01`;
      const lastDay = new Date(Number(y), Number(m), 0);
      end = `${y}-${m}-${String(lastDay.getDate()).padStart(2, '0')}`;
    } else {
      const p = getCurrentPeriod();
      start = p.start;
      end = p.end;
    }
    const result = await getUsageForTenant(tenantId, start, end);
    if (result.error) {
      return res.status(500).json({ error: result.error.message, usage: [] });
    }
    return res.json({
      tenant_id: tenantId,
      period_start: start,
      period_end: end,
      usage: result.data ?? [],
    });
  } catch (err) {
    console.error('[usage] get error:', err);
    return res.status(500).json({
      error: err.message || 'Internal server error',
      usage: [],
    });
  }
});

/**
 * POST /api/v1/usage/aggregate
 * Run aggregation for current tenant and current period (upsert usage_metrics).
 */
router.post('/aggregate', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const { start, end } = getCurrentPeriod();
    const result = await aggregateUsageForTenant(tenantId, start, end);
    if (result.error) {
      return res.status(500).json({ error: result.error.message });
    }
    return res.json({ ok: true, usage: result.data });
  } catch (err) {
    console.error('[usage] aggregate error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
