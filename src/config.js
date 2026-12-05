module.exports = {
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  newsApiKey: process.env.NEWS_API_KEY || '',
  cacheTtlMs: Number(process.env.NEWS_CACHE_TTL_SECONDS || 600) * 1000,
};
