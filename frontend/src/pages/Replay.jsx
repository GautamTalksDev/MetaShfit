import React, { useMemo, useState } from 'react';
import { useConflicts, useReplay } from '../hooks/index.js';
import { Card } from '../components/ui/Card.jsx';

export function Replay() {
  const conflicts = useConflicts();
  const replay = useReplay();
  const [selectedId, setSelectedId] = useState(null);

  const resolved = useMemo(
    () => conflicts.resolutionLog ?? [],
    [conflicts.resolutionLog]
  );

  const handleSelect = async (id) => {
    setSelectedId(id);
    await replay.loadReplay(id);
  };

  const current = replay.replayData;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white font-sans">Replay</h1>
          <p className="text-slate-400 text-sm font-sans mt-1 max-w-xl">
            Browse resolved incidents on the left and inspect the full replay story on the right.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-3">
          <Card className="h-full max-h-[500px] flex flex-col">
            <h2 className="text-sm font-semibold text-slate-200 font-sans mb-2">
              Resolved incidents
            </h2>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {resolved.length === 0 ? (
                <p className="text-slate-500 text-sm font-sans">
                  No resolved incidents yet. Run the demo to generate a replay.
                </p>
              ) : (
                <ul className="space-y-1.5" role="list">
                  {resolved.map((r) => (
                    <li key={r.id + String(r.resolved_at)}>
                      <button
                        type="button"
                        onClick={() => handleSelect(r.id)}
                        className={`w-full text-left px-3 py-2 rounded-md border text-xs font-mono transition-colors ${
                          selectedId === r.id
                            ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-200'
                            : 'border-slate-700/80 bg-slate-900/60 text-slate-200 hover:border-cyan-500/40 hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{r.conflict_type}</span>
                          <span className="text-rose-300 text-[11px] uppercase">
                            {r.severity}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {r.resolved_at
                            ? new Date(r.resolved_at).toLocaleString()
                            : '—'}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-8">
          <Card className="h-full min-h-[260px] flex flex-col">
            <h2 className="text-sm font-semibold text-slate-200 font-sans mb-2">
              Replay details
            </h2>
            <div className="flex-1 min-h-0 overflow-y-auto text-sm font-sans">
              {replay.replayLoading && (
                <p className="text-slate-400">Loading replay…</p>
              )}
              {replay.replayError && (
                <p className="text-rose-400" role="alert">
                  {replay.replayError}
                </p>
              )}
              {!replay.replayLoading && !replay.replayError && !current && (
                <p className="text-slate-500">
                  Select a resolved incident to view its replay story.
                </p>
              )}
              {!replay.replayLoading && !replay.replayError && current && (
                <ReplayDetails data={current} />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ReplayDetails({ data }) {
  const conflict = data.conflict;
  const systemEvents = data.system_events ?? [];
  const resolution = data.resolution;
  const verification = data.verification;

  return (
    <div className="space-y-4">
      {conflict && (
        <section>
          <h3 className="text-xs font-semibold text-rose-300 font-sans uppercase tracking-wider mb-1">
            Conflict
          </h3>
          <div className="text-xs font-mono text-slate-200">
            {conflict.conflict_type}
          </div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
            {conflict.created_at
              ? new Date(conflict.created_at).toLocaleString()
              : ''}
            {conflict.severity && ` · ${conflict.severity}`}
          </div>
        </section>
      )}

      <section>
        <h3 className="text-xs font-semibold text-cyan-300 font-sans uppercase tracking-wider mb-1">
          Events ({systemEvents.length})
        </h3>
        {systemEvents.length === 0 ? (
          <p className="text-xs text-slate-500 font-sans">
            No system events recorded for this incident.
          </p>
        ) : (
          <ul className="space-y-1.5 text-xs font-mono max-h-40 overflow-y-auto" role="list">
            {systemEvents.map((e) => (
              <li
                key={e.id}
                className="flex items-center gap-2 border-b border-slate-800/80 pb-1 last:border-0"
              >
                <span className="text-slate-500 shrink-0 tabular-nums">
                  {e.created_at
                    ? new Date(e.created_at).toLocaleTimeString()
                    : '—'}
                </span>
                <span className="text-cyan-300">{e.event_type}</span>
                {e.source && <span className="text-slate-300">{e.source}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {resolution && (
        <section>
          <h3 className="text-xs font-semibold text-emerald-300 font-sans uppercase tracking-wider mb-1">
            Resolution
          </h3>
          <pre className="text-[11px] text-slate-200 font-mono bg-slate-900/80 border border-slate-800 rounded-md p-2 overflow-x-auto">
            {JSON.stringify(resolution, null, 2)}
          </pre>
        </section>
      )}

      {verification && (
        <section>
          <h3 className="text-xs font-semibold text-fuchsia-300 font-sans uppercase tracking-wider mb-1">
            Verification
          </h3>
          <p className="text-xs text-slate-200 font-sans">
            {verification.failed ? (
              <span className="text-rose-300">
                Failed · Reopened{' '}
                {verification.failed_at
                  ? new Date(verification.failed_at).toLocaleString()
                  : ''}
              </span>
            ) : (
              <span className="text-emerald-300">Passed</span>
            )}
          </p>
        </section>
      )}
    </div>
  );
}

