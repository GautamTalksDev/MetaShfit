import React from 'react';
import { useToastStore } from '../store/toastStore.js';

const typeStyles = {
  info: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400',
  success: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/50 bg-amber-500/10 text-amber-400',
  error: 'border-rose-500/50 bg-rose-500/10 text-rose-400',
};

export function Toasts() {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-lg border px-4 py-2 text-sm font-sans shadow-lg ${typeStyles[t.type] ?? typeStyles.info}`}
          role="status"
        >
          <div className="flex items-center justify-between gap-3">
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="shrink-0 opacity-70 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset rounded"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
