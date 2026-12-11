process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const D = require('../public/data/map.json');
const { route, nearest } = require('../public/js/routing.js');
const QR = require('../public/js/qr.js');
const mapcheck = require('../server/mapcheck');

const idx = (type) => D.P.map((p, i) => i).filter((i) => D.P[i][4] === type);
const node = (i) => D.P[i][3];
const ent = D.P.findIndex((p) => p[4] === 'ent');

test('every demo place has a unique stable id, and the demo has the new place types', () => {
  const ids = D.P.map((p) => p[5]);
  assert.ok(ids.every((x) => /^[a-z0-9-]{3,24}$/.test(x)) && new Set(ids).size === ids.length);
  assert.ok(idx('wca').length >= 1 && idx('food').length >= 1 && idx('wc').length >= 3);
});
test('nearest picks the closest reachable target', () => {
  const wcs = idx('wc').concat(idx('wca')), k = nearest(D, [], node(ent), wcs.map(node), false);
  assert.ok(k >= 0);
  const best = route(D, [], node(ent), node(wcs[k]), false).cost;
  wcs.forEach((w) => assert.ok(route(D, [], node(ent), node(w), false).cost >= best - 1e-9));
});
test('nearest respects accessible mode and obstacles', () => {
  const top = D.P.map((p, i) => i).filter((i) => D.P[i][2] === D.floors.length - 1 && D.P[i][4] === 'wc');
  assert.ok(nearest(D, [], node(ent), top.map(node), true) >= 0);                            // reachable by lift
  const closed = top.map((i) => ({ place: i, type: 'closed', status: 'active' }));
  assert.strictEqual(nearest(D, closed, node(ent), top.map(node), false), -1);               // every target blocked
  assert.strictEqual(nearest(D, [], node(ent), [], false), -1);
});
test('place ids and new types are validated', () => {
  const m = () => JSON.parse(JSON.stringify(D));
  assert.doesNotThrow(() => mapcheck.validateMap(m()));
  const dup = m(); dup.P[1][5] = dup.P[0][5]; assert.throws(() => mapcheck.validateMap(dup), /invalid_map/);
  const bad = m(); bad.P[0][5] = 'Has Spaces!'; assert.throws(() => mapcheck.validateMap(bad), /invalid_map/);
  const noId = m(); noId.P.forEach((p) => p.length = 5); assert.doesNotThrow(() => mapcheck.validateMap(noId));   // ids stay optional
  const type = m(); type.P[0][4] = 'castle'; assert.throws(() => mapcheck.validateMap(type), /invalid_map/);
});
test('QR generator: structure by version, determinism, size limit (decoding verified separately with OpenCV)', () => {
  const sizes = [['a', 21], ['x'.repeat(30), 29], ['x'.repeat(100), 41], ['x'.repeat(200), 57]];
  for (const [text, size] of sizes) {
    const m = QR.matrix(text);
    assert.strictEqual(m.length, size);
    for (const [r, c] of [[0, 0], [0, size - 7], [size - 7, 0]]) {            // three finder patterns
      assert.ok(m[r][c] && m[r][c + 6] && m[r + 6][c] && m[r + 6][c + 6] && !m[r + 1][c + 1] && m[r + 3][c + 3]);
    }
    assert.ok(m[8][size - 8 - 0] !== undefined && m[size - 8][8]);                // dark module
    assert.deepStrictEqual(QR.matrix(text), m);
  }
  assert.throws(() => QR.matrix('x'.repeat(300)), /too long/);
  assert.match(QR.svg('hello'), /^<svg[^>]+viewBox="0 0 29 29"/);
});
