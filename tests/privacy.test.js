process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const openDb = require('../server/db');
const { createApp } = require('../server/app');

async function boot() {
  const db = openDb(':memory:');
  const server = createApp(db, { rate: { registerIp: 1000, loginIp: 1000, mailIp: 1000, loginEmail: 1000 } });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (p, method = 'GET', body, token) => {
    const r = await fetch(base + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    const t = await r.text();
    return { status: r.status, body: t ? JSON.parse(t) : null, headers: r.headers };
  };
  const reg = async (e) => (await call('register', 'POST', { name: 'Person ' + e, email: e, password: 'password123', role: 'student', accepted: true })).body;
  const admin = async () => (await call('login', 'POST', { email: 'admin@navigator.local', password: 'Admin@12345' })).body;
  return { db, server, call, reg, admin };
}

test('registration needs explicit acceptance of the terms, which is recorded', async () => {
  const { call, db, server } = await boot();
  const base = { name: 'No Terms', email: 'n@t.com', password: 'password123', role: 'student' };
  assert.deepStrictEqual((await call('register', 'POST', base)).body.error, 'terms_required');
  assert.strictEqual((await call('register', 'POST', { ...base, accepted: 'yes' })).status, 400);        // must be literally true
  assert.strictEqual((await call('register', 'POST', { ...base, accepted: true })).status, 201);
  assert.ok(db.prepare("SELECT terms_at FROM users WHERE email='n@t.com'").get().terms_at > 0);
  server.close();
});
test('users can export their data (and it contains no credentials)', async () => {
  const { call, reg, server } = await boot();
  const u = await reg('e@t.com');
  await call('favorites/3', 'PUT', undefined, u.token);
  await call('reports', 'POST', { place: 2, type: 'closed' }, u.token);
  assert.strictEqual((await call('me/export')).status, 401);
  const r = await call('me/export', 'GET', undefined, u.token);
  assert.match(r.headers.get('content-disposition'), /attachment/);
  assert.strictEqual(r.body.user.email, 'e@t.com');
  assert.deepStrictEqual([r.body.favorites.length, r.body.reports.length], [1, 1]);
  assert.ok(r.body.user.terms_accepted_at);
  assert.ok(!/hash|salt|password/i.test(JSON.stringify(r.body)));
  server.close();
});
test('deleting an account needs the password, removes personal data and keeps reports anonymous', async () => {
  const { call, reg, admin, db, server } = await boot();
  const a = (await admin()).token, u = await reg('del@t.com'), voter = await reg('voter@t.com');
  const rep = (await call('reports', 'POST', { place: 1, type: 'maint' }, u.token)).body.id;
  await call(`reports/${rep}/vote`, 'POST', undefined, voter.token);
  await call(`reports/${rep}`, 'PATCH', { status: 'active' }, a);
  await call('favorites/2', 'PUT', undefined, u.token);
  assert.strictEqual((await call('me', 'DELETE', { password: 'wrong-pass' }, u.token)).status, 401);
  assert.strictEqual((await call('me', 'DELETE', { password: 'password123' }, u.token)).status, 200);
  assert.strictEqual(db.prepare("SELECT COUNT(*) AS n FROM users WHERE email='del@t.com'").get().n, 0);
  assert.strictEqual(db.prepare('SELECT COUNT(*) AS n FROM favorites WHERE user_id=?').get(u.user.id).n, 0);
  assert.strictEqual((await call('me', 'GET', undefined, u.token)).status, 401);
  assert.strictEqual((await call('login', 'POST', { email: 'del@t.com', password: 'password123' })).status, 401);
  const shown = (await call('reports')).body.reports.find((r) => r.id === rep);
  assert.ok(shown && /Deleted user/.test(shown.user) && !/Person del/.test(JSON.stringify(shown)));      // still there, author gone
  assert.strictEqual(shown.votes, 1);                                                                       // the confirmations of others stay
  server.close();
});
test('deletion also clears the audit trail identity and protects the last admin', async () => {
  const { call, reg, admin, db, server } = await boot();
  const adm = await admin(), second = await reg('s2@t.com');
  assert.deepStrictEqual((await call('me', 'DELETE', { password: 'Admin@12345' }, adm.token)).body.error, 'last_admin');
  await call(`users/${second.user.id}`, 'PATCH', { role: 'admin' }, adm.token);
  const sTok = (await call('login', 'POST', { email: 's2@t.com', password: 'password123' })).body.token;
  await call('venues', 'POST', { slug: 'x-venue', name_ar: 'س', name_en: 'X' }, sTok);
  assert.strictEqual((await call('me', 'DELETE', { password: 'password123' }, sTok)).status, 200);
  assert.strictEqual(db.prepare("SELECT COUNT(*) AS n FROM audit WHERE action='venue_create' AND actor_id IS NULL").get().n, 1);
  server.close();
});
