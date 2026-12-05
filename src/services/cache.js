// Simple in-memory cache with TTL expiry.
class CacheService {
  constructor(ttlMs) { this.ttlMs = ttlMs; this.store = new Map(); this.hits = 0; this.misses = 0; }
  get(key) {
    const entry = this.store.get(key);
    if (!entry || entry.expiresAt < Date.now()) { this.store.delete(key); this.misses++; return undefined; }
    this.hits++; return entry.value;
  }
  set(key, value, ttlMs = this.ttlMs) { this.store.set(key, { value, expiresAt: Date.now() + ttlMs }); }
  invalidate(prefix) { for (const k of this.store.keys()) if (k.startsWith(prefix)) this.store.delete(k); }
}
module.exports = CacheService;
