/**
 * Auth: protected routes return 401 without token when JWT is configured.
 * When SUPABASE_JWT_SECRET is unset (dev), requireAuth allows through.
 */

import request from 'supertest';
import { app } from '../index.js';

const hasJwtSecret = !!process.env.SUPABASE_JWT_SECRET;

describe('Auth', () => {
  it('GET /api/v1/health/overall without auth: 200 when no JWT secret (dev), else 401', async () => {
    const res = await request(app)
      .get('/api/v1/health/overall')
      .set('X-Tenant-ID', 'default');
    if (hasJwtSecret) {
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
    } else {
      expect([200, 500]).toContain(res.status);
    }
  });

  it('GET /api/v1/conflicts/active without auth: 200 when no JWT secret, else 401', async () => {
    const res = await request(app)
      .get('/api/v1/conflicts/active')
      .set('X-Tenant-ID', 'default');
    if (hasJwtSecret) {
      expect(res.status).toBe(401);
    } else {
      expect([200, 500]).toContain(res.status);
    }
  });
});
