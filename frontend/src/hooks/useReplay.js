import { useState, useCallback } from 'react';
import { getIncidentReplay } from '../lib/api.js';

export function useReplay() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (incidentId) => {
    setData(null);
    setError(null);
    setLoading(true);
    try {
      const replayData = await getIncidentReplay(incidentId);
      setData(replayData);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setData(null);
    setError(null);
  }, []);

  return {
    replayData: data,
    replayLoading: loading,
    replayError: error,
    loadReplay: load,
    clearReplay: clear,
  };
}
