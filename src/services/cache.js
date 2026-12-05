// Tiny in-memory TTL cache.
class TtlCache {
  constructor(ttlMs) { this.ttlMs = ttlMs; this.map = new Map(); }
  get(key) {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (Date.now() > hit.expires) { this.map.delete(key); return undefined; }
    return hit.value;
  }
  set(key, value) { this.map.set(key, { value, expires: Date.now() + this.ttlMs }); }
  keys() { return [...this.map.keys()]; }
  clear() { this.map.clear(); }
}
module.exports = TtlCache;
