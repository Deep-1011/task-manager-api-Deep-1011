require('dotenv').config();
const path = require('path');

module.exports = {
  port: Number(process.env.PORT || 3000),
  dataDir: path.resolve(process.env.DATA_DIR || path.join(__dirname, '../../data')),
  jwtSecret: process.env.JWT_SECRET || 'finedge-dev-secret',
  summaryCacheTtlMs: Number(process.env.SUMMARY_CACHE_TTL_SECONDS || 60) * 1000,
  rateLimit: { windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000), max: Number(process.env.RATE_LIMIT_MAX || 100) },
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
