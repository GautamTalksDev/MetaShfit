export function conflictSystemsLabel(conflictType) {
  if (conflictType === 'priority_mismatch') return 'omni ↔ hypershift';
  if (conflictType === 'resource_contention') return 'workshift ↔ hypershift';
  if (conflictType === 'stale_context') return 'omni';
  return '—';
}

export function lifecycleLabel(ev) {
  const t = ev.type;
  if (t === 'telemetry_ingested') return `Telemetry · ${ev.system ?? '—'}`;
  if (t === 'conflict_detected') return `Conflict · ${ev.conflict?.conflict_type ?? '—'}`;
  if (t === 'resolution_proposed') return `Proposed · ${ev.resolution?.action ?? '—'}`;
  if (t === 'tool_executed') return `Tool · ${ev.tool_name ?? '—'}`;
  if (t === 'conflict_resolved') return 'Resolved';
  if (t === 'resolution_verified') return ev.ok === true ? 'Verified ✓' : 'Verified ✗ (reopened)';
  if (t === 'agent_event') return `Agent · ${ev.event_type ?? 'event'}`;
  return t;
}
