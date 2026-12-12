process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const openDb = require('../server/db');
const { createApp } = require('../server/app');
const map = require('../public/data/map.json');

let server, base, db;
test.before(async () => {
  db = openDb(':memory:');
  server = createApp(db, { rate: { registerIp: 1000, mailIp: 1000, loginIp: 1000 } });
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const call = async (path, method = 'GET', body, token) => {
  const r = await fetch(base + '/api/' + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const reg = (email, role = 'student') => call('register', 'POST', { name: 'Test User', email, password: 'password123', role, termsAccepted: true });

test('register, login and /me', async () => {
  const r = await reg('a@test.com');
  assert.strictEqual(r.status, 201);
  const l = await call('login', 'POST', { email: 'A@test.com', password: 'password123' });
  assert.strictEqual(l.status, 200);
  const me = await call('me', 'GET', undefined, l.body.token);
  assert.strictEqual(me.body.user.email, 'a@test.com');
});
test('rejects duplicate email, weak input and wrong password', async () => {
  assert.strictEqual((await reg('a@test.com')).status, 409);
  assert.strictEqual((await call('register', 'POST', { name: 'x', email: 'bad', password: '1', role: 'admin' })).status, 400);
  assert.strictEqual((await call('login', 'POST', { email: 'a@test.com', password: 'nope' })).status, 401);
});
test('cannot self-register as admin', async () => {
  const r = await call('register', 'POST', { name: 'Mallory', email: 'm@test.com', password: 'password123', role: 'admin', termsAccepted: true });
  assert.strictEqual(r.status, 400);
});
test('report lifecycle with roles', async () => {
  const s = (await reg('s@test.com')).body.token;
  const admin = (await call('login', 'POST', { email: 'admin@darb.local', password: 'Admin@12345' })).body.token;
  assert.strictEqual((await call('reports', 'POST', { place: 0, type: 'closed' })).status, 401);
  const c = await call('reports', 'POST', { place: 0, type: 'closed' }, s);
  assert.strictEqual(c.status, 201); assert.strictEqual(c.body.status, 'pending');
  assert.strictEqual((await call('reports', 'POST', { place: 0, type: 'closed' }, s)).status, 409);
  assert.strictEqual((await call('reports', 'POST', { place: 9999, type: 'closed' }, s)).status, 400);
  assert.strictEqual((await call('reports/' + c.body.id, 'PATCH', { status: 'active' }, s)).status, 403);
  assert.strictEqual((await call('reports', 'GET', undefined, undefined)).body.reports.length, 0);   // guests see only active
  assert.strictEqual((await call('reports/' + c.body.id, 'PATCH', { status: 'active' }, admin)).status, 200);
  assert.strictEqual((await call('reports')).body.reports.length, 1);
});

test('favorites are per user and persist across logins', async () => {
  const email = 'fav@test.com';
  const tok = (await reg(email)).body.token;
  assert.strictEqual((await call('favorites')).status, 401);
  assert.strictEqual((await call('favorites/3', 'PUT', undefined, tok)).status, 200);
  assert.strictEqual((await call('favorites/3', 'PUT', undefined, tok)).status, 200);   // idempotent
  assert.strictEqual((await call('favorites/99999', 'PUT', undefined, tok)).status, 400);
  const again = (await call('login', 'POST', { email, password: 'password123' })).body.token;
  assert.deepStrictEqual((await call('favorites', 'GET', undefined, again)).body.favorites, [3]);
  const other = (await reg('other@test.com')).body.token;
  assert.deepStrictEqual((await call('favorites', 'GET', undefined, other)).body.favorites, []);
  await call('favorites/3', 'DELETE', undefined, tok);
  assert.deepStrictEqual((await call('favorites', 'GET', undefined, tok)).body.favorites, []);
});

const adminLogin = async () => (await call('login', 'POST', { email: 'admin@darb.local', password: 'Admin@12345' })).body.token;
test('community votes activate a pending report (3 distinct users, no self-vote, no double vote)', async () => {
  const author = (await reg('v0@test.com')).body.token;
  const voters = [];
  for (let i = 1; i <= 3; i++) voters.push((await reg(`v${i}@test.com`)).body.token);
  const rep = await call('reports', 'POST', { place: 1, type: 'maint' }, author);
  assert.strictEqual((await call(`reports/${rep.body.id}/vote`, 'POST', undefined, author)).status, 403);
  assert.strictEqual((await call(`reports/${rep.body.id}/vote`, 'POST', undefined)).status, 401);
  await call(`reports/${rep.body.id}/vote`, 'POST', undefined, voters[0]);
  const again = await call(`reports/${rep.body.id}/vote`, 'POST', undefined, voters[0]);
  assert.strictEqual(again.body.votes, 1);                 // double vote ignored
  await call(`reports/${rep.body.id}/vote`, 'POST', undefined, voters[1]);
  const last = await call(`reports/${rep.body.id}/vote`, 'POST', undefined, voters[2]);
  assert.deepStrictEqual([last.body.votes, last.body.status], [3, 'active']);
  const seen = (await call('reports')).body.reports.find((r) => r.id === rep.body.id);
  assert.ok(seen && seen.expires_at > Date.now());
});
test('active reports expire automatically', async () => {
  const admin = await adminLogin();
  const rep = await call('reports', 'POST', { place: 2, type: 'closed' }, admin);
  assert.ok((await call('reports')).body.reports.some((r) => r.id === rep.body.id));
  db.prepare('UPDATE reports SET expires_at=1 WHERE id=?').run(rep.body.id);
  const after = (await call('reports', 'GET', undefined, admin)).body.reports.find((r) => r.id === rep.body.id);
  assert.strictEqual(after.status, 'resolved');
});
test('stats are admin-only and consistent', async () => {
  const user = (await reg('st@test.com')).body.token;
  assert.strictEqual((await call('stats', 'GET', undefined, user)).status, 403);
  assert.strictEqual((await call('stats')).status, 401);
  const s = await call('stats', 'GET', undefined, await adminLogin());
  assert.strictEqual(s.status, 200);
  assert.ok(s.body.users.admin === 1 && s.body.topPlaces.length > 0);
});

test('signed-in users see other people\'s pending reports (so they can confirm them); guests do not', async () => {
  const a = (await reg('p1@test.com')).body.token, b = (await reg('p2@test.com')).body.token;
  const rep = await call('reports', 'POST', { place: 7, type: 'elev' }, a);
  const idsFor = async (tok) => (await call('reports', 'GET', undefined, tok)).body.reports.map((r) => r.id);
  assert.ok((await idsFor(b)).includes(rep.body.id));
  assert.ok(!(await idsFor(undefined)).includes(rep.body.id));
  await call('reports/' + rep.body.id, 'PATCH', { status: 'rejected' }, await adminLogin());
  assert.ok(!(await idsFor(b)).includes(rep.body.id));     // rejected: hidden from others
  assert.ok((await idsFor(a)).includes(rep.body.id));      // ...but the author still sees it
});


test('account export includes owned data and deletion removes linked personal data', async () => {
  const email = 'privacy@test.com';
  const token = (await reg(email)).body.token;
  await call('favorites/4', 'PUT', undefined, token);
  const report = await call('reports', 'POST', { place: 4, type: 'maint' }, token);
  const exported = await call('account/export', 'GET', undefined, token);
  assert.strictEqual(exported.status, 200);
  assert.strictEqual(exported.body.account.email, email);
  assert.strictEqual(exported.body.favorites.length, 1);
  assert.strictEqual(exported.body.reports[0].id, report.body.id);
  assert.strictEqual((await call('account/delete', 'POST', { password: 'wrongpass' }, token)).status, 401);
  assert.strictEqual((await call('account/delete', 'POST', { password: 'password123' }, token)).status, 200);
  assert.strictEqual(db.prepare('SELECT 1 FROM users WHERE email=?').get(email), undefined);
  assert.strictEqual(db.prepare('SELECT 1 FROM reports WHERE id=?').get(report.body.id), undefined);
  assert.strictEqual(db.prepare('SELECT 1 FROM favorites WHERE user_id=?').get(JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString()).id), undefined);
  assert.strictEqual((await call('me', 'GET', undefined, token)).status, 401);
});

test('registration requires explicit terms acknowledgement', async () => {
  const r = await call('register', 'POST', { name: 'No Consent', email: 'consent@test.com', password: 'password123', role: 'student' });
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.body.error, 'terms_required');
});


test('the last active administrator cannot delete their account', async () => {
  const token = await adminLogin();
  const result = await call('account/delete', 'POST', { password: 'Admin@12345' }, token);
  assert.strictEqual(result.status, 400);
  assert.strictEqual(result.body.error, 'last_admin');
});
