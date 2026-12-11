const test = require('node:test');
const assert = require('node:assert');
const D = require('../public/data/map.json');
const { route } = require('../public/js/routing.js');

const place = (pred) => D.P.findIndex(pred);
const A = place((p) => p[2] === 0), B = place((p) => p[2] === D.floors.length - 1);   // ground floor -> top floor
const node = (i) => D.P[i][3];
const usesFlag = (r, f) => r.edges.some((i) => D.E[i][2 + 1] === f);

test('finds a multi-floor route', () => {
  const r = route(D, [], node(A), node(B), false);
  assert.ok(r && r.nodes.length > 1 && r.metres > 0);
  assert.strictEqual(r.nodes[0], node(A));
  assert.strictEqual(r.nodes.at(-1), node(B));
});
test('route to itself costs nothing', () => {
  const r = route(D, [], node(A), node(A), false);
  assert.strictEqual(r.cost, 0);
});
test('accessible mode never uses escalators', () => {
  const r = route(D, [], node(A), node(B), true);
  assert.ok(r, 'a lift route should exist');
  assert.ok(!usesFlag(r, 2));
});
test('closed road at destination blocks the route', () => {
  const rep = [{ place: B, type: 'closed', status: 'active' }];
  assert.strictEqual(route(D, rep, node(A), node(B), false), null);
});
test('pending reports are ignored', () => {
  const rep = [{ place: B, type: 'closed', status: 'pending' }];
  assert.ok(route(D, rep, node(A), node(B), false));
});
test('crowding makes the route costlier but not impossible', () => {
  const base = route(D, [], node(A), node(B), false);
  const rep = [{ place: B, type: 'crowd', status: 'active' }];
  const r = route(D, rep, node(A), node(B), false);
  assert.ok(r && r.cost > base.cost);
});
test('elevator report only affects lifts, not walkways', () => {
  const rep = [{ place: B, type: 'elev', status: 'active' }];
  const r = route(D, rep, node(A), node(A) === node(B) ? node(B) : node(A), false);
  assert.ok(r);   // walking from A to A is unaffected
  const sameFloor = place((p, i) => p[2] === D.P[B][2] && i !== B);
  assert.ok(route(D, rep, node(B), node(sameFloor), false), 'same-floor walking still works');
});

const { directions } = require('../public/js/routing.js');
test('directions: L-shaped path produces one left turn', () => {
  const L = { N: [[0, 0, 0], [0, 10, 0], [0, 10, 10]], E: [[0, 1, 10, 0], [1, 2, 10, 0]] };
  const st = directions(L, { nodes: [0, 1, 2], edges: [0, 1] });
  assert.deepStrictEqual(st.map((s) => s.t + (s.d || '')), ['walk', 'turnleft', 'walk']);
});
test('directions: straight path has no turns, mirrored path turns right', () => {
  const S = { N: [[0, 0, 0], [0, 10, 0], [0, 20, 0]], E: [[0, 1, 10, 0], [1, 2, 10, 0]] };
  assert.deepStrictEqual(directions(S, { nodes: [0, 1, 2], edges: [0, 1] }), [{ t: 'walk', m: 20 }]);
  const R = { N: [[0, 0, 0], [0, 10, 0], [0, 10, -10]], E: [[0, 1, 10, 0], [1, 2, 10, 0]] };
  assert.ok(directions(R, { nodes: [0, 1, 2], edges: [0, 1] }).some((s) => s.d === 'right'));
});
test('directions on a real multi-floor route include a lift or escalator step', () => {
  const r = route(D, [], node(A), node(B), false);
  const st = directions(D, r);
  assert.ok(st.some((s) => s.t === 'lift' || s.t === 'esc'));
  const walked = st.filter((s) => s.t === 'walk').reduce((n, s) => n + s.m, 0);
  assert.ok(Math.abs(walked - r.metres) <= st.length, 'walking meters match the route');
});
