import React, { useMemo, useState } from 'react';
import { useConflicts, useEvents } from '../hooks/index.js';
import { useUIStore } from '../store/uiStore.js';
import { Card } from '../components/ui/Card.jsx';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'resolved', label: 'Resolved' },
];

export function Incidents() {
  const conflicts = useConflicts();
  const eventsData = useEvents();
  const openReplay = useUIStore((s) => s.openReplay);
  const [statusFilter, setStatusFilter] = useState('all');

  const rows = useMemo(() => {
    const activeRows = (conflicts.activeConflicts ?? []).map((c) => ({
      id: c.id,
      type: c.conflict_type,
      severity: c.severity,
      status: 'active',
      startedAt: c.created_at ?? null,
      resolvedAt: null,
    }));
    const resolvedRows = (conflicts.resolutionLog ?? []).map((r) => ({
      id: r.id,
      type: r.conflict_type,
      severity: r.severity,
      status: 'resolved',
      startedAt: null,
      resolvedAt: r.resolved_at ?? null,
    }));
    let combined = [...activeRows, ...resolvedRows];
    if (statusFilter === 'active') {
      combined = combined.filter((r) => r.status === 'active');
    } else if (statusFilter === 'resolved') {
      combined = combined.filter((r) => r.status === 'resolved');
    }
    combined.sort((a, b) => {
      const at = a.resolvedAt || a.startedAt || '';
      const bt = b.resolvedAt || b.startedAt || '';
      return String(bt).localeCompare(String(at));
    });
    return combined;
  }, [conflicts.activeConflicts, conflicts.resolutionLog, statusFilter]);

  const incidentCounts = {
    active: (conflicts.activeConflicts ?? []).length,
    resolved: (conflicts.resolutionLog ?? []).length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white font-sans">Incidents</h1>
          <p className="text-slate-400 text-sm font-sans mt-1 max-w-xl">
            See every conflict the agent has handled, what was resolved, and jump into detailed replays.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-sans">Status</span>
            <div className="inline-flex rounded-full bg-slate-900/80 border border-slate-700/80 p-0.5">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 text-xs rounded-full font-medium font-sans ${
                    statusFilter === f.id
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 font-sans">
            <span>Active: {incidentCounts.active}</span>
            <span>Resolved: {incidentCounts.resolved}</span>
          </div>
        </div>
      </header>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs font-mono">
            <thead className="bg-slate-900/80 border-b border-slate-800">
              <tr className="text-left text-slate-500">
                <th className="px-3 py-2 font-normal">ID</th>
                <th className="px-3 py-2 font-normal">Type</th>
                <th className="px-3 py-2 font-normal">Severity</th>
                <th className="px-3 py-2 font-normal">Status</th>
                <th className="px-3 py-2 font-normal">Started</th>
                <th className="px-3 py-2 font-normal">Resolved</th>
                <th className="px-3 py-2 font-normal text-right">Replay</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-4 text-center text-slate-500 font-sans text-sm"
                  >
                    No incidents yet. Run the demo to see conflicts detected and resolved.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={`${r.id}-${r.status}`}
                    className="border-b border-slate-800/80 hover:bg-slate-900/70 cursor-pointer"
                    onClick={() => openReplay(r.id)}
                  >
                    <td className="px-3 py-2 text-slate-400">
                      {String(r.id).slice(0, 8)}
                    </td>
                    <td className="px-3 py-2 text-slate-200">{r.type}</td>
                    <td className="px-3 py-2 text-rose-300">{r.severity}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans ${
                          r.status === 'active'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {r.status === 'active' ? 'Active' : 'Resolved'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-400">
                      {r.startedAt
                        ? new Date(r.startedAt).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-400">
                      {r.resolvedAt
                        ? new Date(r.resolvedAt).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openReplay(r.id);
                        }}
                        className="text-cyan-400 hover:text-cyan-200 font-sans text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 rounded"
                      >
                        Open replay
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <IncidentActivitySummary events={eventsData.lifecycleEvents} />
    </div>
  );
}

function IncidentActivitySummary({ events }) {
  const conflictEvents = (events ?? []).filter(
    (ev) => ev.type === 'conflict_detected' || ev.type === 'conflict_resolved'
  );

  if (conflictEvents.length === 0) return null;

  return (
    <Card>
      <h2 className="text-sm font-semibold text-slate-200 font-sans mb-2">
        Recent conflict activity
      </h2>
      <ul className="space-y-1.5 text-xs font-mono" role="list">
        {conflictEvents.slice(0, 12).map((ev, i) => (
          <li key={ev._key ?? i} className="flex items-center gap-2">
            <span className="text-slate-500 shrink-0 tabular-nums">
              {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString() : '—'}
            </span>
            <span
              className={
                ev.type === 'conflict_detected'
                  ? 'text-rose-300'
                  : 'text-emerald-300'
              }
            >
              {ev.type === 'conflict_detected'
                ? 'Conflict detected'
                : 'Conflict resolved'}
            </span>
            {ev.conflict?.conflict_type && (
              <span className="text-slate-300">
                {ev.conflict.conflict_type}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

