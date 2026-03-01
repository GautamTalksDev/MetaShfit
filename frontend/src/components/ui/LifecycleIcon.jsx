import React from 'react';

const base = 'w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 border';

const icons = {
  telemetry_ingested: (
    <div className={`${base} border-cyan-500/50 bg-cyan-500/20 text-cyan-400`}>T</div>
  ),
  conflict_detected: (
    <div className={`${base} border-rose-500/50 bg-rose-500/20 text-rose-400`}>!</div>
  ),
  resolution_proposed: (
    <div className={`${base} border-amber-500/50 bg-amber-500/20 text-amber-400`}>→</div>
  ),
  tool_executed: (
    <div className={`${base} border-cyan-500/50 bg-cyan-500/20 text-cyan-400`}>⚡</div>
  ),
  conflict_resolved: (
    <div className={`${base} border-emerald-500/50 bg-emerald-500/20 text-emerald-400`}>✓</div>
  ),
  resolution_verified: null, // handled with ok prop
  agent_event: (
    <div className={`${base} border-amber-500/50 bg-amber-500/20 text-amber-400`}>A</div>
  ),
};

export function LifecycleIcon({ type, ok }) {
  if (type === 'resolution_verified') {
    const pass = ok === true;
    return (
      <div
        className={`${base} ${pass ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400' : 'border-rose-500/50 bg-rose-500/20 text-rose-400'}`}
        aria-hidden
      >
        {pass ? '✔' : '✗'}
      </div>
    );
  }
  return icons[type] ?? (
    <div className={`${base} border-slate-500/50 bg-slate-500/20 text-slate-400`} aria-hidden>?</div>
  );
}
