/**
 * MetaShift – safe tool registry (whitelist only).
 * Each tool: { schema: { paramName: 'string'|'number'|'boolean' }, handler: (params) => result }.
 * Handlers are pure (no I/O); runtime does logging and broadcast.
 */

const TOOLS = new Map();

function register(name, schema, handler) {
  TOOLS.set(name, { schema: { ...schema }, handler });
}

// 1) align_hypershift_priority_to_omni
register(
  'align_hypershift_priority_to_omni',
  { omni_priority: 'number' },
  (params) => {
    const priority = params?.omni_priority ?? 1;
    return { aligned: true, hypershift_priority_set_to: priority, message: 'Hypershift priority aligned to omni.' };
  }
);

// 2) pause_hypershift_suggestions
register(
  'pause_hypershift_suggestions',
  { duration_sec: 'number' },
  (params) => {
    const sec = Math.min(300, Math.max(1, params?.duration_sec ?? 60));
    return { paused: true, duration_sec: sec, message: `Suggestions paused for ${sec}s.` };
  }
);

// 3) set_workshift_degraded_mode
register(
  'set_workshift_degraded_mode',
  { enabled: 'boolean' },
  (params) => {
    const enabled = params?.enabled ?? true;
    return { degraded_mode: enabled, message: enabled ? 'Workshift in degraded mode.' : 'Workshift in normal mode.' };
  }
);

// 4) fallback_omni_to_cached_context
register(
  'fallback_omni_to_cached_context',
  {},
  () => ({
    fallback: true,
    message: 'Omni using cached context.',
  })
);

// 5) prune_omni_stale_memory_nodes (simulated for demo)
register(
  'prune_omni_stale_memory_nodes',
  { max_age_sec: 'number' },
  (params) => {
    const maxAge = params?.max_age_sec ?? 300;
    const pruned = Math.floor(Math.random() * 8) + 1;
    return { pruned, max_age_sec: maxAge, message: `Simulated prune: ${pruned} stale nodes (max_age=${maxAge}s).` };
  }
);

/**
 * @param {string} name
 * @returns {{ schema: object, handler: (params: object) => object } | null}
 */
export function getTool(name) {
  if (!name || typeof name !== 'string') return null;
  return TOOLS.get(name.trim()) ?? null;
}

/**
 * @returns {string[]}
 */
export function listTools() {
  return Array.from(TOOLS.keys());
}
