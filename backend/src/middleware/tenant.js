/**
 * Set req.tenantId from X-Tenant-ID header or 'default'.
 * Used for multi-tenant data scoping.
 */
export function tenantMiddleware(req, _res, next) {
  const raw = req.get('X-Tenant-ID');
  req.tenantId = (typeof raw === 'string' && raw.trim()) ? raw.trim().slice(0, 64) : 'default';
  next();
}
