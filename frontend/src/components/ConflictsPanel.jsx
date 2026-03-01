import React from 'react';
import { Panel, Button } from './ui/index.js';
import { conflictSystemsLabel } from '../utils/labels.js';
import { useUIStore } from '../store/uiStore.js';

function ConflictItem({ conflict, onResolve, resolving }) {
  const openReplay = useUIStore((s) => s.openReplay);

  return (
    <li
      className="flex items-start justify-between gap-3 border border-rose-500/25 rounded-lg px-3 py-2 bg-slate-900/80"
      data-conflict-id={conflict.id}
    >
      <div className="space-y-1 text-xs min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-rose-300 truncate">
            {conflict.conflict_type}
          </span>
          <span className="text-slate-500 font-sans">
            {conflictSystemsLabel(conflict.conflict_type)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/40 font-sans uppercase">
            {conflict.severity}
          </span>
          {conflict.id && (
            <span className="font-mono text-slate-500">
              #{String(conflict.id).slice(0, 8)}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button
          variant="primary"
          size="sm"
          onClick={() => openReplay(conflict.id)}
          aria-label={`Replay incident ${conflict.id}`}
        >
          Replay
        </Button>
        <Button
          variant="success"
          size="sm"
          disabled={resolving}
          loading={resolving}
          onClick={() => onResolve(conflict)}
          aria-label={`Resolve conflict ${conflict.conflict_type}`}
        >
          Resolve
        </Button>
      </div>
    </li>
  );
}

export function ConflictsPanel({
  activeConflicts,
  resolvingIds,
  loading,
  onResolve,
}) {
  if (loading && activeConflicts.length === 0) {
    return (
      <Panel
        title="Active conflicts"
        titleClassName="text-rose-400/90"
        minHeight={120}
      >
        <div className="p-4 space-y-2">
          <div className="h-4 w-3/4 bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-1/2 bg-slate-700 rounded animate-pulse" />
        </div>
      </Panel>
    );
  }

  return (
    <Panel
      title="Active conflicts"
      titleClassName="text-rose-400/90"
      minHeight={120}
    >
      <div className="rounded-lg border border-rose-500/30 bg-slate-900/70 p-4 min-h-[120px] flex-1">
        {activeConflicts.length === 0 ? (
          <p className="text-slate-500 text-sm font-sans">No active conflicts.</p>
        ) : (
          <ul className="space-y-2" role="list">
            {activeConflicts.map((c) => (
              <ConflictItem
                key={c.id}
                conflict={c}
                onResolve={onResolve}
                resolving={resolvingIds.includes(c.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
