// Fixed-window rate limiter keyed by client IP.
const { rateLimit } = require('../config');
const { AppError } = require('../utils/errors');

module.exports = function rateLimiter({ windowMs = rateLimit.windowMs, max = rateLimit.max } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    let entry = hits.get(key);
    if (!entry || now > entry.reset) { entry = { count: 0, reset: now + windowMs }; hits.set(key, entry); }
    entry.count++;
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - entry.count));
    if (entry.count > max) return next(new AppError('Too many requests, slow down', 429));
    next();
  };
};
