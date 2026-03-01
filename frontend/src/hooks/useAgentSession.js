import { useState, useEffect, useCallback } from 'react';
import {
  postAgentSessionStart,
  postAgentSessionStop,
  getAgentSessionStatus,
} from '../lib/api.js';
import { useToastStore } from '../store/toastStore.js';

const POLL_MS = 8000;

export function useAgentSession() {
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = useCallback(async () => {
    try {
      const data = await getAgentSessionStatus();
      setActive(data.active ?? false);
    } catch {
      setActive(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchStatus().then(() => {
      if (cancelled) return;
      const t = setInterval(fetchStatus, POLL_MS);
      return () => clearInterval(t);
    });
    return () => { cancelled = true; };
  }, [fetchStatus]);

  const start = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await postAgentSessionStart();
      setActive(true);
      useToastStore.getState().add('Realtime session started', 'success');
    } catch (e) {
      setError(e.message);
      useToastStore.getState().add(e.message ?? 'Session start failed', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const stop = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await postAgentSessionStop();
      setActive(false);
      useToastStore.getState().add('Realtime session stopped', 'info');
    } catch (e) {
      setError(e.message);
      useToastStore.getState().add(e.message ?? 'Session stop failed', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    sessionActive: active,
    sessionLoading: loading,
    sessionError: error,
    startSession: start,
    stopSession: stop,
  };
}
