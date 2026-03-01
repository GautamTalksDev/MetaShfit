/**
 * MetaShift – in-process demo runner. Scripted phases for demos/sales.
 * Phase 1: normal → Phase 2: degradation → Phase 3: conflict → Phase 4: resolution (then loop).
 */

const SYSTEMS = ['omni', 'hypershift', 'workshift'];
const INTERVAL_MS = 2000;
const PHASE_DURATION_MS = 15 * 1000; // 15s per phase

const PHASES = [
  { id: 'normal', label: 'Normal', badChance: 0.06 },
  { id: 'degradation', label: 'Injecting load…', badChance: 0.45 },
  { id: 'conflict', label: 'Conflict detected', badChance: 0.7 },
  { id: 'resolution', label: 'Resolving…', badChance: 0.35 },
];

let intervalId = null;
let phaseIndex = 0;
let phaseStartedAt = null;
let onPhaseChange = null;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function getCurrentPhase() {
  if (!phaseStartedAt) return PHASES[0];
  const elapsed = Date.now() - phaseStartedAt;
  const index = Math.min(
    Math.floor(elapsed / PHASE_DURATION_MS) % PHASES.length,
    PHASES.length - 1
  );
  return PHASES[index];
}

function generateMetrics(system, badChance) {
  const injectError = Math.random() < (badChance ?? 0.18);
  const base = injectError
    ? {
        latency: Math.round(rand(800, 2200)),
        error_rate: rand(0.05, 0.25),
        load: rand(0.75, 1.0),
      }
    : {
        latency: Math.round(rand(15, 180)),
        error_rate: rand(0, 0.02),
        load: rand(0.1, 0.55),
      };
  if (system === 'omni') {
    if (Math.random() < 0.2) base.priority = Math.floor(rand(1, 6));
    if (Math.random() < 0.15)
      base.last_context_update = new Date(Date.now() - 6 * 60 * 1000).toISOString();
  }
  if (system === 'hypershift') {
    if (Math.random() < 0.25) base.priority = Math.floor(rand(1, 6));
    if (Math.random() < 0.25) base.active_sprints = Math.floor(rand(2, 9));
  }
  return base;
}

async function tick(port) {
  const phase = getCurrentPhase();
  const base = `http://127.0.0.1:${port}`;
  const url = `${base}/api/telemetry/ingest`;
  const system = pick(SYSTEMS);
  const metrics = generateMetrics(system, phase.badChance);
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system, metrics }),
    });
  } catch (err) {
    console.error('[demoRunner] ingest failed:', err.message);
  }
}

/**
 * Start the in-process demo (scripted phases, telemetry every 2s).
 * @param {number} port - server port for self-POST
 * @param {{ onPhaseChange?: (phase: string, label: string) => void }} [opts]
 * @returns {{ ok: boolean, message?: string, instructions?: string }}
 */
export function start(port, opts = {}) {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  onPhaseChange = opts.onPhaseChange ?? null;
  phaseIndex = 0;
  phaseStartedAt = Date.now();
  const p = Number(port) || Number(process.env.PORT) || 3001;
  const phase = getCurrentPhase();
  if (onPhaseChange) onPhaseChange(phase.id, phase.label);
  tick(p);
  intervalId = setInterval(() => {
    const next = getCurrentPhase();
    if (next.id !== PHASES[phaseIndex].id) {
      phaseIndex = PHASES.findIndex((ph) => ph.id === next.id);
      if (onPhaseChange) onPhaseChange(next.id, next.label);
    }
    tick(p);
  }, INTERVAL_MS);
  return { ok: true, message: 'Demo started. Scripted story: normal → degradation → conflict → resolution.' };
}

/**
 * Stop the in-process demo.
 * @returns {{ ok: boolean, message?: string }}
 */
export function stop() {
  if (!intervalId) {
    return { ok: true, message: 'Demo was not running.' };
  }
  clearInterval(intervalId);
  intervalId = null;
  phaseStartedAt = null;
  phaseIndex = 0;
  return { ok: true, message: 'Demo stopped.' };
}

/**
 * @returns {{ running: boolean, phase?: string, phaseLabel?: string }}
 */
export function status() {
  const running = intervalId != null;
  const phase = running ? getCurrentPhase() : null;
  return {
    running,
    phase: phase?.id ?? null,
    phaseLabel: phase?.label ?? null,
  };
}
