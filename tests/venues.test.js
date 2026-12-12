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
  const server = createApp(db, { rate: { registerIp: 1000, loginIp: 1000, mailIp: 1000 } });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (p, method = 'GET', body, token, headers = {}) => {
    const r = await fetch(base + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...headers }, body: body && JSON.stringify(body) });
    return { status: r.status, body: r.status === 304 ? null : await r.json(), headers: r.headers };
  };
  const reg = async (email) => (await call('register', 'POST', { name: 'User ' + email, email, password: 'password123', role: 'student', termsAccepted: true })).body;
  const admin = async () => (await call('login', 'POST', { email: 'admin@darb.local', password: 'Admin@12345' })).body.token;
  return { db, server, call, reg, admin };
}
const SLUG = { slug: 'hospital', name_ar: 'مستشفى', name_en: 'Hospital' };

test('a fresh install has the sample venue, and its map is served with caching', async () => {
  const { call, server } = await boot();
  const v = (await call('venues')).body.venues;
  assert.strictEqual(v.length, 1);
  assert.ok(v[0].published && v[0].places > 0);
  assert.equal(v[0].slug, 'bibalex-e-pilot');
  const m = await call(`venues/${v[0].id}/map`);
  assert.ok(Array.isArray(m.body.map.P) && m.body.map.P.length === v[0].places && Array.isArray(m.body.spaces));
  const again = await call(`venues/${v[0].id}/map`, 'GET', undefined, undefined, { 'If-None-Match': m.headers.get('etag') });
  assert.strictEqual(again.status, 304);
  server.close();
});
test('only the super admin creates venues; new venues start as hidden drafts', async () => {
  const { call, reg, admin, server } = await boot();
  const user = (await reg('u@t.com')).token, a = await admin();
  assert.strictEqual((await call('venues', 'POST', SLUG, user)).status, 403);
  assert.strictEqual((await call('venues', 'POST', { ...SLUG, slug: 'Bad Slug!' }, a)).status, 400);
  const c = await call('venues', 'POST', SLUG, a);
  assert.strictEqual(c.status, 201);
  assert.strictEqual((await call('venues', 'POST', SLUG, a)).status, 409);                      // duplicate slug
  assert.strictEqual((await call('venues')).body.venues.length, 1);                              // guests don't see the draft
  assert.strictEqual((await call('venues', 'GET', undefined, a)).body.venues.length, 2);        // admin does
  assert.strictEqual((await call(`venues/${c.body.id}/map`)).status, 404);
  assert.strictEqual((await call(`venues/${c.body.id}`, 'PATCH', { published: true }, a)).status, 400);   // empty map cannot go live
  server.close();
});
test('reports and favourites are isolated per venue', async () => {
  const { call, reg, admin, db, server } = await boot();
  const a = await admin(), u = (await reg('iso@t.com')).token;
  const v2 = (await call('venues', 'POST', SLUG, a)).body.id;
  db.prepare("UPDATE venues SET places=5, published=1 WHERE id=?").run(v2);                      // pretend the editor filled it in
  assert.strictEqual((await call('reports', 'POST', { venue: v2, place: 2, type: 'closed' }, u)).status, 201);
  assert.strictEqual((await call('reports', 'POST', { venue: v2, place: 9, type: 'closed' }, u)).status, 400);   // beyond that venue's places
  assert.strictEqual((await call('reports', 'POST', { place: 2, type: 'closed' }, u)).status, 201);              // same place+type in venue 1 is not a duplicate
  assert.strictEqual((await call(`reports?venue=${v2}`, 'GET', undefined, u)).body.reports.length, 1);
  assert.strictEqual((await call('reports', 'GET', undefined, u)).body.reports.length, 1);
  await call(`favorites/3?venue=${v2}`, 'PUT', undefined, u);
  assert.deepStrictEqual((await call(`favorites?venue=${v2}`, 'GET', undefined, u)).body.favorites, [3]);
  assert.deepStrictEqual((await call('favorites', 'GET', undefined, u)).body.favorites, []);
  server.close();
});
test('venue admins moderate only their own venue', async () => {
  const { call, reg, admin, db, server } = await boot();
  const a = await admin(), v2 = (await call('venues', 'POST', SLUG, a)).body.id;
  db.prepare('UPDATE venues SET places=5, published=1 WHERE id=?').run(v2);
  const mgr = await reg('mgr@t.com'), user = (await reg('rep@t.com')).token;
  assert.strictEqual((await call(`venues/${v2}/admins`, 'POST', { email: 'nobody@t.com' }, a)).status, 404);
  assert.strictEqual((await call(`venues/${v2}/admins`, 'POST', { email: 'mgr@t.com' }, mgr.token)).status, 403);   // venue admins can't self-promote
  assert.strictEqual((await call(`venues/${v2}/admins`, 'POST', { email: 'mgr@t.com' }, a)).status, 200);
  const me = (await call('me', 'GET', undefined, mgr.token)).body.user;
  assert.deepStrictEqual(me.manages, [v2]);
  const r2 = (await call('reports', 'POST', { venue: v2, place: 1, type: 'maint' }, user)).body.id;
  const r1 = (await call('reports', 'POST', { place: 1, type: 'maint' }, user)).body.id;
  assert.strictEqual((await call(`reports/${r2}`, 'PATCH', { status: 'active' }, mgr.token)).status, 200);
  assert.strictEqual((await call(`reports/${r1}`, 'PATCH', { status: 'active' }, mgr.token)).status, 403);        // other venue
  assert.strictEqual((await call(`stats?venue=${v2}`, 'GET', undefined, mgr.token)).status, 200);
  assert.strictEqual((await call('stats', 'GET', undefined, mgr.token)).status, 403);
  const own = await call('reports', 'POST', { venue: v2, place: 4, type: 'crowd' }, mgr.token);
  assert.strictEqual(own.body.status, 'active');                                                                 // a manager's report is live at once
  assert.strictEqual((await call(`venues/${v2}`, 'PATCH', { name_en: 'Clinic' }, mgr.token)).status, 200);
  server.close();
});
test('databases from before multi-venue are migrated without losing data', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-')), file = path.join(dir, 'old.db');
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,role TEXT NOT NULL);
    CREATE TABLE reports(id INTEGER PRIMARY KEY,place INTEGER NOT NULL,type TEXT NOT NULL,user_id INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL);
    CREATE TABLE favorites(user_id INTEGER NOT NULL,place INTEGER NOT NULL,PRIMARY KEY(user_id,place));
    INSERT INTO users VALUES(5,'Old','old@t.com','s','h','student');
    INSERT INTO reports(place,type,user_id,status,created_at) VALUES(2,'closed',5,'active',1);
    INSERT INTO favorites VALUES(5,7);`);
  old.close();
  const db = openDb(file);
  assert.strictEqual(db.prepare('SELECT venue_id FROM reports').get().venue_id, 1);
  assert.deepStrictEqual(db.prepare('SELECT venue_id,place FROM favorites').all().map((r) => ({ ...r })), [{ venue_id: 1, place: 7 }]);
  assert.strictEqual(db.prepare('SELECT verified FROM users WHERE id=5').get().verified, 1);
  assert.strictEqual(db.prepare('SELECT COUNT(*) AS n FROM venues').get().n, 1);
  db.close();
});
