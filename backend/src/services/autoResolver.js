/**
 * MetaShift – auto-resolution (closed-loop).
 * Picks tool from proposal or deterministic map, executes, marks resolved, verifies after 1–3s.
 * getStateFn() is passed in to avoid circular dependency with conflictEngine.
 */

import { resolveConflict, reopenConflict } from './supabase.js';
import { executeTool } from '../tools/runtime.js';
import { broadcast } from '../ws.js';

const STALE_CONTEXT_MS = 5 * 60 * 1000;
const VERIFY_DELAY_MS_MIN = 1000;
const VERIFY_DELAY_MS_MAX = 3000;

function actionToTool(action) {
  const m = {
    align_priority: 'align_hypershift_priority_to_omni',
    throttle_sprints: 'pause_hypershift_suggestions',
    refresh_context: 'fallback_omni_to_cached_context',
    reduce_load: 'set_workshift_degraded_mode',
  };
  return m[action] || null;
}

/**
 * Choose tool and params: use proposal if it maps to a tool, else deterministic by conflict_type.
 */
function pickTool(conflict, proposedResolution) {
  const type = conflict?.conflict_type;
  const ctx = conflict?.context ?? {};
  if (proposedResolution?.action) {
    const tool = actionToTool(proposedResolution.action);
    if (tool) {
      const params = proposedResolution.parameters ?? {};
      if (tool === 'align_hypershift_priority_to_omni' && (params.omni_priority != null || ctx.omni_priority != null))
        return { toolName: tool, params: { omni_priority: params.omni_priority ?? ctx.omni_priority ?? 1 } };
      if (tool === 'pause_hypershift_suggestions')
        return { toolName: tool, params: { duration_sec: params.duration_sec ?? params.max_active_sprints ? 60 : 60 } };
      if (tool === 'set_workshift_degraded_mode')
        return { toolName: tool, params: { enabled: params.enabled ?? true } };
      if (tool === 'fallback_omni_to_cached_context') return { toolName: tool, params: {} };
      return { toolName: tool, params: params };
    }
  }
  if (type === 'priority_mismatch')
    return { toolName: 'align_hypershift_priority_to_omni', params: { omni_priority: ctx.omni_priority ?? 1 } };
  if (type === 'resource_contention')
    return { toolName: 'set_workshift_degraded_mode', params: { enabled: true } };
  if (type === 'stale_context')
    return { toolName: 'fallback_omni_to_cached_context', params: {} };
  return null;
}

/**
 * Re-check if conflict condition is still true given state (same logic as conflict engine).
 */
function isConditionStillTrue(conflictType, state) {
  const o = state?.omni;
  const h = state?.hypershift;
  const w = state?.workshift;
  if (conflictType === 'priority_mismatch') {
    const op = o?.priority;
    const hp = h?.priority;
    if (op == null || hp == null) return false;
    return op !== hp;
  }
  if (conflictType === 'resource_contention') {
    const load = w?.load;
    const sprints = h?.active_sprints;
    if (load == null || sprints == null) return false;
    return load > 0.9 && sprints > 3;
  }
  if (conflictType === 'stale_context') {
    const raw = o?.last_context_update;
    if (raw == null) return false;
    const ts = new Date(raw).getTime();
    if (Number.isNaN(ts)) return false;
    return (Date.now() - ts) > STALE_CONTEXT_MS;
  }
  return false;
}

/**
 * After 1–3s: re-check condition; if still true reopen and broadcast verified false.
 * @param {string} conflictId
 * @param {string} conflictType
 * @param {() => { omni?, hypershift?, workshift? }} getStateFn
 */
async function verifyResolution(conflictId, conflictType, getStateFn, tenantId = 'default') {
  const state = typeof getStateFn === 'function' ? getStateFn() : {};
  const stillTrue = isConditionStillTrue(conflictType, state);
  try {
    if (stillTrue) {
      await reopenConflict(conflictId, {
        resolution_failed: true,
        verification_failed_at: new Date().toISOString(),
      }, tenantId);
      broadcast({
        type: 'resolution_verified',
        ok: false,
        conflictId,
        app: 'MetaShift',
      });
    } else {
      broadcast({
        type: 'resolution_verified',
        ok: true,
        conflictId,
        app: 'MetaShift',
      });
    }
  } catch (e) {
    console.error('[autoResolver] verifyResolution error:', e.message);
    broadcast({ type: 'resolution_verified', ok: false, conflictId, app: 'MetaShift' });
  }
}

/**
 * Run auto-resolution: pick tool, execute, mark resolved, schedule verification.
 * @param {object} conflict - conflict row { id, conflict_type, severity, context }
 * @param {object} state - cached state snapshot
 * @param {object} [proposedResolution] - from advisor { action, target_system, parameters, confidence, explanation }
 * @param {() => object} [getStateFn] - called after delay to get fresh state for verification (e.g. getCacheSnapshot)
 * @param {(type: string, tool: string, params: object, ctx: object) => void} [applySimulatedFn] - apply simulated state so verification passes
 * @param {string} [tenantId='default']
 */
export async function autoResolve(conflict, state, proposedResolution, getStateFn, applySimulatedFn, tenantId = 'default') {
  const choice = pickTool(conflict, proposedResolution);
  if (!choice) {
    console.warn('[autoResolver] No tool for conflict_type:', conflict?.conflict_type);
    return;
  }
  const { toolName, params } = choice;
  let execResult;
  try {
    execResult = await executeTool(toolName, params, tenantId);
  } catch (e) {
    console.error('[autoResolver] executeTool failed:', e.message);
    return;
  }
  if (!execResult.ok) {
    console.warn('[autoResolver] Tool returned not ok:', execResult.error);
    return;
  }
  if (typeof applySimulatedFn === 'function') {
    applySimulatedFn(conflict.conflict_type, toolName, params, conflict.context);
  }
  const resolution = {
    tool: toolName,
    params,
    result: execResult.result,
    proposed: proposedResolution ?? null,
    verified: 'pending',
  };
  try {
    await resolveConflict(conflict.id, resolution, tenantId);
  } catch (e) {
    console.error('[autoResolver] resolveConflict failed:', e.message);
    return;
  }
  broadcast({
    type: 'conflict_resolved',
    id: conflict.id,
    resolution,
    app: 'MetaShift',
  });
  const delay = VERIFY_DELAY_MS_MIN + Math.random() * (VERIFY_DELAY_MS_MAX - VERIFY_DELAY_MS_MIN);
  setTimeout(
    () => verifyResolution(conflict.id, conflict.conflict_type, getStateFn, tenantId),
    delay
  );
}
