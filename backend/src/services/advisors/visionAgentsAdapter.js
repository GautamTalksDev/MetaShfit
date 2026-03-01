/**
 * MetaShift – Vision Agents SDK adapter (optional).
 * Accepts telemetry events and returns visual_representation (topology + heatmap + flow).
 * If the SDK is unavailable or API mismatch, returns a derived structure from events.
 * No static import of vision-agents: safe when package is removed.
 */

const DEFAULT_NODES = [
  { id: 'omni', label: 'omni', kind: 'service' },
  { id: 'hypershift', label: 'hypershift', kind: 'service' },
  { id: 'workshift', label: 'workshift', kind: 'service' },
  { id: 'observer_shift', label: 'observer_shift', kind: 'layer' },
];

const DEFAULT_EDGES = [
  { from: 'omni', to: 'observer_shift' },
  { from: 'hypershift', to: 'observer_shift' },
  { from: 'workshift', to: 'observer_shift' },
];

/**
 * Build derived visual representation from telemetry events (no SDK).
 * @param {Array<{ source?: string, event_type?: string, payload?: object, created_at?: string }>} events
 * @returns {{ topology: { nodes, edges }, heatmap: Record<string, number>, flow: Array<{ from: string, type: string, at: string }> }}
 */
function derivedVisualRepresentation(events) {
  const list = Array.isArray(events) ? events : [];
  const nodes = [...DEFAULT_NODES];
  const edges = [...DEFAULT_EDGES];
  const heatmap = {};
  const flow = [];

  const systems = new Set(['omni', 'hypershift', 'workshift']);
  list.forEach((ev) => {
    const src = ev.source ?? ev.system ?? 'unknown';
    if (src && !systems.has(src)) systems.add(src);
    heatmap[src] = (heatmap[src] ?? 0) + 1;
    flow.push({
      from: src,
      type: ev.event_type ?? ev.type ?? 'event',
      at: ev.created_at ?? ev.timestamp ?? new Date().toISOString(),
    });
  });

  systems.forEach((id) => {
    if (!nodes.some((n) => n.id === id)) {
      nodes.push({ id, label: id, kind: 'service' });
      edges.push({ from: id, to: 'observer_shift' });
    }
  });

  return {
    topology: { nodes, edges },
    heatmap,
    flow: flow.slice(-50),
  };
}

/**
 * Call Vision Agents SDK if available. Resolves to null on missing package or API mismatch.
 * @param {object} payload - { events, options }
 * @returns {Promise<{ topology, heatmap, flow } | null>}
 */
async function tryVisionAgentsSdk(payload) {
  try {
    const mod = await import('vision-agents');
    if (typeof mod?.getVisualRepresentation === 'function') {
      const out = await mod.getVisualRepresentation(payload);
      if (out && (out.topology != null || out.heatmap != null || out.flow != null)) {
        return {
          topology: out.topology ?? { nodes: [], edges: [] },
          heatmap: out.heatmap ?? {},
          flow: Array.isArray(out.flow) ? out.flow : [],
        };
      }
    }
    if (typeof mod?.default === 'function') {
      const out = await mod.default(payload);
      if (out && typeof out === 'object') {
        return {
          topology: out.topology ?? out.visual_representation?.topology ?? { nodes: [], edges: [] },
          heatmap: out.heatmap ?? out.visual_representation?.heatmap ?? {},
          flow: Array.isArray(out.flow) ? out.flow : (out.visual_representation?.flow ?? []),
        };
      }
    }
  } catch (e) {
    if (e?.code !== 'ERR_MODULE_NOT_FOUND' && e?.code !== 'MODULE_NOT_FOUND') {
      console.warn('[visionAgentsAdapter] SDK call failed:', e?.message ?? e);
    }
  }
  return null;
}

/**
 * Adapter: accepts telemetry events and outputs visual_representation.
 * Uses Vision Agents SDK when available; otherwise returns a derived structure.
 * @param {Array<object>} telemetryEvents - list of event objects (source, event_type, payload, created_at, etc.)
 * @param {object} [options] - optional options for the SDK
 * @returns {Promise<{ visual_representation: { topology, heatmap, flow }, source: 'sdk' | 'derived' }>}
 */
export async function getVisualRepresentation(telemetryEvents, options = {}) {
  const payload = { events: telemetryEvents ?? [], options };
  const fromSdk = await tryVisionAgentsSdk(payload);
  if (fromSdk) {
    return {
      visual_representation: fromSdk,
      source: 'sdk',
    };
  }
  const derived = derivedVisualRepresentation(telemetryEvents ?? []);
  return {
    visual_representation: derived,
    source: 'derived',
  };
}
