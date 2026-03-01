/**
 * MetaShift backend
 * Express server; ObserverShift (telemetry + conflicts + auto-resolution) will be added here.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

import express from 'express';
import cors from 'cors';
import { initSupabase } from './services/supabase.js';
import { attach as attachWs } from './ws.js';
import { tenantMiddleware } from './middleware/tenant.js';
import { authMiddleware, apiKeyResolveMiddleware, requireAuth } from './middleware/auth.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';
import { requestLogMiddleware } from './middleware/requestLog.js';
import telemetryRoutes from './routes/telemetry.js';
import healthRoutes from './routes/health.js';
import conflictsRoutes from './routes/conflicts.js';
import demoRoutes from './routes/demo.js';
import toolsRoutes from './routes/tools.js';
import incidentsRoutes from './routes/incidents.js';
import agentRoutes from './routes/agent.js';
import tenantsRoutes from './routes/tenants.js';
import usageRoutes from './routes/usage.js';
import webhooksRoutes from './routes/webhooks.js';
import auditRoutes from './routes/audit.js';
import apiKeysRoutes from './routes/apiKeys.js';
import exportRoutes from './routes/export.js';

initSupabase();

const app = express();
const PORT = process.env.PORT || 3001;
app.set('port', PORT);

// CORS: allowed origins from env (comma-separated). Unset = allow all (dev).
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : [];
app.use(cors(allowedOrigins.length ? { origin: allowedOrigins, credentials: true } : {}));

// Health check for Render / load balancers (no auth, root path)
app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, app: 'MetaShift' });
});

app.use(express.json());
app.use(requestLogMiddleware);
app.use(tenantMiddleware);
app.use(rateLimitMiddleware);

// Auth: verify JWT or API key for /api/v1
app.use('/api/v1', authMiddleware);
app.use('/api/v1', apiKeyResolveMiddleware);
app.use('/api/v1', (req, res, next) => {
  if (req.path === '/health/ping' || req.path === '/health/pipeline' || req.path === '/health/status') return next();
  return requireAuth(req, res, next);
});

// API v1 (primary)
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/telemetry', telemetryRoutes);
app.use('/api/v1/conflicts', conflictsRoutes);
app.use('/api/v1/demo', demoRoutes);
app.use('/api/v1/tools', toolsRoutes);
app.use('/api/v1/incidents', incidentsRoutes);
app.use('/api/v1/agent', agentRoutes);
app.use('/api/v1/tenants', tenantsRoutes);
app.use('/api/v1/usage', usageRoutes);
app.use('/api/v1/webhooks', webhooksRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/api-keys', apiKeysRoutes);
app.use('/api/v1/export', exportRoutes);

// Legacy /api/* (backward compat)
app.use('/api/health', healthRoutes);
app.use('/api/telemetry', telemetryRoutes);
app.use('/api/conflicts', conflictsRoutes);
app.use('/api/demo', demoRoutes);
app.use('/api/tools', toolsRoutes);
app.use('/api/incidents', incidentsRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/tenants', tenantsRoutes);
app.use('/api/usage', usageRoutes);
app.use('/api/webhooks', webhooksRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/api-keys', apiKeysRoutes);
app.use('/api/export', exportRoutes);

export { app };

if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(PORT, () => {
    console.log(`MetaShift backend listening on http://localhost:${PORT}`);
  });
  attachWs(server);
}
