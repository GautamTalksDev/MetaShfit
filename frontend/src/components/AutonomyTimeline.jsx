import React from 'react';
import { Panel, LifecycleIcon } from './ui/index.js';
import { lifecycleLabel } from '../utils/labels.js';

export function AutonomyTimeline({ lifecycleEvents, maxLifecycle, embedded }) {
  const content = (
    <>
      <p className="text-slate-500 text-xs mb-3 px-4 font-sans">
        Last {maxLifecycle} lifecycle events
      </p>
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 overflow-hidden max-h-[340px] overflow-y-auto relative">
        <div
          className="absolute left-4 top-0 bottom-0 w-px bg-gradient-to-b from-cyan-500/40 via-cyan-500/10 to-transparent timeline-line-pulse"
          aria-hidden
        />
        {lifecycleEvents.length === 0 ? (
          <p className="p-6 text-slate-500 text-sm font-sans">
            Start the demo to see the autonomy story.
          </p>
        ) : (
          <ul className="relative py-2" role="list">
            {lifecycleEvents.map((ev, i) => (
              <li
                key={ev._key ?? i}
                className={`flex items-center gap-4 px-4 py-2.5 hover:bg-slate-800/40 border-b border-slate-700/30 last:border-b-0 ${i === 0 ? 'timeline-item-in' : ''}`}
              >
                <LifecycleIcon type={ev.type} ok={ev.ok} />
                <div className="flex-1 min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0">
                  <span className="font-mono text-sm text-slate-200">
                    {lifecycleLabel(ev)}
                  </span>
                  <span className="text-slate-500 text-xs font-mono tabular-nums">
                    {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString() : ''}
                    {ev.conflict_id && ` · ${String(ev.conflict_id).slice(0, 8)}`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
  if (embedded) return <div className="p-4 overflow-hidden">{content}</div>;
  return (
    <Panel title="Autonomy Timeline" titleClassName="text-cyan-400/90" className="overflow-hidden">
      {content}
    </Panel>
  );
}
