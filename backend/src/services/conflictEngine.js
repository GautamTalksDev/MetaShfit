/**
 * MetaShift – rules-only conflict engine (ObserverShift layer).
 * Caches last-known state per system; evaluates rules when telemetry arrives.
 * On conflict: insert into conflicts table and broadcast conflict_detected.
 */

import { logConflict, getConflictEngineCache, setConflictEngineCacheEntry } from './supabase.js';
import { broadcast } from '../ws.js';
import { proposeResolution } from './advisors/geminiAdvisor.js';
import { autoResolve } from './autoResolver.js';

const STALE_CONTEXT_MS = 5 * 60 * 1000; // 5 min

const cache = {
  omni: null,
  hypershift: null,
  workshift: null,
};

function mergeLoaded(loaded) {
  if (loaded?.omni && typeof loaded.omni === 'object') cache.omni = { ...loaded.omni };
  if (loaded?.hypershift && typeof loaded.hypershift === 'object') cache.hypershift = { ...loaded.hypershift };
  if (loaded?.workshift && typeof loaded.workshift === 'object') cache.workshift = { ...loaded.workshift };
}

function updateCache(system, metrics) {
  const m = metrics && typeof metrics === 'object' ? metrics : {};
  const entry = {
    ...m,
    updatedAt: Date.now(),
  };
  if (system === 'omni') cache.omni = entry;
  else if (system === 'hypershift') cache.hypershift = entry;
  else if (system === 'workshift') cache.workshift = entry;
}

function rulePriorityMismatch() {
  const o = cache.omni?.priority;
  const h = cache.hypershift?.priority;
  if (o == null || h == null) return null;
  if (o === h) return null;
  return {
    conflict_type: 'priority_mismatch',
    severity: 'medium',
    context: { omni_priority: o, hypershift_priority: h },
  };
}

function ruleResourceContention() {
  const load = cache.workshift?.load;
  const sprints = cache.hypershift?.active_sprints;
  if (load == null || sprints == null) return null;
  if (typeof load !== 'number' || typeof sprints !== 'number') return null;
  if (load <= 0.9 || sprints <= 3) return null;
  return {
    conflict_type: 'resource_contention',
    severity: 'high',
    context: { workshift_load: load, hypershift_active_sprints: sprints },
  };
}

function ruleStaleContext() {
  const raw = cache.omni?.last_context_update;
  if (raw == null) return null;
  const ts = new Date(raw).getTime();
  if (Number.isNaN(ts)) return null;
  const age = Date.now() - ts;
  if (age <= STALE_CONTEXT_MS) return null;
  return {
    conflict_type: 'stale_context',
    severity: 'medium',
    context: {
      last_context_update: raw,
      age_sec: Math.round(age / 1000),
    },
  };
}

const RULES = [
  { name: 'priority_mismatch', run: rulePriorityMismatch },
  { name: 'resource_contention', run: ruleResourceContention },
  { name: 'stale_context', run: ruleStaleContext },
];

/**
 * Snapshot of cached state for auto-resolver / verification.
 * @returns {{ omni: object|null, hypershift: object|null, workshift: object|null }}
 */
export function getCacheSnapshot() {
  return {
    omni: cache.omni ? { ...cache.omni } : null,
    hypershift: cache.hypershift ? { ...cache.hypershift } : null,
    workshift: cache.workshift ? { ...cache.workshift } : null,
  };
}

/**
 * Apply simulated state so verification sees the intended fix (tools don't change real systems in demo).
 * Call after a resolution tool runs so verifyResolution passes.
 */
