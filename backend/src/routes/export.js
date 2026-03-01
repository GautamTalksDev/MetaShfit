/**
 * MetaShift – export API (conflicts and events for date range, JSON or CSV).
 */

import { Router } from 'express';
import { getSystemEventsInWindow, getConflictsInWindow } from '../services/supabase.js';

const router = Router();
const MAX_DAYS = 365;

function parseRange(from, to) {
  const now = new Date();
  let fromDate = from ? new Date(from) : new Date(now);
  let toDate = to ? new Date(to) : new Date(now);
  fromDate.setHours(0, 0, 0, 0);
  toDate.setHours(23, 59, 59, 999);
  const days = (toDate - fromDate) / (24 * 60 * 60 * 1000);
  if (days > MAX_DAYS || days < 0) return null;
  return {
    fromIso: fromDate.toISOString(),
    toIso: toDate.toISOString(),
  };
}

function toCsv(rows, columns) {
  const header = columns.join(',');
  const lines = rows.map((r) =>
    columns.map((c) => {
      const v = r[c];
      if (v == null) return '';
      const s = String(v);
      return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(',')
  );
  return [header, ...lines].join('\n');
}

router.get('/events', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const range = parseRange(req.query.from, req.query.to);
    if (!range) {
      return res.status(400).json({ error: `Invalid or missing date range. Use from and to (max ${MAX_DAYS} days).` });
    }
    const result = await getSystemEventsInWindow(range.fromIso, range.toIso, tenantId);
    if (result.error) {
      return res.status(500).json({ error: result.error.message, data: [] });
    }
    const data = result.data ?? [];
    const format = (req.query.format || 'json').toLowerCase();
    if (format === 'csv') {
      const columns = ['id', 'event_type', 'source', 'created_at'];
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=events.csv');
      return res.send(toCsv(data, columns));
    }
    return res.json({ from: range.fromIso, to: range.toIso, events: data });
  } catch (err) {
    console.error('[export] events error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.get('/conflicts', async (req, res) => {
  try {
    const tenantId = req.tenantId ?? 'default';
    const range = parseRange(req.query.from, req.query.to);
    if (!range) {
      return res.status(400).json({ error: `Invalid or missing date range. Use from and to (max ${MAX_DAYS} days).` });
    }
    const result = await getConflictsInWindow(range.fromIso, range.toIso, tenantId);
    if (result.error) {
      return res.status(500).json({ error: result.error.message, data: [] });
    }
    const data = result.data ?? [];
    const format = (req.query.format || 'json').toLowerCase();
    if (format === 'csv') {
      const columns = ['id', 'conflict_type', 'severity', 'status', 'created_at', 'resolved_at'];
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=conflicts.csv');
      return res.send(toCsv(data, columns));
    }
    return res.json({ from: range.fromIso, to: range.toIso, conflicts: data });
  } catch (err) {
    console.error('[export] conflicts error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;
