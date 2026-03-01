/**
 * MetaShift – tenants API (list workspaces for current user).
 */

import { Router } from 'express';
import { getTenantsForUser, ensureDefaultTenantMembership } from '../services/supabase.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const result = await getTenantsForUser(userId);
    if (result.error) {
      return res.status(500).json({ error: result.error.message, tenants: [{ id: 'default', name: 'Default', slug: 'default' }] });
    }
    const tenants = result.data ?? [];
    if (tenants.length === 1 && tenants[0].id === 'default') {
      await ensureDefaultTenantMembership(userId);
    }
    return res.json({ tenants });
  } catch (err) {
    console.error('[tenants] list error:', err);
    return res.status(500).json({
      error: err.message || 'Internal server error',
      tenants: [{ id: 'default', name: 'Default', slug: 'default' }],
    });
  }
});

export default router;
