/** In-memory fixed-window rate limiter (enough for a single server instance). */
function createLimiter() {
  const m = new Map();
  const get = (k, win) => {
    const now = Date.now();
    let e = m.get(k);
    if (!e || e.reset < now) { e = { n: 0, reset: now + win }; m.set(k, e); }
    return e;
  };
  setInterval(() => { const n = Date.now(); for (const [k, e] of m) if (e.reset < n) m.delete(k); }, 60e3).unref();
  return {
    hit: (k, max, win) => ++get(k, win).n <= max,   // count an attempt; false when over the limit
    count: (k, win) => get(k, win).n,
    clear: (k) => m.delete(k),
  };
}
module.exports = { createLimiter };
