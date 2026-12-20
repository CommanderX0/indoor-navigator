process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const openDb = require('../server/db');
const { createApp } = require('../server/app');

async function boot() {
  const db = openDb(':memory:');
  const server = createApp(db, { rate: { registerIp: 1000, loginIp: 1000, mailIp: 1000, loginEmail: 1000 } });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (p, method = 'GET', body, token) => {
    const r = await fetch(base + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    const buf = Buffer.from(await r.arrayBuffer()), ct = r.headers.get('content-type') || '';
    return { status: r.status, body: ct.includes('json') && buf.length ? JSON.parse(buf) : buf, headers: r.headers };
  };
  const admin = async () => (await call('login', 'POST', { email: 'admin@navigator.local', password: 'Admin@12345' })).body.token;
  const reg = async (e) => (await call('register', 'POST', { name: 'P ' + e, email: e, password: 'password123', role: 'student', accepted: true })).body;
  return { db, server, call, admin, reg };
}
const map = () => ({ floors: ['G'], W: 100, H: 60, N: [[0, 10, 10], [0, 50, 10], [0, 90, 10]], E: [[0, 1, 40, 0], [1, 2, 40, 0]], P: [['Cafe', 'كافيه', 0, 0, 'food', 'cafe'], ['Shop', 'محل', 0, 2, 'shop', 'shop']] });
const draft = async (call, a) => (await call('venues', 'POST', { slug: 'v' + Math.random().toString(36).slice(2, 7), name_ar: 'م', name_en: 'V' }, a)).body.id;

test('the demo building ships with place details', async () => {
  const { call, server } = await boot();
  const m = (await call('venues/1/map')).body;
  assert.ok(Object.keys(m.info).length >= 5);
  const lib = m.info.library; assert.ok(lib.d_en && lib.hours && lib.phone);
  assert.ok(Object.keys(m.info).every((pid) => m.map.P.some((p) => p[5] === pid)));
  server.close();
});
test('place details are validated, saved with the map, and follow their place id', async () => {
  const { call, admin, server } = await boot();
  const a = await admin(), v = await draft(call, a), put = (body) => call(`venues/${v}/map`, 'PUT', { map: map(), ...body }, a);
  assert.strictEqual((await put({ info: { nope: { d_en: 'x' } } })).status, 400);                       // unknown place id
  assert.strictEqual((await put({ info: { cafe: { phone: 'call me' } } })).status, 400);               // not a phone number
  assert.strictEqual((await put({ info: { cafe: { d_en: 'x'.repeat(301) } } })).status, 400);
  assert.strictEqual((await put({ info: { cafe: { d_en: 'Good coffee', hours: '8-5', phone: '+20 2 555 0100' }, shop: {} } })).status, 200);
  const got = (await call(`venues/${v}/map`, 'GET', undefined, a)).body.info;
  assert.deepStrictEqual(got, { cafe: { d_en: 'Good coffee', hours: '8-5', phone: '+20 2 555 0100' } });   // empty entries are dropped
  assert.strictEqual((await put({})).status, 200);                                                        // saving without `info` keeps details
  assert.ok((await call(`venues/${v}/map`, 'GET', undefined, a)).body.info.cafe);
  const m = map(); m.P = [m.P[1]];                                                                         // the cafe is deleted from the map
  await call(`venues/${v}/map`, 'PUT', { map: m }, a);
  assert.deepStrictEqual((await call(`venues/${v}/map`, 'GET', undefined, a)).body.info, {});
  server.close();
});
test('usage counters are anonymous, validated and rate limited', async () => {
  const { call, admin, db, server } = await boot();
  const a = await admin(), v2 = await draft(call, a);
  assert.strictEqual((await call('event', 'POST', { venue: 1, kind: 'place_view', key: 'library' })).status, 204);
  await call('event', 'POST', { venue: 1, kind: 'place_view', key: 'library' });
  assert.strictEqual(db.prepare("SELECT n FROM events WHERE kind='place_view' AND key='library'").get().n, 2);
  assert.strictEqual((await call('event', 'POST', { venue: 1, kind: 'hack', key: 'x' })).status, 400);
  assert.strictEqual((await call('event', 'POST', { venue: 1, kind: 'route', key: '<script>' })).status, 400);
  assert.strictEqual((await call('event', 'POST', { venue: 999, kind: 'route', key: 'a' })).status, 404);
  assert.strictEqual((await call('event', 'POST', { venue: v2, kind: 'route', key: 'a' })).status, 404);   // drafts do not collect public stats
  assert.deepStrictEqual(Object.keys(db.prepare('SELECT * FROM events LIMIT 1').get()).sort(), ['day', 'key', 'kind', 'n', 'venue_id']);   // no user, no IP
  server.close();
});
test('analytics: managers only, aggregated per building', async () => {
  const { call, admin, reg, server } = await boot();
  const a = await admin(), u = (await reg('an@t.com')).token;
  for (const [kind, key, times] of [['route', 'main-entrance>library', 3], ['route', 'library>cafeteria', 1], ['acc', 'on', 1], ['place_view', 'library', 4], ['nearest', 'wc', 2], ['qr_scan', 'library', 1]])
    for (let i = 0; i < times; i++) await call('event', 'POST', { venue: 1, kind, key });
  assert.strictEqual((await call('analytics?venue=1', 'GET', undefined, u)).status, 403);
  assert.strictEqual((await call('analytics?venue=1')).status, 401);
  const r = (await call('analytics?venue=1&days=7', 'GET', undefined, a)).body;
  assert.deepStrictEqual([r.totals.route, r.totals.acc, r.totals.place_view, r.totals.nearest, r.totals.qr_scan], [4, 1, 4, 2, 1]);
  assert.deepStrictEqual(r.top.route[0], { key: 'main-entrance>library', n: 3 });
  assert.strictEqual(r.series.length, 1);
  server.close();
});
test('database backup download is super-admin only and is a valid SQLite file', async () => {
  const { call, admin, reg, server } = await boot();
  const a = await admin(), u = (await reg('b@t.com')).token;
  assert.strictEqual((await call('backup', 'GET', undefined, u)).status, 403);
  assert.strictEqual((await call('backup')).status, 401);
  const r = await call('backup', 'GET', undefined, a);
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /attachment; filename="navigator-\d{4}-\d{2}-\d{2}\.db"/);
  assert.strictEqual(r.body.subarray(0, 15).toString(), 'SQLite format 3');
  assert.ok((await call('audit', 'GET', undefined, a)).body.entries.some((e) => e.action === 'backup_download'));
  server.close();
});
test('client errors are accepted, rate limited, and forwarded to the alert webhook', async () => {
  const got = []; const hook = http.createServer((req, res) => { let s = ''; req.on('data', (c) => (s += c)); req.on('end', () => { got.push(JSON.parse(s)); res.end('ok'); }); });
  await new Promise((r) => hook.listen(0, r));
  process.env.ERROR_WEBHOOK_URL = `http://localhost:${hook.address().port}/`;
  const { call, server } = await boot();
  assert.strictEqual((await call('client-error', 'POST', { message: 'boom', source: 'app.js:10' })).status, 204);
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(got.length === 1 && /boom/.test(got[0].text));
  let last = 204; for (let i = 0; i < 25; i++) last = (await call('client-error', 'POST', { message: 'spam' })).status;
  assert.strictEqual(last, 429);
  delete process.env.ERROR_WEBHOOK_URL; server.close(); hook.close();
});
