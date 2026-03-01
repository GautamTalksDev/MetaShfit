import { useMemo } from 'react';

/**
 * Topology is provided by useHealth (nodes + edges). This hook can normalize or derive
 * graph-friendly data for React Flow / D3 if needed.
 */
export function useTopology(topology) {
  return useMemo(
    () => ({
      nodes: topology?.nodes ?? [],
      edges: topology?.edges ?? [],
    }),
    [topology?.nodes, topology?.edges]
  );
}
