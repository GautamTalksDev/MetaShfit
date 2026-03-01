import React from 'react';

/**
 * "What needs attention" strip: X conflicts · Y degraded systems.
 * One click scrolls to the relevant section.
 */
export function AttentionStrip({
  conflictCount,
  degradedCount,
  loading,
}) {
  const hasAttention = (conflictCount > 0 || degradedCount > 0) && !loading;

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div
      className="border-b border-slate-700/80 bg-slate-900/50 px-4 py-2 flex flex-wrap items-center gap-3 font-sans text-sm"
      role="region"
      aria-label="What needs attention"
    >
      <span className="text-slate-500">What needs attention:</span>
      {loading ? (
        <span className="text-slate-500">Loading…</span>
      ) : conflictCount === 0 && degradedCount === 0 ? (
        <span className="text-emerald-500/90">All clear</span>
      ) : (
        <>
      {conflictCount > 0 && (
        <button
          type="button"
          onClick={() => scrollTo('dashboard-conflicts')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/40 hover:bg-rose-500/30 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
          aria-label={`${conflictCount} active conflict${conflictCount !== 1 ? 's' : ''}; click to view`}
        >
          <span className="font-mono font-semibold tabular-nums">{conflictCount}</span>
          <span>conflict{conflictCount !== 1 ? 's' : ''}</span>
        </button>
      )}
      {degradedCount > 0 && (
        <button
          type="button"
          onClick={() => scrollTo('dashboard-systems')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
          aria-label={`${degradedCount} degraded system${degradedCount !== 1 ? 's' : ''}; click to view`}
        >
          <span className="font-mono font-semibold tabular-nums">{degradedCount}</span>
          <span>degraded system{degradedCount !== 1 ? 's' : ''}</span>
        </button>
      )}
      {hasAttention && (
        <span className="text-slate-500 text-xs ml-1">
          Click to jump to section
        </span>
      )}
        </>
      )}
    </div>
  );
}
