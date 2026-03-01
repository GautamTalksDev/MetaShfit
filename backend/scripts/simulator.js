/**
 * MetaShift – telemetry simulator.
 * Every 2s POSTs random telemetry for omni/hypershift/workshift; sometimes injects bad metrics.
 * Run with: npm run sim (backend must be running).
 */

import 'dotenv/config';

const SYSTEMS = ['omni', 'hypershift', 'workshift'];
const BASE_URL = `http://localhost:${process.env.PORT || 3001}`;
const INGEST_URL = `${BASE_URL}/api/telemetry/ingest`;
const INTERVAL_MS = 2000;
const BAD_METRICS_CHANCE = 0.18;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function generateMetrics(system) {
  const injectError = Math.random() < BAD_METRICS_CHANCE;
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

async function sendIngest(system, metrics) {
  try {
    const res = await fetch(INGEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system, metrics }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(`[sim] ${system} ${res.status}`, data.error || res.statusText);
      return;
    }
    console.log(`[sim] ${system} healthScore=${data.healthScore} latency=${metrics.latency} error_rate=${metrics.error_rate?.toFixed(3)} load=${metrics.load?.toFixed(2)}`);
  } catch (err) {
    console.error('[sim] fetch failed:', err.message);
  }
}

function tick() {
  const system = pick(SYSTEMS);
  const metrics = generateMetrics(system);
  sendIngest(system, metrics);
}

console.log(`[sim] MetaShift telemetry simulator – POST every ${INTERVAL_MS / 1000}s to ${INGEST_URL}`);
tick();
setInterval(tick, INTERVAL_MS);
