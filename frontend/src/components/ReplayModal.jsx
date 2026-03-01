import React, { useEffect, useRef } from 'react';
import { Button } from './ui/index.js';
import { useUIStore } from '../store/uiStore.js';

const SCENES = [
  { id: 'conflict', label: 'Scene 1 · Conflict', color: 'rose' },
  { id: 'events', label: 'Scene 2 · Events', color: 'cyan' },
  { id: 'resolution', label: 'Scene 3 · Resolution', color: 'emerald' },
  { id: 'verification', label: 'Scene 4 · Verification', color: 'fuchsia' },
];

function useFocusTrap(active) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!active || !containerRef.current) return;
    const el = containerRef.current;
    const focusables = el.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    function handleKeyDown(e) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }

    first?.focus();
    el.addEventListener('keydown', handleKeyDown);
    return () => el.removeEventListener('keydown', handleKeyDown);
  }, [active]);

  return containerRef;
}

export function ReplayModal({ data, loading, error, loadReplay }) {
  const { replayOpen, selectedIncidentId, closeReplay } = useUIStore();
  const [activeTab, setActiveTab] = React.useState('conflict');
  const containerRef = useFocusTrap(replayOpen);

  useEffect(() => {
    if (selectedIncidentId && replayOpen) {
      setActiveTab('conflict');
      loadReplay(selectedIncidentId);
    }
  }, [selectedIncidentId, replayOpen, loadReplay]);

  if (!replayOpen) return null;

  const conflict = data?.conflict;
  const system_events = data?.system_events ?? [];
  const resolution = data?.resolution;
  const verification = data?.verification;

  function exportJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `metashift-replay-${conflict?.id?.slice(0, 8) ?? 'incident'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) closeReplay();
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') closeReplay();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="replay-modal-title"
    >
      <div
        ref={containerRef}
        className="bg-slate-900 border border-cyan-500/30 rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
          <h3 id="replay-modal-title" className="text-lg font-semibold text-cyan-400 font-sans">
            Incident Replay
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={closeReplay}
            aria-label="Close replay modal"
          >
            ✕
          </Button>
        </div>

        {/* Stepper / tabs */}
        <div className="flex border-b border-slate-700 px-4 gap-1" role="tablist" aria-label="Replay scenes">
          {SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={activeTab === scene.id}
              aria-controls={`panel-${scene.id}`}
              id={`tab-${scene.id}`}
              onClick={() => setActiveTab(scene.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
                activeTab === scene.id
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {scene.label.split(' · ')[0]}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading && <p className="text-slate-400 font-sans">Loading replay…</p>}
          {error && <p className="text-rose-400 font-sans" role="alert">{error}</p>}
          {!loading && !error && data && (
            <>
              {activeTab === 'conflict' && conflict && (
                <div
                  id="panel-conflict"
                  role="tabpanel"
                  aria-labelledby="tab-conflict"
                  className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-4"
                >
                  <div className="text-xs text-rose-400/80 uppercase tracking-wider mb-2 font-sans">Scene 1 · Conflict</div>
                  <div className="font-mono text-sm text-slate-200">{conflict.conflict_type}</div>
                  <div className="text-xs text-slate-500 font-mono mt-1">
                    {conflict.created_at ? new Date(conflict.created_at).toLocaleString() : ''}
                    {' · '}{conflict.severity}
                  </div>
                  {conflict.context && Object.keys(conflict.context).length > 0 && (
                    <pre className="mt-2 text-xs text-slate-400 overflow-x-auto font-mono">
                      {JSON.stringify(conflict.context, null, 2)}
                    </pre>
                  )}
                </div>
              )}
              {activeTab === 'events' && (
                <div
                  id="panel-events"
                  role="tabpanel"
                  aria-labelledby="tab-events"
                  className="rounded-lg border border-cyan-500/20 bg-slate-800/50 p-4"
                >
                  <div className="text-xs text-cyan-400/80 uppercase tracking-wider mb-2 font-sans">
                    Scene 2 · Events ({system_events.length})
                  </div>
                  <ul className="space-y-2 max-h-48 overflow-y-auto" role="list">
                    {system_events.map((e) => (
                      <li key={e.id} className="flex items-center gap-2 text-xs font-mono border-b border-slate-700/50 pb-2 last:border-0">
                        <span className="text-slate-500 shrink-0 tabular-nums">
                          {e.created_at ? new Date(e.created_at).toLocaleTimeString() : '—'}
                        </span>
                        <span className="text-cyan-400">{e.event_type}</span>
                        <span className="text-slate-400">{e.source}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {activeTab === 'resolution' && resolution && (
                <div
                  id="panel-resolution"
                  role="tabpanel"
                  aria-labelledby="tab-resolution"
                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4"
                >
                  <div className="text-xs text-emerald-400/80 uppercase tracking-wider mb-2 font-sans">Scene 3 · Resolution</div>
                  <pre className="text-xs text-slate-300 overflow-x-auto font-mono">
                    {JSON.stringify(resolution, null, 2)}
                  </pre>
                </div>
              )}
              {activeTab === 'verification' && (
                <div
                  id="panel-verification"
                  role="tabpanel"
                  aria-labelledby="tab-verification"
                  className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-4"
                >
                  <div className="text-xs text-slate-400 uppercase tracking-wider mb-2 font-sans">Scene 4 · Verification</div>
                  <p className="text-sm text-slate-300 font-sans">
                    {verification?.failed ? (
                      <span className="text-rose-400">
                        Failed · Reopened {verification.failed_at ? new Date(verification.failed_at).toLocaleString() : ''}
                      </span>
                    ) : (
                      <span className="text-emerald-400">Passed</span>
                    )}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
        <div className="px-6 py-4 border-t border-slate-700 flex justify-end gap-2">
          {data && (
            <Button variant="primary" size="md" onClick={exportJson}>
              Export JSON
            </Button>
          )}
          <Button variant="secondary" size="md" onClick={closeReplay}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
