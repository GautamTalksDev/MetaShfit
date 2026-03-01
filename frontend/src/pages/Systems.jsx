import React, { useMemo, useState } from 'react';
import { useHealth, useEvents } from '../hooks/index.js';
import { SystemsGrid } from '../components/SystemsGrid.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'ok', label: 'OK' },
  { id: 'degraded', label: 'Degraded' },
  { id: 'error', label: 'Error' },
];

const SORT_OPTIONS = [
  { id: 'health', label: 'Health' },
  { id: 'load', label: 'Load' },
  { id: 'name', label: 'Name' },
];

export function Systems() {
  const health = useHealth();
  const eventsData = useEvents();
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('health');
  const [selectedSystem, setSelectedSystem] = useState(null);

  const systems = health.systems ?? [];

  const displaySystems = useMemo(() => {
    let list = systems;
    if (statusFilter !== 'all') {
      list = list.filter((s) => s.status === statusFilter);
    }
    list = [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return String(a.component).localeCompare(String(b.component));
      }
      if (sortBy === 'load') {
        return (Number(b.load) || 0) - (Number(a.load) || 0);
      }
      const ah = a.healthScore ?? -1;
      const bh = b.healthScore ?? -1;
      return bh - ah;
    });
    return list;
  }, [systems, statusFilter, sortBy]);

  const relatedEvents = useMemo(() => {
    if (!selectedSystem) return [];
    return (eventsData.events ?? []).filter(
      (ev) => ev.system && ev.system === selectedSystem.component
    );
  }, [eventsData.events, selectedSystem]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white font-sans">Systems</h1>
          <p className="text-slate-400 text-sm font-sans mt-1 max-w-xl">
            Explore every system in your estate, sort by health or load, and drill into recent activity.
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
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-sans">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-md border border-slate-700 bg-slate-900 text-slate-100 text-xs px-2 py-1 font-sans focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <SystemsGrid
        systems={displaySystems}
        loading={health.loading}
        onSelectSystem={setSelectedSystem}
      />

      {selectedSystem && (
        <SystemDetailDrawer
          system={selectedSystem}
          onClose={() => setSelectedSystem(null)}
          events={relatedEvents}
        />
      )}
    </div>
  );
}

function SystemDetailDrawer({ system, onClose, events }) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-stretch justify-end bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for system ${system.component}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-slate-950 border-l border-slate-800 p-5 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-white font-sans">
              {system.component}
            </h2>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              System details and recent activity
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-200 text-sm font-sans focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 rounded"
          >
            ✕
          </button>
        </div>

        <Card className="mb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 font-sans">Status</p>
              <StatusBadge status={system.status} className="mt-1" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-sans">Health</p>
              <p className="text-xl font-mono text-cyan-400 mt-1">
                {system.healthScore != null ? `${system.healthScore}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-sans">Load</p>
              <p className="text-xl font-mono text-slate-300 mt-1">
                {system.load != null ? Number(system.load).toFixed(2) : '—'}
              </p>
            </div>
          </div>
        </Card>

        <Card className="flex-1 flex flex-col min-h-0">
          <h3 className="text-sm font-semibold text-slate-200 font-sans mb-2">
            Recent events
          </h3>
          <div className="flex-1 min-h-0 overflow-y-auto">
            {events.length === 0 ? (
              <p className="text-slate-500 text-sm font-sans">
                No recent events for this system.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs font-mono" role="list">
                {events.map((ev, i) => (
                  <li
                    key={ev.id ?? `${system.component}-${i}`}
                    className="flex items-center gap-2 text-slate-300"
                  >
                    <span className="text-slate-500 shrink-0 tabular-nums">
                      {ev.timestamp
                        ? new Date(ev.timestamp).toLocaleTimeString()
                        : '—'}
                    </span>
                    <span className="text-cyan-400">
                      {ev.type ?? 'event'}
                    </span>
                    {ev.healthScore != null && (
                      <span className="text-emerald-400">
                        health={ev.healthScore}%
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

