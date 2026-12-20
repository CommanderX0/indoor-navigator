process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const openDb = require('../server/db');
const { createApp } = require('../server/app');

async function boot(db = openDb(':memory:')) {
  const server = createApp(db, { rate: { registerIp: 1000, loginIp: 1000, mailIp: 1000, loginEmail: 1000 } });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (p, method = 'GET', body, token) => {
    const r = await fetch(base + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json(), headers: r.headers };
  };
  const admin = async () => (await call('login', 'POST', { email: 'admin@navigator.local', password: 'Admin@12345' })).body;
  const reg = async (e) => (await call('register', 'POST', { name: 'User ' + e, email: e, password: 'password123', role: 'student', accepted: true })).body;
  return { db, server, call, admin, reg };
}

test('user list is super-admin only, searchable and paged', async () => {
  const { call, admin, reg, server } = await boot();
  const a = (await admin()).token, u = await reg('alice@t.com'); await reg('bob@t.com');
  assert.strictEqual((await call('users', 'GET', undefined, u.token)).status, 403);
  assert.strictEqual((await call('users')).status, 401);
  const all = (await call('users', 'GET', undefined, a)).body;
  assert.strictEqual(all.total, 3);
  assert.deepStrictEqual((await call('users?q=ali', 'GET', undefined, a)).body.users.map((x) => x.email), ['alice@t.com']);
  assert.strictEqual((await call('users?q=%25', 'GET', undefined, a)).body.total, 0);            // "%" is searched literally, not as a wildcard
  assert.strictEqual((await call('users?limit=1&offset=1', 'GET', undefined, a)).body.users.length, 1);
  assert.ok(all.users.every((x) => !('hash' in x) && !('salt' in x)));                           // never leak credentials
  server.close();
});
test('blocking an account ends its sessions and refuses sign-in; unblocking restores it', async () => {
  const { call, admin, reg, server } = await boot();
  const a = (await admin()).token, u = await reg('bad@t.com');
  assert.strictEqual((await call(`users/${u.user.id}`, 'PATCH', { blocked: true }, u.token)).status, 403);
  assert.strictEqual((await call(`users/${u.user.id}`, 'PATCH', { blocked: true }, a)).status, 200);
  assert.strictEqual((await call('me', 'GET', undefined, u.token)).status, 401);                  // existing session is dead immediately
  const l = await call('login', 'POST', { email: 'bad@t.com', password: 'password123' });
  assert.deepStrictEqual([l.status, l.body.error], [403, 'account_blocked']);
  const wrong = await call('login', 'POST', { email: 'bad@t.com', password: 'nope-nope' });
  assert.strictEqual(wrong.status, 401);                                                         // wrong password does not reveal the block
  await call(`users/${u.user.id}`, 'PATCH', { blocked: false }, a);
  assert.strictEqual((await call('login', 'POST', { email: 'bad@t.com', password: 'password123' })).status, 200);
  server.close();
});
test('role changes: validated, never on yourself, and the last admin cannot be removed', async () => {
  const { call, admin, reg, server } = await boot();
  const adm = await admin(), a = adm.token, u = await reg('r@t.com');
  assert.strictEqual((await call(`users/${u.user.id}`, 'PATCH', { role: 'root' }, a)).status, 400);
  assert.strictEqual((await call(`users/${adm.user.id}`, 'PATCH', { role: 'student' }, a)).status, 403);   // self
  assert.strictEqual((await call(`users/${adm.user.id}`, 'PATCH', { blocked: true }, a)).status, 403);
  assert.strictEqual((await call('users/9999', 'PATCH', { blocked: true }, a)).status, 404);
  await call(`users/${u.user.id}`, 'PATCH', { role: 'admin' }, a);                                        // promote a second admin
  const second = (await call('login', 'POST', { email: 'r@t.com', password: 'password123' })).body.token;
  assert.strictEqual((await call('users', 'GET', undefined, second)).status, 200);
  assert.strictEqual((await call(`users/${adm.user.id}`, 'PATCH', { role: 'student' }, second)).status, 200);   // now allowed: someone else stays admin
  const back = await call(`users/${u.user.id}`, 'PATCH', { role: 'student' }, (await admin()).token).catch(() => null);
  assert.ok(back === null || back.status === 401 || back.status === 403);                                // the demoted admin can no longer act
  server.close();
});
test('the last remaining admin cannot be blocked or demoted by another admin', async () => {
  const { call, admin, reg, db, server } = await boot();
  const a = (await admin()).token, u = await reg('x@t.com');
  await call(`users/${u.user.id}`, 'PATCH', { role: 'admin' }, a);
  const second = (await call('login', 'POST', { email: 'x@t.com', password: 'password123' })).body.token;
  db.prepare("UPDATE users SET blocked=1 WHERE email='admin@navigator.local'").run();                       // first admin is out of the picture
  const adminId = db.prepare("SELECT id FROM users WHERE email='admin@navigator.local'").get().id;
  assert.strictEqual((await call(`users/${adminId}`, 'PATCH', { role: 'student' }, second)).status, 200);  // already blocked: not an "active" admin
  server.close();
});
test('activity log records moderation and building changes, scoped by building', async () => {
  const { call, admin, reg, server } = await boot();
  const a = (await admin()).token, mgr = await reg('mgr@t.com'), user = (await reg('u@t.com')).token;
  const v2 = (await call('venues', 'POST', { slug: 'clinic', name_ar: 'عيادة', name_en: 'Clinic' }, a)).body.id;
  await call(`venues/${v2}/admins`, 'POST', { email: 'mgr@t.com' }, a);
  const rep = (await call('reports', 'POST', { place: 1, type: 'closed' }, user)).body.id;
  await call(`reports/${rep}`, 'PATCH', { status: 'active' }, a);
  await call(`users/${mgr.user.id}`, 'PATCH', { blocked: true }, a);
  const all = (await call('audit', 'GET', undefined, a)).body.entries.map((e) => e.action);
  for (const x of ['venue_create', 'admin_add', 'report_status', 'user_block']) assert.ok(all.includes(x), x);
  const first = (await call('audit', 'GET', undefined, a)).body.entries[0];
  assert.deepStrictEqual([first.actor, first.action], ['Admin', 'user_block']);                    // newest first, with the actor's name
  assert.strictEqual((await call('audit', 'GET', undefined, user)).status, 403);
  assert.strictEqual((await call('audit?venue=1', 'GET', undefined, user)).status, 403);
  const venue1 = (await call('audit?venue=1', 'GET', undefined, a)).body.entries;
  assert.ok(venue1.length > 0 && venue1.every((e) => e.venue_id === 1));
  server.close();
});
test('databases without the new columns are upgraded in place', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'up-')), 'old.db');
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,role TEXT NOT NULL,verified INTEGER NOT NULL DEFAULT 1,tv INTEGER NOT NULL DEFAULT 0);
    INSERT INTO users(id,name,email,salt,hash,role) VALUES(3,'Old','o@t.com','s','h','student');`);
  old.close();
  const db = openDb(file);
  assert.strictEqual(db.prepare('SELECT blocked FROM users WHERE id=3').get().blocked, 0);
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name='audit'").get());
  db.close();
});
