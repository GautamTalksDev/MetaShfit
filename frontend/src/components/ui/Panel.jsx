import React from 'react';

export function Panel({
  title,
  titleClassName = '',
  children,
  className = '',
  headerClassName = '',
  minHeight,
  ...rest
}) {
  return (
    <section
      className={`rounded-xl border border-slate-700/80 bg-slate-900/60 overflow-hidden flex flex-col ${className}`}
      style={minHeight ? { minHeight } : undefined}
      {...rest}
    >
      {title && (
        <div
          className={`px-4 py-3 border-b border-slate-700/80 ${headerClassName}`}
        >
          <h2 className={`text-sm font-semibold uppercase tracking-wider ${titleClassName}`}>
            {title}
          </h2>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0">{children}</div>
    </section>
  );
}
