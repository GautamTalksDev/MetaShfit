import { useState, useEffect, useCallback, useRef } from 'react';
import { getHealthOverall, getHealthTopology } from '../lib/api.js';
import { subscribe } from '../lib/ws.js';

const POLL_MS = 5000;
const PUSH_DEBOUNCE_MS = 1000;

/**
 * Health + topology polling. Returns overall health, systems list, topology, and loading/error.
 */
export function useHealth() {
  const [overallHealth, setOverallHealth] = useState(null);
  const [activeConflictsCount, setActiveConflictsCount] = useState(0);
  const [systems, setSystems] = useState([]);
  const [topology, setTopology] = useState({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      const [overall, topo] = await Promise.all([
        getHealthOverall(),
        getHealthTopology(),
      ]);
      setOverallHealth(overall.overall_health);
      setActiveConflictsCount(overall.active_conflicts_count ?? 0);
      setSystems(overall.systems ?? []);
      setTopology({ nodes: topo.nodes ?? [], edges: topo.edges ?? [] });
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchData().then(() => {
      if (cancelled) return;
      intervalRef.current = setInterval(fetchData, POLL_MS);
    });
    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  useEffect(() => {
    let debounceTimer;
    const unsub = subscribe((event) => {
      if (event.type === 'dashboard_invalidate' || event.type === 'health_updated') {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchData, PUSH_DEBOUNCE_MS);
      }
    });
    return () => {
      clearTimeout(debounceTimer);
      unsub();
    };
  }, [fetchData]);

  return {
    overallHealth,
    activeConflictsCount,
    systems,
    topology,
    loading,
    error,
    refetch: fetchData,
  };
}
