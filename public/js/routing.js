/* Routing engine shared by the browser and the tests (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Routing = factory();
})(this, function () {
  // Radius (metres) around a reported place affected by each obstacle type.
  const RAD = { maint: 15, closed: 15, elev: 30, crowd: 20 };
  const CROWD_FACTOR = 3;
  const cache = new WeakMap();

  function graph(D) {
    if (!cache.has(D)) {
      const adj = D.N.map(() => []);
      D.E.forEach((e, i) => { adj[e[0]].push([e[1], i]); adj[e[1]].push([e[0], i]); });
      cache.set(D, adj);
    }
    return cache.get(D);
  }

  // Which edges are blocked / slowed by the active reports.
  function effects(D, reports) {
    const blocked = new Set(), slow = new Set();
    reports.filter((o) => o.status === 'active').forEach((o) => {
      const c = D.N[D.P[o.place][3]], r = RAD[o.type] || 15, near = new Set();
      D.N.forEach((q, i) => { if (q[0] === c[0] && Math.hypot(q[1] - c[1], q[2] - c[2]) < r) near.add(i); });
      D.E.forEach((e, i) => {
        if (!near.has(e[0]) && !near.has(e[1])) return;
        if (o.type === 'crowd') slow.add(i);
        else if (o.type === 'elev') { if (e[3] === 1) blocked.add(i); }   // lifts only
        else blocked.add(i);
      });
    });
    return { blocked, slow };
  }

  /** Dijkstra over the building graph. Edge flag: 0 walk, 1 lift, 2 escalator. */
  /** Dijkstra from `from`; stops early when `to` is given. Edge flag: 0 walk, 1 lift, 2 escalator. */
  function search(D, reports, from, accessible, to) {
    const adj = graph(D), { blocked, slow } = effects(D, reports);
    const n = D.N.length, dist = new Float64Array(n).fill(Infinity);
    const pv = new Int32Array(n).fill(-1), pe = new Int32Array(n).fill(-1);
    dist[from] = 0;
    const heap = [[0, from]];
    const up = (i) => { while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const down = (i) => { for (;;) { let m = i; const c = 2 * i + 1; if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (c + 1 < heap.length && heap[c + 1][0] < heap[m][0]) m = c + 1; if (m === i) return; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
    while (heap.length) {
      const [d, u] = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; down(0); }
      if (d > dist[u]) continue;
      if (to !== undefined && u === to) break;
      for (const [v, ei] of adj[u]) {
        const e = D.E[ei];
        if (blocked.has(ei) || (accessible && e[3] === 2)) continue;
        const nd = d + e[2] * (slow.has(ei) ? CROWD_FACTOR : 1);
        if (nd < dist[v]) { dist[v] = nd; pv[v] = u; pe[v] = ei; heap.push([nd, v]); up(heap.length - 1); }
      }
    }
    return { dist, pv, pe };
  }
  function route(D, reports, from, to, accessible) {
    const { dist, pv, pe } = search(D, reports, from, accessible, to);
    if (dist[to] === Infinity) return null;
    const nodes = [to], edges = [];
    for (let c = to; c !== from; c = pv[c]) { edges.unshift(pe[c]); nodes.unshift(pv[c]); }
    const metres = Math.round(edges.reduce((s, i) => s + (D.E[i][3] ? 0 : D.E[i][2]), 0));
    return { nodes, edges, cost: dist[to], metres };
  }
  /** Turn-by-turn steps: [{t:'walk',m}, {t:'turn',d:'left'|'right'}, {t:'lift'|'esc',from,to}]. */
  function directions(D, r) {
    const CHUNK = 6, TURN = 40 * Math.PI / 180;
    const chunks = [], steps = [];
    let start = null, last = null, len = 0;
    const flush = () => {
      if (start && len > 0) {
        const dx = last[1] - start[1], dy = last[2] - start[2];
        chunks.push({ h: Math.hypot(dx, dy) > 0.5 ? Math.atan2(dy, dx) : null, m: len });
      }
      start = last = null; len = 0;
    };
    const emit = () => {
      let prev = null, walk = 0;
      chunks.forEach((c) => {
        if (prev !== null && c.h !== null) {
          let d = c.h - prev;
          while (d > Math.PI) d -= 2 * Math.PI;
          while (d < -Math.PI) d += 2 * Math.PI;
          if (Math.abs(d) > TURN) {
            if (walk > 0) steps.push({ t: 'walk', m: Math.round(walk) });
            steps.push({ t: 'turn', d: d > 0 ? 'left' : 'right' });
            walk = 0;
          }
        }
        if (c.h !== null) prev = c.h;
        walk += c.m;
      });
      if (walk > 0) steps.push({ t: 'walk', m: Math.round(walk) });
      chunks.length = 0;
    };
    r.edges.forEach((ei, k) => {
      const e = D.E[ei], a = D.N[r.nodes[k]], b = D.N[r.nodes[k + 1]];
      if (e[3]) { flush(); emit(); steps.push({ t: e[3] === 1 ? 'lift' : 'esc', from: a[0], to: b[0] }); return; }
      if (!start) start = a;
      last = b; len += e[2];
      if (Math.hypot(last[1] - start[1], last[2] - start[2]) >= CHUNK) { flush(); }
    });
    flush(); emit();
    return steps;
  }
  /** Index (into `targets`, a list of graph nodes) of the closest reachable target, or -1. */
  function nearest(D, reports, from, targets, accessible) {
    const { dist } = search(D, reports, from, accessible);
    let best = -1, bd = Infinity;
    targets.forEach((n, i) => { if (dist[n] < bd) { bd = dist[n]; best = i; } });
    return best;
  }
  return { route, nearest, effects, directions, RAD };
});
