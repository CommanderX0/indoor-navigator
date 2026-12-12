process.env.ADMIN_PASSWORD = 'Admin@12345';
process.env.APP_SECRET = 'test-secret';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const openDb = require('../server/db');
const { createApp } = require('../server/app');
const map = require('../public/data/map.json');

async function boot(opts = {}) {
  const db = openDb(':memory:'), sent = [];
  const server = createApp(db, { mailer: { send: async (to, subject, text) => sent.push({ to, subject, text }) }, baseUrl: 'https://example.test', ...opts });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (p, method = 'GET', body, token) => {
    const r = await fetch(base + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json(), headers: r.headers };
  };
  const tokenFrom = (i = sent.length - 1) => sent[i].text.match(/#(?:verify|reset)=([\w-]+)/)[1];
  return { db, sent, server, base, call, tokenFrom };
}
const user = (email) => ({ name: 'Some User', email, password: 'password123', role: 'student', termsAccepted: true });

test('login is locked after repeated failures, then recovers on success path', async () => {
  const { call, server } = await boot();
  await call('register', 'POST', user('lock@t.com'));
  for (let i = 0; i < 5; i++) assert.strictEqual((await call('login', 'POST', { email: 'lock@t.com', password: 'wrong-pass' })).status, 401);
  assert.strictEqual((await call('login', 'POST', { email: 'lock@t.com', password: 'password123' })).status, 429);   // even the right password is refused while locked
  assert.strictEqual((await call('login', 'POST', { email: 'other@t.com', password: 'x' })).status, 401);            // other accounts unaffected
  server.close();
});
test('registration is rate limited per IP', async () => {
  const { call, server } = await boot({ rate: { registerIp: 3 } });
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await call('register', 'POST', user(`r${i}@t.com`))).status);
  assert.deepStrictEqual(codes, [201, 201, 201, 429, 429]);
  server.close();
});
test('email verification gates reporting until the link is used (single use)', async () => {
  const { call, sent, tokenFrom, server } = await boot({ requireVerified: true });
  const reg = await call('register', 'POST', user('v@t.com'));
  assert.ok(reg.body.verifyRequired && reg.body.user.verified === false);
  assert.strictEqual(sent.length, 1);
  assert.strictEqual((await call('reports', 'POST', { place: 0, type: 'closed' }, reg.body.token)).status, 403);
  assert.strictEqual((await call('verify', 'POST', { token: 'nonsense' })).status, 400);
  const tk = tokenFrom();
  assert.strictEqual((await call('verify', 'POST', { token: tk })).status, 200);
  assert.strictEqual((await call('verify', 'POST', { token: tk })).status, 400);                  // already used
  assert.strictEqual((await call('reports', 'POST', { place: 0, type: 'closed' }, reg.body.token)).status, 201);
  server.close();
});
test('password reset: no account enumeration, single-use link, old sessions revoked', async () => {
  const { call, sent, tokenFrom, server } = await boot();
  const reg = await call('register', 'POST', user('p@t.com'));
  const before = sent.length;                                                                     // (registration sent a verification email)
  const unknown = await call('forgot', 'POST', { email: 'nobody@t.com' });
  assert.deepStrictEqual([unknown.status, sent.length], [200, before]);                           // same answer, no email sent
  assert.strictEqual((await call('forgot', 'POST', { email: 'p@t.com' })).status, 200);
  assert.strictEqual(sent.length, before + 1);
  const tk = tokenFrom();
  assert.strictEqual((await call('reset', 'POST', { token: tk, password: 'short' })).status, 400);
  assert.strictEqual((await call('reset', 'POST', { token: tk, password: 'brand-new-pass' })).status, 200);
  assert.strictEqual((await call('reset', 'POST', { token: tk, password: 'another-pass-1' })).status, 400);   // single use
  assert.strictEqual((await call('me', 'GET', undefined, reg.body.token)).status, 401);                       // old session revoked
  assert.strictEqual((await call('login', 'POST', { email: 'p@t.com', password: 'password123' })).status, 401);
  assert.strictEqual((await call('login', 'POST', { email: 'p@t.com', password: 'brand-new-pass' })).status, 200);
  server.close();
});
test('expired reset links are rejected', async () => {
  const { call, db, tokenFrom, server } = await boot();
  await call('register', 'POST', user('e@t.com'));
  await call('forgot', 'POST', { email: 'e@t.com' });
  db.prepare('UPDATE email_tokens SET expires_at=1').run();
  assert.strictEqual((await call('reset', 'POST', { token: tokenFrom(), password: 'brand-new-pass' })).status, 400);
  server.close();
});
test('changing the password revokes old tokens but returns a fresh one', async () => {
  const { call, server } = await boot();
  const t0 = (await call('register', 'POST', user('c@t.com'))).body.token;
  assert.strictEqual((await call('password', 'POST', { current: 'wrong-one', password: 'new-password-1' }, t0)).status, 401);
  const r = await call('password', 'POST', { current: 'password123', password: 'new-password-1' }, t0);
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await call('me', 'GET', undefined, t0)).status, 401);
  assert.strictEqual((await call('me', 'GET', undefined, r.body.token)).status, 200);
  server.close();
});
test('tampered or forged tokens are rejected', async () => {
  const { call, server } = await boot();
  const t0 = (await call('register', 'POST', user('t@t.com'))).body.token;
  const [body, sig] = t0.split('.');
  const forged = Buffer.from(JSON.stringify({ id: 1, tv: 0, exp: Date.now() + 1e6 })).toString('base64url') + '.' + sig;
  assert.strictEqual((await call('me', 'GET', undefined, forged)).status, 401);
  assert.strictEqual((await call('me', 'GET', undefined, body + '.AAAA')).status, 401);
  server.close();
});
test('security headers are set, health check works, HTTPS redirect when forced', async () => {
  const { base, call, server } = await boot();
  const r = await fetch(base + '/');
  assert.ok(r.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
  assert.strictEqual(r.headers.get('x-content-type-options'), 'nosniff');
  assert.strictEqual((await call('health')).body.ok, true);
  const s = await fetch(base + '/', { headers: { 'x-forwarded-proto': 'https' } });
  assert.ok(s.headers.get('strict-transport-security'));
  process.env.FORCE_HTTPS = '1';
  const redirect = await fetch(base + '/x?y=1', { redirect: 'manual', headers: { 'x-forwarded-proto': 'http' } });
  assert.strictEqual(redirect.status, 301);
  assert.ok(redirect.headers.get('location').startsWith('https://'));
  delete process.env.FORCE_HTTPS;
  server.close();
});
test('backups are created and old ones are pruned', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nav-'));
  const file = path.join(dir, 'navigator.db'), db = openDb(file);
  const out = openDb.backup(db, file, 2);
  assert.ok(fs.existsSync(out));
  const bdir = path.join(dir, 'backups');
  for (const n of ['navigator-20200101.db', 'navigator-20200102.db', 'navigator-20200103.db']) fs.writeFileSync(path.join(bdir, n), '');
  openDb.backup(db, file, 2);
  assert.strictEqual(fs.readdirSync(bdir).length, 2);
  const restored = openDb(out);                                            // a backup is a working database
  assert.ok(restored.prepare('SELECT 1 FROM users WHERE role=?').get('admin'));
});
test('first-run admin gets a random password unless ADMIN_PASSWORD is set', () => {
  const saved = process.env.ADMIN_PASSWORD; delete process.env.ADMIN_PASSWORD;
  const log = console.log; let out = ''; console.log = (...a) => { out += a.join(' '); };
  try { openDb(':memory:'); } finally { console.log = log; process.env.ADMIN_PASSWORD = saved; }
  assert.match(out, /password: \S{10,}/);
  assert.ok(!out.includes('Admin@12345'));
});


test('protected backup endpoint streams a SQLite snapshot only with its job token', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'darb-remote-backup-'));
  const file = path.join(dir, 'darb.db'), db = openDb(file);
  const oldToken = process.env.BACKUP_JOB_TOKEN;
  process.env.BACKUP_JOB_TOKEN = 'long-test-backup-token-123456';
  const server = createApp(db, { backup: () => openDb.backup(db, file) });
  await new Promise((resolve) => server.listen(0, resolve));
  const url = `http://localhost:${server.address().port}/api/ops/backup`;
  try {
    assert.strictEqual((await fetch(url)).status, 401);
    assert.strictEqual((await fetch(url, { headers: { Authorization: 'Bearer wrong' } })).status, 401);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${process.env.BACKUP_JOB_TOKEN}` } });
    assert.strictEqual(response.status, 200);
    assert.match(response.headers.get('content-disposition'), /darb-.*\.db/);
    assert.ok((await response.arrayBuffer()).byteLength > 0);
  } finally {
    server.close(); db.close();
    if (oldToken === undefined) delete process.env.BACKUP_JOB_TOKEN; else process.env.BACKUP_JOB_TOKEN = oldToken;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
