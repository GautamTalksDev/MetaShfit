/**
 * Health API tests (ping public; overall requires auth in production).
 */

import request from 'supertest';
import { app } from '../index.js';

describe('Health API', () => {
  it('GET /health returns 200 (Render / load balancer health check)', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('ok', true);
    expect(res.body).toHaveProperty('app', 'MetaShift');
  });

  it('GET /api/v1/health/ping returns 200 and app name', async () => {
    const res = await request(app).get('/api/v1/health/ping');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('ok', true);
    expect(res.body).toHaveProperty('app', 'MetaShift');
  });

  it('GET /api/v1/health/pipeline returns 200', async () => {
    const res = await request(app).get('/api/v1/health/pipeline');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('app', 'MetaShift');
  });
});
