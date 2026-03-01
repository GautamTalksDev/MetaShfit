/**
 * In-memory pipeline status for observability (last telemetry, last conflict).
 */

let lastTelemetryAt = null;
let lastConflictAt = null;

export function setLastTelemetry() {
  lastTelemetryAt = new Date().toISOString();
}

export function setLastConflict() {
  lastConflictAt = new Date().toISOString();
}

export function getPipelineStatus() {
  return {
    last_telemetry_at: lastTelemetryAt,
    last_conflict_at: lastConflictAt,
  };
}