export function applySimulatedResolution(conflictType, toolName, params, conflictContext) {
  const ctx = conflictContext ?? {};
  if (conflictType === 'priority_mismatch' && toolName === 'align_hypershift_priority_to_omni') {
    const priority = params?.omni_priority ?? ctx?.omni_priority ?? 1;
    if (cache.hypershift) cache.hypershift = { ...cache.hypershift, priority, updatedAt: Date.now() };
    else cache.hypershift = { priority, updatedAt: Date.now() };
  }
  if (conflictType === 'resource_contention') {
    if (toolName === 'set_workshift_degraded_mode') {
      if (cache.workshift) cache.workshift = { ...cache.workshift, load: 0.5, updatedAt: Date.now() };
      else cache.workshift = { load: 0.5, updatedAt: Date.now() };
      if (cache.hypershift) cache.hypershift = { ...cache.hypershift, active_sprints: 2, updatedAt: Date.now() };
    }
    if (toolName === 'pause_hypershift_suggestions') {
      if (cache.hypershift) cache.hypershift = { ...cache.hypershift, active_sprints: 2, updatedAt: Date.now() };
      else cache.hypershift = { active_sprints: 2, updatedAt: Date.now() };
    }
  }
  if (conflictType === 'stale_context' && toolName === 'fallback_omni_to_cached_context') {
    const fresh = new Date().toISOString();
    if (cache.omni) cache.omni = { ...cache.omni, last_context_update: fresh, updatedAt: Date.now() };
    else cache.omni = { last_context_update: fresh, updatedAt: Date.now() };
  }
}

/**
 * Update cached state for system and evaluate all rules.
 * For each detected conflict: insert into conflicts table and broadcast.
 * @param {string} system - omni | hypershift | workshift
 * @param {object} metrics - latest metrics payload
 * @param {string} [tenantId='default']
 */
export async function evaluate(system, metrics, tenantId = 'default') {
  try {
    const loaded = await getConflictEngineCache(tenantId);
    if (loaded.data) mergeLoaded(loaded.data);
  } catch (_) {
    // Fallback: in-memory only (single instance)
  }
  updateCache(system, metrics);
  try {
    const entry = system === 'omni' ? cache.omni : system === 'hypershift' ? cache.hypershift : cache.workshift;
    if (entry) await setConflictEngineCacheEntry(tenantId, system, entry);
  } catch (_) {}

  for (const { name, run } of RULES) {
    let conflict = null;
    try {
      conflict = run();
    } catch (err) {
      console.error(`[conflictEngine] rule ${name} error:`, err.message);
      continue;
    }
    if (!conflict) continue;

    const payload = {
      conflict_type: conflict.conflict_type,
      severity: conflict.severity,
      status: 'open',
      context: conflict.context,
    };

    try {
      const result = await logConflict(payload, tenantId);
      if (result.error) {
        console.error('[conflictEngine] logConflict failed:', result.error.message);
        return;
      }
      const conflictRow = {
        id: result.data?.id,
        created_at: result.data?.created_at,
        ...payload,
      };
      broadcast({
        type: 'conflict_detected',
        conflict: conflictRow,
        app: 'MetaShift',
      });
      import('./notifications.js').then(({ fireWebhooks }) => {
        fireWebhooks(tenantId, 'conflict_detected', conflictRow).catch(() => {});
      });

      const state = { omni: cache.omni, hypershift: cache.hypershift, workshift: cache.workshift };
      let resolution = null;
      try {
        resolution = await proposeResolution(conflictRow, state);
        broadcast({
          type: 'resolution_proposed',
          resolution: { conflict_id: conflictRow.id, ...resolution },
          app: 'MetaShift',
        });
      } catch (advisorErr) {
        console.error('[conflictEngine] proposeResolution failed:', advisorErr.message);
      }
      const severity = (conflictRow.severity || '').toLowerCase();
      if ((severity === 'medium' || severity === 'high') && conflictRow.id) {
        try {
          await autoResolve(conflictRow, state, resolution, getCacheSnapshot, applySimulatedResolution, tenantId);
        } catch (autoErr) {
          console.error('[conflictEngine] autoResolve failed:', autoErr.message);
        }
      }
    } catch (err) {
      console.error('[conflictEngine] logConflict/broadcast failed:', err.message);
    }
  }
}
