import React from 'react';

const variants = {
  primary:
    'border-cyan-500/60 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 focus-visible:ring-2 focus-visible:ring-cyan-400/50',
  success:
    'border-emerald-500/60 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 focus-visible:ring-2 focus-visible:ring-emerald-400/50',
  danger:
    'border-rose-500/50 text-rose-400 hover:bg-rose-500/10 focus-visible:ring-2 focus-visible:ring-rose-400/50',
  secondary:
    'border-slate-600 text-slate-300 hover:bg-slate-700 focus-visible:ring-2 focus-visible:ring-slate-400/50',
  ghost:
    'border-transparent text-slate-400 hover:text-white hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-slate-400/50',
};

const sizes = {
  sm: 'px-2 py-1 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled,
  loading,
  children,
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center rounded-lg border font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900',
        variants[variant] ?? variants.primary,
        sizes[size] ?? sizes.md,
        className,
      ].join(' ')}
      {...rest}
    >
      {loading ? '…' : children}
    </button>
  );
}
