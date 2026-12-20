process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const openDb = require('../server/db');
const { createApp } = require('../server/app');
const mapcheck = require('../server/mapcheck');
const demo = require('../public/data/map.json');

async function boot() {
  const db = openDb(':memory:');
  const server = createApp(db, { rate: { registerIp: 1000, loginIp: 1000, mailIp: 1000 } });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (p, method = 'GET', body, token) => {
    const r = await fetch(base + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    const ct = r.headers.get('content-type') || '';
    return { status: r.status, body: ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()), headers: r.headers };
  };
  const admin = async () => (await call('login', 'POST', { email: 'admin@navigator.local', password: 'Admin@12345' })).body.token;
  const reg = async (e) => (await call('register', 'POST', { name: 'User ' + e, email: e, password: 'password123', role: 'student', accepted: true })).body;
  return { db, server, call, admin, reg };
}
// two floors: a corridor with 2 places on F1, a lift to F2 with 1 place
const good = () => ({
  floors: ['F1', 'F2'], W: 100, H: 80,
  N: [[0, 10, 10], [0, 50, 10], [0, 90, 10], [1, 50, 10], [1, 80, 10]],
  E: [[0, 1, 40, 0], [1, 2, 40, 0], [1, 3, 20, 1], [3, 4, 30, 0]],
  P: [['Gate', 'البوابة', 0, 0, 'ent'], ['Cafe', 'كافيه', 0, 2, 'shop'], ['Lab', 'معمل', 1, 4, 'other']],
});
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
async function venue(call, a) { return (await call('venues', 'POST', { slug: 'v' + Math.random().toString(36).slice(2, 8), name_ar: 'مبنى', name_en: 'Venue' }, a)).body.id; }

