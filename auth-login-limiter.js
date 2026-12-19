const DEFAULT_MAX_FAILURES = 5;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_CLIENTS = 10000;

function createAuthLoginLimiter({
  maxFailures = DEFAULT_MAX_FAILURES,
  windowMs = DEFAULT_WINDOW_MS,
  nowFn = Date.now,
} = {}) {
  const failureCounts = new Map();
  const limit = Number.isInteger(maxFailures) && maxFailures > 0 ? maxFailures : DEFAULT_MAX_FAILURES;
  const window = Number.isFinite(windowMs) && windowMs > 0 ? windowMs : DEFAULT_WINDOW_MS;

  function getClientKey(req) {
    return String(req.ip || (req.connection && req.connection.remoteAddress) || 'unknown');
  }

  function pruneExpired(now) {
    for (const [key, record] of failureCounts) {
      if (record.expiresAt <= now) failureCounts.delete(key);
    }
    while (failureCounts.size > MAX_TRACKED_CLIENTS) {
      failureCounts.delete(failureCounts.keys().next().value);
    }
  }

  function middleware(req, res, next) {
    const key = getClientKey(req);
    const record = failureCounts.get(key);
    const now = nowFn();
    if (!record || record.expiresAt <= now) {
      if (record) failureCounts.delete(key);
      return next();
    }
    if (record.failures < limit) return next();

    res.setHeader('Retry-After', String(Math.max(1, Math.ceil((record.expiresAt - now) / 1000))));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(429).json({
      success: false,
      message: 'Demasiados intentos de inicio de sesión. Espera antes de volver a intentar.',
    });
  }

  function recordFailure(req) {
    const now = nowFn();
    const key = getClientKey(req);
    const current = failureCounts.get(key);
    const record = current && current.expiresAt > now
      ? current
      : { failures: 0, expiresAt: now + window };
    record.failures += 1;
    failureCounts.set(key, record);
    if (failureCounts.size > MAX_TRACKED_CLIENTS) pruneExpired(now);
  }

  function reset(req) {
    failureCounts.delete(getClientKey(req));
  }

  return { middleware, recordFailure, reset };
}

module.exports = { createAuthLoginLimiter };
