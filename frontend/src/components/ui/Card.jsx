import React from 'react';

export function Card({
  children,
  className = '',
  padding = true,
  hover = false,
  ...rest
}) {
  return (
    <div
      className={[
        'rounded-lg border border-slate-700/80 bg-slate-900/60',
        padding && 'p-4',
        hover && 'hover:border-cyan-500/40 transition-colors',
        className,
      ].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
