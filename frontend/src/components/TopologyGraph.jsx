import React, { useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const NODE_WIDTH = 120;
const NODE_HEIGHT = 40;
const PAD = 24;

function buildLayout(nodes, edges) {
  const rfNodes = nodes.map((n, i) => ({
    id: n.id,
    type: 'default',
    position: {
      x: PAD + (i % 3) * (NODE_WIDTH + PAD),
      y: PAD + Math.floor(i / 3) * (NODE_HEIGHT + PAD),
    },
    data: { label: n.name ?? n.id },
    style: {
      fontSize: 11,
      background: 'rgba(15, 23, 42, 0.9)',
      border: '1px solid rgba(148, 163, 184, 0.3)',
      borderRadius: 6,
      color: '#e2e8f0',
    },
  }));

  const rfEdges = (edges ?? []).map((e, i) => ({
    id: `e-${i}-${e.source ?? e.from}-${e.target ?? e.to}`,
    source: String(e.source ?? e.from),
    target: String(e.target ?? e.to),
    style: { stroke: 'rgba(34, 211, 238, 0.5)' },
  }));

  return { nodes: rfNodes, edges: rfEdges };
}

export function TopologyGraph({ topology, loading }) {
  const { nodes: rawNodes, edges: rawEdges } = topology ?? { nodes: [], edges: [] };
  const initial = useMemo(
    () => buildLayout(rawNodes, rawEdges),
    [rawNodes, rawEdges]
  );
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);

  useEffect(() => {
    setNodes(initial.nodes);
    setEdges(initial.edges);
  }, [initial.nodes, initial.edges, setNodes, setEdges]);

  if (loading && rawNodes.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center bg-slate-800/40 rounded-lg animate-pulse">
        <span className="text-slate-500 text-sm font-sans">Loading topology…</span>
      </div>
    );
  }

  if (rawNodes.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-slate-500 text-sm font-sans rounded-lg border border-slate-700/50">
        No topology nodes.
      </div>
    );
  }

  return (
    <div className="h-[240px] w-full rounded-lg border border-slate-700/50 overflow-hidden bg-slate-900/80">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
        className="react-flow-dark"
      >
        <Background color="rgba(148,163,184,0.15)" gap={12} size={0.5} />
        <Controls className="!bg-slate-800/90 !border-slate-600 !rounded-md [&>button]:!bg-slate-700 [&>button]:!border-0 [&>button]:!text-slate-200" />
        <MiniMap
          nodeColor="rgba(34, 211, 238, 0.3)"
          maskColor="rgba(15, 23, 42, 0.8)"
          className="!bg-slate-800/90 !rounded-md"
        />
      </ReactFlow>
    </div>
  );
}
