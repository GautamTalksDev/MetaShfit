/**
 * Auth middleware: verify Supabase JWT or API key, set req.userId and optionally req.tenantId.
 * For API key we resolve tenant from the key in apiKeyResolveMiddleware.
 * For JWT we only set req.userId; tenant comes from X-Tenant-ID.
 */

import jwt from 'jsonwebtoken';
import { findApiKeyByRawKey } from '../services/apiKeys.js';

const JWT_SECRET = process.env.SUPABASE_JWT_SECRET;
const JWT_OPTIONS = { algorithms: ['HS256'] };

/**
 * Verify Supabase access token (Bearer) or record API key for resolution.
 */
export function authMiddleware(req, res, next) {
  const bearer = req.get('Authorization');
  const apiKey = req.get('X-API-Key');

  if (apiKey) {
    req.authType = 'api_key';
    req.apiKeyRaw = apiKey;
    return next();
  }

  if (bearer && bearer.startsWith('Bearer ')) {
    const token = bearer.slice(7).trim();
    if (!JWT_SECRET) {
      return res.status(503).json({ error: 'Auth not configured (SUPABASE_JWT_SECRET missing)' });
    }
    try {
      const payload = jwt.verify(token, JWT_SECRET, JWT_OPTIONS);
      req.userId = payload.sub;
      req.authType = 'jwt';
      return next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  }

  req.userId = null;
  req.authType = null;
  next();
}

/**
 * Resolve API key to userId and tenantId. Run after authMiddleware.
 */
export function apiKeyResolveMiddleware(req, res, next) {
  if (req.authType !== 'api_key' || !req.apiKeyRaw) return next();
  findApiKeyByRawKey(req.apiKeyRaw)
    .then((row) => {
      if (!row) {
        return res.status(401).json({ error: 'Invalid or revoked API key' });
      }
      req.userId = 'api_key:' + row.id;
      req.tenantId = row.tenant_id;
      next();
    })
    .catch((err) => next(err));
}

/**
 * Require authenticated user (JWT or valid API key). Use after authMiddleware.
 * Returns 401 if neither JWT nor API-key auth succeeded.
 * When SUPABASE_JWT_SECRET is not set (dev), allow unauthenticated access.
 */
export function requireAuth(req, res, next) {
  if (req.userId) return next();
  if (!JWT_SECRET) {
    req.userId = 'dev';
    return next();
  }
  return res.status(401).json({ error: 'Authentication required' });
}
