// middleware/rateLimitMiddleware.js
// Lightweight in-memory per-IP rate limiter (no external dependency required)

const createRateLimiter = ({ windowMs = 60 * 1000, maxRequests = 20 } = {}) => {
  const hits = new Map()

  // Periodically prune expired entries to prevent unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetTime) {
        hits.delete(key)
      }
    }
  }, windowMs)

  // Allow Node.js process to exit cleanly (e.g. during scripts/tests)
  if (cleanupTimer.unref) {
    cleanupTimer.unref()
  }

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown'
    const now = Date.now()
    const entry = hits.get(ip)

    if (!entry || now > entry.resetTime) {
      hits.set(ip, { count: 1, resetTime: now + windowMs })
      return next()
    }

    if (entry.count >= maxRequests) {
      const retryAfterSeconds = Math.ceil((entry.resetTime - now) / 1000)
      res.set('Retry-After', String(Math.max(1, retryAfterSeconds)))
      return res.status(429).json({
        success: false,
        message: 'Too many AI requests. Please wait a moment and try again.',
      })
    }

    entry.count += 1
    return next()
  }
}

module.exports = { createRateLimiter }
