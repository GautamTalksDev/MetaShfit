import { useState, useEffect, useCallback } from 'react';
import { getTenants } from '../lib/api.js';
import { authStore } from '../store/authStore.js';

/**
 * Fetch tenants for the current user (for workspace selector).
 */
export function useTenants() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const session = authStore((s) => s.session);

  const fetchTenants = useCallback(async () => {
    if (!session) {
      setTenants([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await getTenants();
      setTenants(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message);
      setTenants([{ id: 'default', name: 'Default', slug: 'default' }]);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  return { tenants, loading, error, refetch: fetchTenants };
}
