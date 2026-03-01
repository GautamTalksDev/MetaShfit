/**
 * MetaShift – health API (ObserverShift layer).
 * GET /api/health/overall, GET /api/health/topology
 */

import { Router } from 'express';
import {
  getRecentSystemHealth,
  getRecentSystemEvents,
  getSystemTopology,
  getTopologyEdges,
  listActiveConflicts,
} from '../services/supabase.js';
import { getPipelineStatus } from '../services/pipelineStatus.js';

const HEALTH_LIMIT = 100;
const EVENTS_LIMIT = 20;

function scoreFromStatus(status) {
  if (status === 'ok') return 100;
  if (status === 'degraded') return 50;
  return 0;
}

function computeOverallHealth(rows) {
  if (!rows?.length) return null;
  let sum = 0;
  let count = 0;
  for (const r of rows) {
    const score = r.details?.healthScore != null
      ? Number(r.details.healthScore)
      : scoreFromStatus(r.status);
    if (!Number.isNaN(score)) {
      sum += score;
      count += 1;
    }
  }
  return count ? Math.round(sum / count) : null;
}

function systemsFromHealthRows(rows) {
  if (!rows?.length) return [];
  const byComponent = new Map();
  for (const r of rows) {
    if (!byComponent.has(r.component)) {
      byComponent.set(r.component, {
        component: r.component,
        status: r.status,
        healthScore: r.details?.healthScore ?? scoreFromStatus(r.status),
        load: r.details?.load,
        checked_at: r.checked_at,
        created_at: r.created_at,
      });
    }
  }
  return Array.from(byComponent.values()).sort(
    (a, b) => new Date(b.checked_at || b.created_at) - new Date(a.checked_at || a.created_at)
  );
}

const router = Router();

router.get('/ping', (_req, res) => {
  res.json({ ok: true, app: 'MetaShift' });
});

router.get('/pipeline', (_req, res) => {
  res.json({ app: 'MetaShift', ...getPipelineStatus() });
});

router.get('/status', (_req, res) => {
  res.json({
    app: 'MetaShift',
    status: 'operational',
    updated: new Date().toISOString(),
  });
});

router.get('/overall', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const healthResult = await getRecentSystemHealth(HEALTH_LIMIT, tenantId);
    const eventsResult = await getRecentSystemEvents(EVENTS_LIMIT, tenantId);
    const conflictsResult = await listActiveConflicts(tenantId);

    const healthRows = healthResult.error ? [] : (healthResult.data ?? []);
    const eventRows = eventsResult.error ? [] : (eventsResult.data ?? []);
    const activeConflicts = conflictsResult.error ? [] : (conflictsResult.data ?? []);

    const overall_health = computeOverallHealth(healthRows);
    const systems = systemsFromHealthRows(healthRows);
    const recent_events = eventRows.map((e) => ({
      id: e.id,
      event_type: e.event_type,
      source: e.source,
      payload: e.payload,
      created_at: e.created_at,
    }));

    return res.json({
      app: 'MetaShift',
      overall_health,
      active_conflicts_count: activeConflicts.length,
      systems,
      recent_events,
    });
  } catch (err) {
    console.error('[health] overall error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      overall_health: null,
      active_conflicts_count: 0,
      systems: [],
      recent_events: [],
      error: err.message || 'Internal server error',
    });
  }
});

router.get('/topology', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const result = await getSystemTopology(tenantId);
    const edgeResult = await getTopologyEdges(tenantId);
    const rows = result.error ? [] : (result.data ?? []);
    const edgeRows = edgeResult.error ? [] : (edgeResult.data ?? []);

    const nameToId = new Map(rows.map((r) => [r.name, r.id]));
    const nodes = rows.map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      meta: r.meta,
      created_at: r.created_at,
    }));
    const edges = edgeRows
      .filter((e) => nameToId.has(e.from_name) && nameToId.has(e.to_name))
      .map((e) => ({ source: nameToId.get(e.from_name), target: nameToId.get(e.to_name) }));

    return res.json({
      app: 'MetaShift',
      nodes,
      edges,
    });
  } catch (err) {
    console.error('[health] topology error:', err);
    return res.status(500).json({
      app: 'MetaShift',
      nodes: [],
      edges: [],
      error: err.message || 'Internal server error',
    });
  }
});

export default router;
