/**
 * MetaShift – tool runtime: validate, timeout, log system_event, optional system_health, broadcast.
 * No tool can execute arbitrary code or network; handlers are pure.
 */

import { getTool } from './registry.js';
import { logEvent, updateSystemHealth } from '../services/supabase.js';
import { broadcast } from '../ws.js';

const TOOL_TIMEOUT_MS = 5000;
const SYSTEM_TOOL = 'metashift';

function typeOf(v) {
  if (v === null) return 'null';
  return Array.isArray(v) ? 'array' : typeof v;
}

/**
 * Validate params against schema. Schema: { key: 'string'|'number'|'boolean' }.
 * Params may only contain keys present in schema; types must match.
 */
function validateParams(params, schema) {
  const p = params && typeof params === 'object' ? params : {};
  const keys = Object.keys(schema);
  for (const k of Object.keys(p)) {
    if (!keys.includes(k)) return { valid: false, error: `Unexpected param: ${k}` };
  }
  for (const k of keys) {
    const expected = schema[k];
    const v = p[k];
    if (v === undefined) continue;
    const actual = typeOf(v);
    if (expected === 'number' && actual !== 'number') return { valid: false, error: `Param ${k}: expected number` };
    if (expected === 'string' && actual !== 'string') return { valid: false, error: `Param ${k}: expected string` };
    if (expected === 'boolean' && actual !== 'boolean') return { valid: false, error: `Param ${k}: expected boolean` };
  }
  return { valid: true };
}

/**
 * Which system (if any) to update health for after tool run. Optional.
 */
function healthUpdateForTool(toolName, result) {
  if (toolName === 'align_hypershift_priority_to_omni')
    return { system: 'hypershift', status: 'ok', details: { health_trend: 'stable', tool_result: result } };
  if (toolName === 'pause_hypershift_suggestions')
    return { system: 'hypershift', status: 'ok', details: { health_trend: 'paused_suggestions', tool_result: result } };
  if (toolName === 'set_workshift_degraded_mode')
    return { system: 'workshift', status: result?.degraded_mode ? 'degraded' : 'ok', details: { tool_result: result } };
  if (toolName === 'fallback_omni_to_cached_context' || toolName === 'prune_omni_stale_memory_nodes')
    return { system: 'omni', status: 'ok', details: { health_trend: 'tool_applied', tool_result: result } };
  return null;
}

function runWithTimeout(handler, params, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Tool timeout')), ms);
    Promise.resolve(handler(params))
      .then((r) => {
        clearTimeout(t);
        resolve(r);
      })
      .catch((err) => {
        clearTimeout(t);
        reject(err);
      });
  });
}

/**
 * Execute a whitelisted tool: validate, run with timeout, log event, optional health, broadcast.
 * @param {string} toolName
 * @param {object} params
 * @param {string} [tenantId='default']
 * @returns {Promise<{ ok: boolean, result?: object, error?: string }>}
 */
export async function executeTool(toolName, params, tenantId = 'default') {
  const tool = getTool(toolName);
  if (!tool) {
    return { ok: false, error: 'Unknown or disallowed tool' };
  }

  const validation = validateParams(params, tool.schema);
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  let result;
  try {
    result = await runWithTimeout(tool.handler, params ?? {}, TOOL_TIMEOUT_MS);
  } catch (err) {
    return { ok: false, error: err.message || 'Tool execution failed' };
  }

  const payload = { tool_name: toolName, params: params ?? {}, result };

  try {
    await logEvent('tool_executed', SYSTEM_TOOL, payload, undefined, tenantId);
  } catch (e) {
    console.error('[tools] logEvent failed:', e.message);
  }

  const healthUpdate = healthUpdateForTool(toolName, result);
  if (healthUpdate) {
    try {
      await updateSystemHealth(healthUpdate.system, {
        status: healthUpdate.status,
        details: healthUpdate.details,
      }, tenantId);
    } catch (e) {
      console.error('[tools] updateSystemHealth failed:', e.message);
    }
  }

  broadcast({
    type: 'tool_executed',
    tool_name: toolName,
    params: params ?? {},
    result,
    app: 'MetaShift',
  });

  return { ok: true, result };
}
