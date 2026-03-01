import React from 'react';
import { Panel } from './ui/index.js';

function formatEventPayload(ev) {
  if (ev.type !== 'agent_event' || !ev.payload) return null;
  const p = ev.payload;
  if (typeof p.text === 'string') return p.text;
  if (ev.event_type === 'tool_result')
    return `${p.tool_name ?? 'tool'} ${p.ok ? '✓' : '✗'}`;
  if (ev.event_type === 'agent_decision' && p.reason)
    return `${p.action ?? 'observe'}: ${String(p.reason).slice(0, 35)}`;
  return p.action ?? p.tool ?? p.tool_name ?? JSON.stringify(p).slice(0, 40);
}

export function EventsFeed({ events, embedded }) {
  const renderTypeBadge = (ev) => {
    const base =
      'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans';
    if (ev.type === 'agent_event') {
      return (
        <span className={`${base} bg-cyan-500/10 text-cyan-300 border border-cyan-500/40`}>
          {ev.event_type ?? 'agent'}
        </span>
      );
    }
    if (ev.type === 'conflict_detected' || ev.type === 'conflict_resolved') {
      const resolved = ev.type === 'conflict_resolved';
      return (
        <span
          className={`${base} ${
            resolved
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
              : 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
          }`}
        >
          {resolved ? 'resolved' : 'conflict'}
        </span>
      );
    }
    return (
      <span className={`${base} bg-cyan-500/10 text-cyan-300 border border-cyan-500/30`}>
        {ev.type ?? 'event'}
      </span>
    );
  };

  const content = (
    <div className="flex-1 overflow-y-auto min-h-0">
      {events.length === 0 ? (
        <p className="p-4 text-slate-500 text-sm font-sans">
          Connect simulator to see live events.
        </p>
      ) : (
        <ul className="divide-y divide-slate-700/50" role="list">
          {events.map((ev, i) => (
            <li
              key={i}
              className="px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs hover:bg-slate-800/40"
            >
              <span className="text-slate-500 shrink-0 tabular-nums">
                {ev.timestamp
                  ? new Date(ev.timestamp).toLocaleTimeString()
                  : '—'}
              </span>
              {renderTypeBadge(ev)}
              {formatEventPayload(ev) && (
                <span className="text-slate-400 truncate max-w-[200px]">
                  {formatEventPayload(ev)}
                </span>
              )}
              {ev.system != null && ev.type !== 'agent_event' && (
                <span className="text-slate-300">{ev.system}</span>
              )}
              {ev.healthScore != null && (
                <span className="text-emerald-400">health={ev.healthScore}%</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  if (embedded) return <div className="max-h-72 flex flex-col overflow-hidden">{content}</div>;
  return (
    <Panel
      title="Live events"
      titleClassName="text-emerald-400/90"
      className="max-h-72 flex flex-col"
    >
      {content}
    </Panel>
  );
}
