/**
 * Structured request logging: requestId, method, path, statusCode, duration, error.
 */
function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

export function requestLogMiddleware(req, res, next) {
  const requestId = randomId();
  req.requestId = requestId;
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    const msg = {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
      tenantId: req.tenantId ?? 'default',
    };
    console[level](JSON.stringify(msg));
  });

  next();
}
