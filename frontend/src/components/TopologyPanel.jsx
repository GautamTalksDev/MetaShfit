import React from 'react';
import { Panel } from './ui/index.js';
import { TopologyGraph } from './TopologyGraph.jsx';

export function TopologyPanel({ topology, loading }) {
  const nodes = topology?.nodes ?? [];

  if (loading && nodes.length === 0) {
    return (
      <Panel title="Topology" titleClassName="text-cyan-400/90" minHeight={120}>
        <div className="p-4 space-y-2">
          <div className="h-4 w-24 bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-20 bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-28 bg-slate-700 rounded animate-pulse" />
        </div>
      </Panel>
    );
  }

  return (
    <Panel title="Topology" titleClassName="text-cyan-400/90" minHeight={120}>
      <div className="p-4 space-y-3">
        <p className="text-[11px] text-slate-500 font-sans">
          Nodes represent systems; lines show dependencies and data flow.
        </p>
        <TopologyGraph topology={topology} loading={loading} />
      </div>
    </Panel>
  );
}
