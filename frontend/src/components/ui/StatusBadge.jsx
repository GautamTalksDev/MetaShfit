import React from 'react';

const variants = {
  ok: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
  degraded: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
  error: 'bg-rose-500/20 text-rose-400 border-rose-500/50',
};

export function StatusBadge({ status, className = '' }) {
  const s = status === 'ok' ? 'ok' : status === 'degraded' ? 'degraded' : 'error';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-medium ${variants[s] ?? variants.error} ${className}`}
      role="status"
      aria-label={`Status: ${status ?? 'unknown'}`}
    >
      {status ?? '—'}
    </span>
  );
}
