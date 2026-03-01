import React from 'react';
import { Card, StatusBadge } from './ui/index.js';

function SystemCardSkeleton() {
  return (
    <Card className="animate-pulse">
      <div className="flex items-start justify-between gap-2">
        <div className="h-4 w-24 bg-slate-700 rounded" />
        <div className="h-5 w-14 bg-slate-700 rounded" />
      </div>
      <div className="mt-3 flex gap-4">
        <div>
          <div className="h-3 w-12 bg-slate-700 rounded mb-1" />
          <div className="h-6 w-12 bg-slate-700 rounded" />
        </div>
        <div>
          <div className="h-3 w-10 bg-slate-700 rounded mb-1" />
          <div className="h-6 w-14 bg-slate-700 rounded" />
        </div>
      </div>
    </Card>
  );
}

export function SystemsGrid({ systems, loading, onSelectSystem }) {
  if (loading && systems.length === 0) {
    return (
      <section aria-label="Systems">
        <h2 className="text-sm font-semibold text-cyan-400/90 uppercase tracking-wider mb-3 font-sans">
          Systems
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <SystemCardSkeleton key={i} />
          ))}
        </div>
      </section>
    );
  }

  if (systems.length === 0) {
    return (
      <section aria-label="Systems">
        <h2 className="text-sm font-semibold text-cyan-400/90 uppercase tracking-wider mb-3 font-sans">
          Systems
        </h2>
        <Card className="text-center py-8">
          <p className="text-slate-500 text-sm font-sans mb-2">
            No systems yet.
          </p>
          <p className="text-slate-500 text-xs font-sans">
            Run the MetaShift demo to see systems.
          </p>
        </Card>
      </section>
    );
  }

  return (
    <section aria-label="Systems">
      <h2 className="text-sm font-semibold text-cyan-400/90 uppercase tracking-wider mb-3 font-sans">
        Systems
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {systems.map((s) => (
          <Card
            key={s.component}
            hover
            padding
            className={onSelectSystem ? 'cursor-pointer' : undefined}
            onClick={onSelectSystem ? () => onSelectSystem(s) : undefined}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono font-medium text-white capitalize">
                {s.component}
              </span>
              <StatusBadge status={s.status} />
            </div>
            <div className="mt-3 flex items-baseline gap-4">
              <div>
                <span className="text-slate-500 text-xs font-sans">Health</span>
                <p className="text-lg font-bold text-cyan-400 tabular-nums font-mono">
                  {s.healthScore != null ? `${s.healthScore}%` : '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-500 text-xs font-sans">Load</span>
                <p className="text-lg font-mono text-slate-300 tabular-nums">
                  {s.load != null ? Number(s.load).toFixed(2) : '—'}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
