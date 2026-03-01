/**
 * Auth state: session (Supabase), selected tenant, and helpers for API auth headers.
 */

import { create } from 'zustand';
import { supabase } from '../lib/supabase.js';

const TENANT_STORAGE_KEY = 'metashift_tenant_id';

function getStoredTenantId() {
  try {
    return localStorage.getItem(TENANT_STORAGE_KEY) || 'default';
  } catch {
    return 'default';
  }
}

function setStoredTenantId(id) {
  try {
    localStorage.setItem(TENANT_STORAGE_KEY, id);
  } catch (_) {}
}

export const authStore = create((set, get) => ({
  session: null,
  tenantId: getStoredTenantId(),
  initialized: false,

  setSession(session) {
    set({ session });
  },

  setTenantId(tenantId) {
    set({ tenantId });
    setStoredTenantId(tenantId);
  },

  async init() {
    if (!supabase) {
      set({ initialized: true });
      return null;
    }
    const { data: { session } } = await supabase.auth.getSession();
    set({ session, initialized: true });
    return session;
  },

  subscribeToAuth() {
    if (!supabase) return () => {};
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      set({ session });
    });
    return () => subscription?.unsubscribe();
  },

  async signIn(email, password) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    set({ session: data.session });
    return data.session;
  },

  async signUp(email, password, options = {}) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.auth.signUp({ email, password, options });
    if (error) throw error;
    set({ session: data.session });
    return data.session;
  },

  async signOut() {
    if (supabase) await supabase.auth.signOut();
    set({ session: null });
  },

  /** Get headers for API requests: Authorization (Bearer) and X-Tenant-ID */
  getAuthHeaders() {
    const { session, tenantId } = get();
    const headers = {};
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
    headers['X-Tenant-ID'] = tenantId || 'default';
    return headers;
  },

  get isAuthenticated() {
    return !!get().session;
  },
}));
