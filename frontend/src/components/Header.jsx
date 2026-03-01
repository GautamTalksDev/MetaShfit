import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from './ui/index.js';
import { authStore } from '../store/authStore.js';
import { useTenants } from '../hooks/useTenants.js';

export function Header({
  overallHealth,
  activeConflictsCount,
  demoRunning,
  demoPhaseLabel,
  demoLoading,
  onDemoToggle,
}) {
  const session = authStore((s) => s.session);
  const signOut = authStore((s) => s.signOut);
  const tenantId = authStore((s) => s.tenantId);
  const setTenantId = authStore((s) => s.setTenantId);
  const { tenants } = useTenants();
  const supabase = !!import.meta.env.VITE_SUPABASE_URL;

  return (
    <header
      className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-10"
      role="banner"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-sans">
              <span className="text-cyan-400">Meta</span>
              <span className="text-slate-100">Shift</span>
            </h1>
            <p className="mt-0.5 text-slate-400 text-xs sm:text-sm font-sans">
              See what needs attention and what was done about it
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-6">
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="md"
                loading={demoLoading}
                onClick={onDemoToggle}
              >
                {demoRunning ? 'Stop Demo' : 'Start MetaShift Demo'}
              </Button>
              {demoRunning && (
                <span className="text-emerald-400 text-xs font-medium" role="status">
                  Demo: {demoPhaseLabel ?? 'running'}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2" aria-label="Overall health percentage">
              <span className="text-slate-500 text-sm font-medium font-sans">Health</span>
              <span
                className="text-2xl sm:text-3xl font-bold tabular-nums text-cyan-400 font-mono"
              >
                {overallHealth != null ? `${overallHealth}%` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-2 border-l border-slate-600 pl-4" aria-label="Active conflicts count">
              <span className="text-slate-500 text-sm font-medium font-sans">Conflicts</span>
              <span
                className={`text-xl font-bold tabular-nums font-mono ${
                  activeConflictsCount > 0 ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                {activeConflictsCount}
              </span>
            </div>
            {supabase && session && (
              <>
                {tenants.length > 0 && (
                  <div className="flex items-center gap-2 border-l border-slate-600 pl-4" aria-label="Workspace">
                    <label htmlFor="header-tenant" className="text-slate-500 text-xs font-medium sr-only">
                      Workspace
                    </label>
                    <select
                      id="header-tenant"
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                      className="rounded border border-slate-600 bg-slate-800 text-slate-200 text-xs py-1.5 pl-2 pr-6 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex items-center gap-2 border-l border-slate-600 pl-4">
                  <Link
                    to="/settings"
                    className="text-slate-500 text-xs hover:text-cyan-400"
                  >
                    Usage
                  </Link>
                  <span className="text-slate-500 text-xs truncate max-w-[120px]" title={session.user?.email}>
                    {session.user?.email}
                  </span>
                  <Button variant="ghost" size="sm" onClick={signOut}>
                    Sign out
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
