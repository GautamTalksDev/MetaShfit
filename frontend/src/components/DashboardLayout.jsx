import React, { useState } from 'react';
import { SystemsGrid } from './SystemsGrid.jsx';
import { ConflictsPanel } from './ConflictsPanel.jsx';
import { TopologyPanel } from './TopologyPanel.jsx';
import { EventsFeed } from './EventsFeed.jsx';
import { AutonomyTimeline } from './AutonomyTimeline.jsx';
import { ResolutionLog } from './ResolutionLog.jsx';

const TABS = [
  { id: 'events', label: 'Live events', icon: '◆' },
  { id: 'timeline', label: 'Autonomy Timeline', icon: '▸' },
  { id: 'resolution', label: 'Resolution log', icon: '✓' },
];

export function DashboardLayout({
  health,
  conflicts,
  eventsData,
  onResolve,
}) {
  const [secondaryTab, setSecondaryTab] = useState('events');

  const {
    systems,
    topology,
    loading: healthLoading,
  } = health;
  const {
    activeConflicts,
    resolutionLog,
    resolvingIds,
    loading: conflictsLoading,
  } = conflicts;
  const { events, lifecycleEvents, maxLifecycle } = eventsData;

  return (
    <div className="space-y-6">
      {/* Primary: health + conflicts + systems */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <div id="dashboard-systems" className="lg:col-span-7 scroll-mt-4">
          <SystemsGrid systems={systems} loading={healthLoading} />
        </div>
        <div id="dashboard-conflicts" className="lg:col-span-5 space-y-4 scroll-mt-4">
          <ConflictsPanel
            activeConflicts={activeConflicts}
            resolvingIds={resolvingIds}
            loading={conflictsLoading}
            onResolve={onResolve}
          />
          <TopologyPanel topology={topology} loading={healthLoading} />
        </div>
      </div>

      {/* Secondary: tabbed panel for events, timeline, resolution log */}
      <section aria-label="Activity" className="rounded-xl border border-slate-700/80 bg-slate-900/60 overflow-hidden">
        <div className="flex border-b border-slate-700/80" role="tablist" aria-label="Activity views">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={secondaryTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => setSecondaryTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors font-sans ${
                secondaryTab === tab.id
                  ? 'border-cyan-400 text-cyan-400'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className="mr-2 opacity-70" aria-hidden>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="min-h-[200px]">
          {secondaryTab === 'events' && (
            <div id="panel-events" role="tabpanel" aria-labelledby="tab-events" className="p-0">
              <EventsFeed events={events} embedded />
            </div>
          )}
          {secondaryTab === 'timeline' && (
            <div id="panel-timeline" role="tabpanel" aria-labelledby="tab-timeline" className="p-0">
              <AutonomyTimeline lifecycleEvents={lifecycleEvents} maxLifecycle={maxLifecycle} embedded />
            </div>
          )}
          {secondaryTab === 'resolution' && (
            <div id="panel-resolution" role="tabpanel" aria-labelledby="tab-resolution" className="p-0">
              <ResolutionLog resolutionLog={resolutionLog} embedded />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
