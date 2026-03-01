import React from 'react';
import { useUIStore } from '../store/uiStore.js';
import { Button } from './ui/index.js';

/**
 * Hero section: Recent resolutions with prominent Replay CTAs.
 * "Understand exactly what happened."
 */
export function ReplayHero({ resolutionLog }) {
  const openReplay = useUIStore((s) => s.openReplay);
  const recent = (resolutionLog ?? []).slice(0, 5);

  if (recent.length === 0) return null;

  return (
    <section
      className="rounded-xl border border-cyan-500/30 bg-slate-900/70 p-5 mb-6"
      aria-label="Incident Replay"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-white font-sans">
            Incident Replay
          </h2>
          <p className="text-slate-400 text-sm font-sans mt-0.5">
            Understand exactly what happened. Replay any resolved incident.
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" role="list">
        {recent.map((r) => (
          <li
            key={r.id + String(r.resolved_at)}
            className="flex items-center justify-between gap-3 rounded-lg border border-slate-700/80 bg-slate-800/50 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="font-mono text-sm text-slate-200 truncate">
                {r.conflict_type}
              </p>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                {r.resolved_at
                  ? new Date(r.resolved_at).toLocaleString()
                  : '—'}
                {r.severity && ` · ${r.severity}`}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openReplay(r.id)}
              aria-label={`Replay incident ${r.conflict_type}`}
            >
              Replay
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
