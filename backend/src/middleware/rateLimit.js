/**
 * Per-IP rate limit. Uses in-memory store; for multi-instance use Redis (e.g. rate-limit-redis).
 */
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_PER_WINDOW = 120; // 120 requests per minute per IP
const store = new Map();

function getClientKey(req) {
  return req.ip || req.connection?.remoteAddress || 'unknown';
}

export function rateLimitMiddleware(req, res, next) {
  const key = getClientKey(req);
  const now = Date.now();
  let bucket = store.get(key);
  if (!bucket || now - bucket.windowStart > WINDOW_MS) {
    bucket = { count: 0, windowStart: now };
    store.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > MAX_PER_WINDOW) {
    res.status(429).json({ app: 'MetaShift', error: 'Too many requests. Try again later.' });
    return;
  }
  next();
}
