import React from 'react';
import { Panel } from './ui/index.js';
import { useUIStore } from '../store/uiStore.js';

export function ResolutionLog({ resolutionLog, embedded }) {
  const openReplay = useUIStore((s) => s.openReplay);

  const content = (
    <div className="flex-1 overflow-y-auto min-h-0 max-h-60">
        {resolutionLog.length === 0 ? (
          <p className="p-4 text-slate-500 text-sm font-sans">No resolutions yet.</p>
        ) : (
          <ul className="divide-y divide-slate-700/40" role="list">
            {resolutionLog.map((r) => (
              <li
                key={r.id + String(r.resolved_at)}
                className="px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono"
              >
                <span className="text-slate-500 tabular-nums">
                  {r.resolved_at
                    ? new Date(r.resolved_at).toLocaleTimeString()
                    : '—'}
                </span>
                <span className="text-rose-300">{r.conflict_type}</span>
                <span className="text-slate-400">({r.severity})</span>
                {r.resolution?.note && (
                  <span className="text-emerald-400">{r.resolution.note}</span>
                )}
                <button
                  type="button"
                  onClick={() => openReplay(r.id)}
                  className="ml-auto text-cyan-400 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 rounded"
                  aria-label={`Replay resolution ${r.id}`}
                >
                  Replay
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
  );
  if (embedded) return <div className="p-4 flex flex-col">{content}</div>;
  return (
    <Panel title="Resolution log" titleClassName="text-slate-200/90" className="max-h-60 flex flex-col">
      {content}
    </Panel>
  );
}
