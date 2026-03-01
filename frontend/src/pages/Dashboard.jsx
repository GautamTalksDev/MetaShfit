import React from 'react';
import {
  useHealth,
  useConflicts,
  useEvents,
  useDemo,
  useAgentSession,
} from '../hooks/index.js';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts.js';
import { Header } from '../components/Header.jsx';
import { AttentionStrip } from '../components/AttentionStrip.jsx';
import { FirstRunOnboarding } from '../components/FirstRunOnboarding.jsx';
import { JoinSessionCard } from '../components/JoinSessionCard.jsx';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { ReplayHero } from '../components/ReplayHero.jsx';
import { ErrorBoundary } from '../components/ErrorBoundary.jsx';
import { TrustFooter } from '../components/TrustFooter.jsx';

export function Dashboard() {
  const health = useHealth();
  const conflicts = useConflicts();
  const eventsData = useEvents();
  const demo = useDemo();
  const session = useAgentSession();

  const handleDemoToggle = demo.demoRunning ? demo.stopDemo : demo.startDemo;
  const handleSessionToggle = session.sessionActive ? session.stopSession : session.startSession;

  useKeyboardShortcuts({
    onRefresh: health.refetch,
    onDemoToggle: handleDemoToggle,
  });

  const apiError = health.error;
  const demoError = demo.demoError;
  const showBanner = apiError || demoError;
  const degradedCount = (health.systems ?? []).filter(
    (s) => s.status === 'degraded' || s.status === 'error'
  ).length;

  return (
    <div className="bg-slate-950 text-slate-100 antialiased">
      <Header
        overallHealth={health.overallHealth}
        activeConflictsCount={conflicts.activeConflicts.length}
        demoRunning={demo.demoRunning}
        demoPhaseLabel={demo.demoPhaseLabel}
        demoLoading={demo.demoLoading}
        onDemoToggle={handleDemoToggle}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ErrorBoundary>
          <AttentionStrip
            conflictCount={conflicts.activeConflicts.length}
            degradedCount={degradedCount}
            loading={health.loading}
          />

          {showBanner && (
            <div
              className="mb-4 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-amber-400 text-sm font-sans"
              role="alert"
            >
              {apiError && <span>API: {apiError}</span>}
              {apiError && demoError && ' · '}
              {demoError && <span>Demo: {demoError}</span>}
            </div>
          )}

          <section
            aria-label="Key estate metrics"
            className="mt-4 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <KpiCard
              label="Overall health"
              value={
                health.overallHealth != null
                  ? `${health.overallHealth}%`
                  : '—'
              }
              description="Estate-wide composite score"
            />
            <KpiCard
              label="Active conflicts"
              value={conflicts.activeConflicts.length}
              description="Incidents currently requiring attention"
            />
            <KpiCard
              label="Systems degraded"
              value={degradedCount}
              description="Systems in degraded or error state"
            />
            <KpiCard
              label="Incidents auto-resolved"
              value={conflicts.resolutionLog.length}
              description="Recent conflicts resolved by the agent"
            />
          </section>

          <FirstRunOnboarding
            demoRunning={demo.demoRunning}
            systemsCount={(health.systems ?? []).length}
            conflictCount={conflicts.activeConflicts.length}
            resolutionCount={conflicts.resolutionLog.length}
            onStartDemo={handleDemoToggle}
          />

          <ReplayHero resolutionLog={conflicts.resolutionLog} />

          <JoinSessionCard
            sessionActive={session.sessionActive}
            sessionLoading={session.sessionLoading}
            sessionError={session.sessionError}
            onSessionToggle={handleSessionToggle}
          />

          <DashboardLayout
            health={health}
            conflicts={conflicts}
            eventsData={eventsData}
            onResolve={conflicts.resolve}
          />
        </ErrorBoundary>

        <TrustFooter />
      </main>
    </div>
  );
}

function KpiCard({ label, value, description }) {
  return (
    <section className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-3">
      <p className="text-xs text-slate-500 font-sans uppercase tracking-wide mb-1">
        {label}
      </p>
      <p className="text-2xl font-mono font-semibold text-cyan-400">
        {value}
      </p>
      <p className="text-[11px] text-slate-500 font-sans mt-1">
        {description}
      </p>
    </section>
  );
}