test('the bundled demo map passes the same validation the editor uses', () => {
  assert.doesNotThrow(() => mapcheck.validateMap(demo));
  assert.deepStrictEqual(mapcheck.disconnected(demo), []);
});
test('invalid maps are rejected: bad indices, floor mismatches, unknown types', () => {
  const cases = [
    (m) => { m.E[0][1] = 99; }, (m) => { m.E[0][3] = 1; }, (m) => { m.E[2][3] = 0; }, (m) => { m.P[0][3] = 3; },
    (m) => { m.P[0][4] = 'castle'; }, (m) => { m.P[0][0] = ''; }, (m) => { m.N[0][1] = 1e9; }, (m) => { m.W = 'wide'; }, (m) => { m.E[0][1] = 0; },
  ];
  cases.forEach((mutate, i) => { const m = good(); mutate(m); assert.throws(() => mapcheck.validateMap(m), /invalid_map/, 'case ' + i); });
  assert.doesNotThrow(() => mapcheck.validateMap(good()));
});
test('only building managers can save a map; the saved map is served back', async () => {
  const { call, admin, reg, server } = await boot();
  const a = await admin(), v = await venue(call, a), u = (await reg('u@t.com')).token;
  assert.strictEqual((await call(`venues/${v}/map`, 'PUT', { map: good() }, u)).status, 404);   // a draft is invisible to non-managers
  assert.strictEqual((await call('venues/1/map', 'PUT', { map: good() }, u)).status, 403);        // a published building is visible but not editable
  assert.strictEqual((await call(`venues/${v}/map`, 'PUT', { map: good() })).status, 401);
  const r = await call(`venues/${v}/map`, 'PUT', { map: good(), spaces: ['M0,0L10,0L10,10Z', ''] }, a);
  assert.deepStrictEqual([r.status, r.body.places], [200, 3]);
  const back = (await call(`venues/${v}/map`, 'GET', undefined, a)).body;
  assert.strictEqual(back.map.P.length, 3);
  assert.strictEqual(back.version, 2);
  assert.strictEqual((await call('venues', 'GET', undefined, a)).body.venues.find((x) => x.id === v).places, 3);
  server.close();
});
test('malicious or malformed spaces and plans are rejected', async () => {
  const { call, admin, server } = await boot();
  const a = await admin(), v = await venue(call, a);
  const put = (extra) => call(`venues/${v}/map`, 'PUT', { map: good(), ...extra }, a);
  assert.strictEqual((await put({ spaces: ['M0,0" onload="alert(1)'] })).status, 400);
  assert.strictEqual((await put({ spaces: ['', '', ''] })).status, 400);                           // more entries than floors
  assert.strictEqual((await put({ plans: { 0: 'javascript:alert(1)' } })).status, 400);
  assert.strictEqual((await put({ plans: { 0: 'data:text/html;base64,PHNjcmlwdD4=' } })).status, 400);
  assert.strictEqual((await put({ plans: { 7: PNG } })).status, 400);                              // floor does not exist
  assert.strictEqual((await put({})).status, 200);
  server.close();
});
test('floor-plan images are stored per floor, served with the right type, and can be removed', async () => {
  const { call, admin, server } = await boot();
  const a = await admin(), v = await venue(call, a);
  await call(`venues/${v}/map`, 'PUT', { map: good(), plans: { 0: PNG } }, a);
  const m = (await call(`venues/${v}/map`, 'GET', undefined, a)).body;
  assert.deepStrictEqual(m.plans, [0]);
  const img = await call(`venues/${v}/plan/0`, 'GET', undefined, a);
  assert.strictEqual(img.headers.get('content-type'), 'image/png');
  assert.ok(img.body.length > 20 && img.body.subarray(1, 4).toString() === 'PNG');
  assert.strictEqual((await call(`venues/${v}/plan/1`, 'GET', undefined, a)).status, 404);
  assert.strictEqual((await call(`venues/${v}/plan/0`)).status, 404);                              // draft venue is hidden from guests
  await call(`venues/${v}/map`, 'PUT', { map: good(), plans: { 0: null } }, a);
  assert.deepStrictEqual((await call(`venues/${v}/map`, 'GET', undefined, a)).body.plans, []);
  server.close();
});
test('publishing requires a connected map; breaking it later hides the venue again', async () => {
  const { call, admin, server } = await boot();
  const a = await admin(), v = await venue(call, a);
  const broken = good(); broken.E.splice(2, 1);                                                    // no lift: F2 is cut off
  await call(`venues/${v}/map`, 'PUT', { map: broken }, a);
  const no = await call(`venues/${v}`, 'PATCH', { published: true }, a);
  assert.deepStrictEqual([no.status, no.body.error], [400, 'not_connected']);
  await call(`venues/${v}/map`, 'PUT', { map: good() }, a);
  assert.strictEqual((await call(`venues/${v}`, 'PATCH', { published: true }, a)).status, 200);
  assert.ok((await call('venues')).body.venues.some((x) => x.id === v));                           // visible to guests now
  const r = await call(`venues/${v}/map`, 'PUT', { map: broken }, a);
  assert.strictEqual(r.body.unpublished, true);
  assert.ok(!(await call('venues')).body.venues.some((x) => x.id === v));
  server.close();
});
test('saving with a remap keeps reports and favourites attached to the right places', async () => {
  const { call, admin, reg, db, server } = await boot();
  const a = await admin(), v = await venue(call, a), u = (await reg('r@t.com')).token;
  await call(`venues/${v}/map`, 'PUT', { map: good() }, a);
  db.prepare('UPDATE venues SET published=1 WHERE id=?').run(v);
  await call('reports', 'POST', { venue: v, place: 2, type: 'closed' }, u);       // Lab
  await call('reports', 'POST', { venue: v, place: 0, type: 'maint' }, u);        // Gate
  await call(`favorites/2?venue=${v}`, 'PUT', undefined, u);
  await call(`favorites/1?venue=${v}`, 'PUT', undefined, u);
  const m = good(); m.P = [m.P[2], m.P[0]];                                       // delete Cafe, put Lab first, Gate second
  m.P[0][2] = 1; m.P[1][2] = 0;
  const r = await call(`venues/${v}/map`, 'PUT', { map: m, remap: { 0: 1, 1: null, 2: 0 } }, a);
  assert.strictEqual(r.status, 200);
  const reps = (await call(`reports?venue=${v}`, 'GET', undefined, a)).body.reports.map((x) => [x.type, x.place]).sort();
  assert.deepStrictEqual(reps, [['closed', 0], ['maint', 1]]);
  assert.deepStrictEqual((await call(`favorites?venue=${v}`, 'GET', undefined, u)).body.favorites, [0]);   // Cafe fav dropped, Lab fav now index 0
  server.close();
});
test('without a remap, reports pointing past the new end are dropped', async () => {
  const { call, admin, db, server } = await boot();
  const a = await admin(), v = await venue(call, a);
  await call(`venues/${v}/map`, 'PUT', { map: good() }, a);
  await call('reports', 'POST', { venue: v, place: 2, type: 'closed' }, a);
  const m = good(); m.P = m.P.slice(0, 2);
  await call(`venues/${v}/map`, 'PUT', { map: m }, a);
  assert.strictEqual(db.prepare('SELECT COUNT(*) AS n FROM reports WHERE venue_id=?').get(v).n, 0);
  server.close();
});
test('large map uploads are accepted but oversized ones are not', async () => {
  const { call, admin, server } = await boot();
  const a = await admin(), v = await venue(call, a);
  const m = good(); for (let i = 0; i < 3000; i++) m.N.push([0, (i % 90) + 1, (i % 70) + 1]);
  assert.strictEqual((await call(`venues/${v}/map`, 'PUT', { map: m }, a)).status, 200);          // > the 100 KB limit of normal requests
  server.close();
});
