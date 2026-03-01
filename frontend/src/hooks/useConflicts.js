import { useState, useEffect, useCallback, useRef } from 'react';
import { getConflictsActive, postConflictResolve } from '../lib/api.js';
import { subscribe } from '../lib/ws.js';
import { useToastStore } from '../store/toastStore.js';

const POLL_MS = 5000;
const PUSH_DEBOUNCE_MS = 1000;

/**
 * Active conflicts with polling + WebSocket updates. Resolve action and resolution log.
 */
export function useConflicts() {
  const [activeConflicts, setActiveConflicts] = useState([]);
  const [resolutionLog, setResolutionLog] = useState([]);
  const [resolvingIds, setResolvingIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const MAX_RESOLUTIONS = 20;

  const fetchConflicts = useCallback(async () => {
    try {
      const data = await getConflictsActive();
      setActiveConflicts(data.conflicts ?? []);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const intervalRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    fetchConflicts().then(() => {
      if (cancelled) return;
      intervalRef.current = setInterval(fetchConflicts, POLL_MS);
    });
    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchConflicts]);

  useEffect(() => {
    let debounceTimer;
    const unsub = subscribe((event) => {
      if (event.type === 'dashboard_invalidate') {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchConflicts, PUSH_DEBOUNCE_MS);
      }
      if (event.type === 'conflict_detected' && event.conflict) {
        setActiveConflicts((prev) => {
          if (prev.some((c) => c.id === event.conflict.id)) return prev;
          return [event.conflict, ...prev];
        });
      }
      if (event.type === 'conflict_resolved') {
        setActiveConflicts((prev) => {
          const found = prev.find((c) => c.id === event.id);
          if (found) {
            setResolutionLog((log) =>
              [
                {
                  id: found.id,
                  conflict_type: found.conflict_type,
                  severity: found.severity,
                  resolved_at: new Date().toISOString(),
                  resolution: event.resolution ?? {},
                },
                ...log,
              ].slice(0, MAX_RESOLUTIONS)
            );
          }
          return prev.filter((c) => c.id !== event.id);
        });
      }
    });
    return () => {
      clearTimeout(debounceTimer);
      unsub();
    };
  }, [fetchConflicts]);

  const resolve = useCallback(async (conflict) => {
    setResolvingIds((ids) => [...ids, conflict.id]);
    try {
      const resolution = {
        note: 'Resolved via MetaShift dashboard',
        at: new Date().toISOString(),
        conflict_type: conflict.conflict_type,
      };
      await postConflictResolve(conflict.id, resolution);
      useToastStore.getState().add(`Conflict ${conflict.conflict_type} resolved`, 'success');
    } catch (e) {
      console.error('[ui] resolve conflict failed:', e);
      useToastStore.getState().add(e.message ?? 'Resolve failed', 'error');
    } finally {
      setResolvingIds((ids) => ids.filter((id) => id !== conflict.id));
    }
  }, []);

  return {
    activeConflicts,
    resolutionLog,
    resolvingIds,
    loading,
    error,
    refetch: fetchConflicts,
    resolve,
  };
}
