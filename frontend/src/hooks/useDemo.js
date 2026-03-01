import { useState, useEffect, useCallback } from 'react';
import { postDemoStart, postDemoStop, getDemoStatus } from '../lib/api.js';
import { useToastStore } from '../store/toastStore.js';
import { subscribe } from '../lib/ws.js';

const POLL_MS = 10000;

export function useDemo() {
  const [running, setRunning] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = useCallback(async () => {
    try {
      const data = await getDemoStatus();
      setRunning(data.running ?? false);
      setPhaseLabel(data.phaseLabel ?? null);
    } catch {
      setRunning(false);
      setPhaseLabel(null);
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

  useEffect(() => {
    const unsub = subscribe((event) => {
      if (event.type === 'demo_phase') {
        setPhaseLabel(event.phaseLabel ?? null);
      }
    });
    return unsub;
  }, []);

  const start = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await postDemoStart();
      const ok = data.ok ?? true;
      setRunning(ok);
      if (ok) useToastStore.getState().add('Demo started', 'success');
      if (data.instructions && !ok) setError(data.instructions);
    } catch (e) {
      setError(e.message);
      useToastStore.getState().add(e.message ?? 'Demo start failed', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const stop = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await postDemoStop();
      setRunning(false);
      useToastStore.getState().add('Demo stopped', 'info');
    } catch (e) {
      setError(e.message);
      useToastStore.getState().add(e.message ?? 'Demo stop failed', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    demoRunning: running,
    demoPhaseLabel: phaseLabel,
    demoLoading: loading,
    demoError: error,
    startDemo: start,
    stopDemo: stop,
  };
}
