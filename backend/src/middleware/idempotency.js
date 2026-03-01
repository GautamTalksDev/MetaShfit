/**
 * In-memory idempotency for critical writes. Key: idempotencyKey + method + path (or conflict id).
 * Returns stored response with 200 if key was already used within TTL_MS.
 */
const TTL_MS = 24 * 60 * 60 * 1000; // 24h
const store = new Map();

function prune() {
  const now = Date.now();
  for (const [k, v] of store.entries()) {
    if (now - v.at > TTL_MS) store.delete(k);
  }
}

export function idempotencyMiddleware(req, res, next) {
  const key = req.get('Idempotency-Key');
  if (!key || typeof key !== 'string' || key.length > 128) return next();
  const id = `${req.tenantId ?? 'default'}:${key}:${req.method}:${req.params.id ?? ''}`;
  const existing = store.get(id);
  if (existing) {
    prune();
    if (Date.now() - existing.at < TTL_MS) {
      res.status(200).json(existing.body);
      return;
    }
  }
  const originalJson = res.json.bind(res);
  const originalStatus = res.status.bind(res);
  let statusCode = 200;
  res.status = function (code) {
    statusCode = code;
    return originalStatus(code);
  };
  res.json = function (body) {
    if (statusCode === 200) store.set(id, { body, at: Date.now() });
    prune();
    originalJson(body);
  };
  next();
}
