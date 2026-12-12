const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const auth = require('./auth');
const { createLimiter } = require('./limiter');
const mailers = require('./mailer');
const mapcheck = require('./mapcheck');

const TYPES = ['maint', 'elev', 'closed', 'crowd'];
const STATUSES = ['pending', 'active', 'resolved', 'rejected'];
const TTL = (Number(process.env.REPORT_TTL_HOURS) || 24) * 3600e3;   // active reports expire automatically
const VOTES_TO_ACTIVATE = 3;                                           // community confirmations needed
const HOUR = 3600e3, WINDOW = 15 * 60e3;
const PUB = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; manifest-src 'self'; worker-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const fail = (status, code) => { throw Object.assign(new Error(code), { status, code }); };

function readBody(req, limit = 1e5) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > limit) { reject(Object.assign(new Error('too_large'), { status: 413, code: 'invalid_input' })); req.destroy(); } });
    req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch { reject(Object.assign(new Error('bad_json'), { status: 400, code: 'invalid_input' })); } });
  });
}

/**
 * opts: { mailer, requireVerified, baseUrl, rate }
 *  - mailer: { send(to, subject, text) } (default: Resend via env, or console in development)
 *  - requireVerified: block reporting/voting until the email is confirmed (default: only when a real mailer exists)
 */
function createApp(db, opts = {}) {
  const real = opts.mailer ?? mailers.fromEnv();
  const mail = real || (process.env.NODE_ENV !== 'production' ? mailers.consoleMailer : null);
  const requireVerified = opts.requireVerified ?? !!real;
  const createBackup = opts.backup || null;
  const baseUrl = (opts.baseUrl || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
  const R = { loginEmail: 5, loginIp: 30, registerIp: 10, mailIp: 10, mailEmail: 3, ...opts.rate };
  const limiter = createLimiter();
  const trustProxy = process.env.TRUST_PROXY === '1';
  const ipOf = (req) => (trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress;

  const managesOf = (id) => db.prepare('SELECT venue_id FROM venue_admins WHERE user_id=?').all(id).map((r) => r.venue_id);
  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, verified: !!u.verified, manages: managesOf(u.id) });
  /** Who did what: kept for building admins (their building) and the super admin (everything). */
  const log = (actor, action, { venue = null, target = null, detail = null } = {}) =>
    db.prepare('INSERT INTO audit(at,actor_id,venue_id,action,target,detail) VALUES(?,?,?,?,?,?)').run(Date.now(), actor?.id ?? null, venue, action, target, detail === null ? null : String(detail));
  const isMgr = (me, vid) => !!me && (me.role === 'admin' || me.manages.has(vid));
  /** Resolve ?venue= / body.venue (default: first published venue). Unpublished venues are visible to their managers only. */
  function venueRow(me, raw) {
    const id = Number(raw ?? db.prepare('SELECT MIN(id) AS id FROM venues WHERE published=1').get().id);
    const row = Number.isInteger(id) && db.prepare('SELECT id,slug,name_ar,name_en,places,version,published FROM venues WHERE id=?').get(id);
    if (!row || (!row.published && !isMgr(me, row.id))) fail(404, 'not_found');
    return row;
  }

  async function sendLink(user, kind) {
    if (!mail) return;
    const raw = crypto.randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO email_tokens(user_id,kind,hash,expires_at) VALUES(?,?,?,?)').run(user.id, kind, sha(raw), Date.now() + (kind === 'reset' ? HOUR : 24 * HOUR));
    const link = `${baseUrl}/#${kind}=${raw}`;
    const v = kind === 'verify';
    try {
      await mail.send(user.email, v ? 'Confirm your email / تأكيد البريد الإلكتروني' : 'Reset your password / استعادة كلمة المرور',
        `${v ? 'Confirm your email:' : 'Reset your password (valid for 1 hour):'}\n${link}\n\n${v ? 'أكّد بريدك الإلكتروني:' : 'استعادة كلمة المرور (صالح لساعة):'}\n${link}\n`);
    } catch (e) { console.error('mail failed:', e.message); }
  }
  function consume(raw, kind) {
    const row = db.prepare('SELECT * FROM email_tokens WHERE hash=? AND kind=? AND used=0 AND expires_at>?').get(sha(String(raw || '')), kind, Date.now());
    if (!row) fail(400, 'invalid_token');
    db.prepare('UPDATE email_tokens SET used=1 WHERE id=?').run(row.id);
    return row.user_id;
  }

  const listReports = (me, venueId) => {
    db.prepare("UPDATE reports SET status='resolved' WHERE status='active' AND expires_at IS NOT NULL AND expires_at < ?").run(Date.now());
    const rows = db.prepare(`SELECT r.id,r.place,r.type,r.status,r.created_at,r.expires_at,r.user_id,u.name AS user,
      (SELECT COUNT(*) FROM votes v WHERE v.report_id=r.id) AS votes,
      EXISTS(SELECT 1 FROM votes v WHERE v.report_id=r.id AND v.user_id=?) AS voted
      FROM reports r JOIN users u ON u.id=r.user_id WHERE r.venue_id=? ORDER BY r.id DESC`).all(me?.id || 0, venueId);
    return rows.filter((r) => isMgr(me, venueId) || r.status === 'active' || (me && (r.user_id === me.id || r.status === 'pending')))
      .map(({ user_id, voted, ...r }) => ({ ...r, voted: !!voted, mine: !!me && user_id === me.id }));
  };

  async function handle(req, res, u) {
    const ip = ipOf(req);
    let me = auth.verifyToken((req.headers.authorization || '').slice(7));
    if (me) {   // role / password-version always come from the database, so password changes revoke old sessions
      const row = db.prepare('SELECT id,role,tv,verified,blocked FROM users WHERE id=?').get(me.id);
      me = row && !row.blocked && row.tv === me.tv ? { id: row.id, role: row.role, verified: !!row.verified, manages: new Set(managesOf(row.id)) } : null;
    }
    const { method } = req, p = u.pathname;
    const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
    const body = method === 'GET' ? {} : await readBody(req, method === 'PUT' && /\/map$/.test(p) ? 15e6 : 1e5);   // map uploads (with floor-plan images) may be large
    const str = (v, min, max) => (typeof v === 'string' && v.trim().length >= min && v.length <= max ? v.trim() : fail(400, 'invalid_input'));
    const needUser = () => { if (!me) fail(401, 'unauthorized'); };
    const needVerified = () => { needUser(); if (requireVerified && !me.verified && me.role !== 'admin') fail(403, 'email_not_verified'); };

    if (method === 'GET' && p === '/api/health') { db.prepare('SELECT 1').get(); return send(200, { ok: true, demoMode: process.env.DEMO_MODE === '1' }); }
    if (method === 'GET' && p === '/api/ops/backup') {
      const expected = process.env.BACKUP_JOB_TOKEN || '', supplied = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const a = Buffer.from(expected), b = Buffer.from(supplied);
      if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) fail(401, 'unauthorized');
      if (!createBackup) fail(503, 'backup_unavailable');
      const file = createBackup();
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename=\"${path.basename(file)}\"`, 'Cache-Control': 'no-store' });
      return fs.createReadStream(file).pipe(res);
    }

    if (method === 'POST' && p === '/api/register') {
      if (process.env.DEMO_MODE === '1') fail(403, 'demo_mode');
      if (!limiter.hit('reg:' + ip, R.registerIp, HOUR)) fail(429, 'too_many_requests');
      const name = str(body.name, 2, 60), email = str(body.email, 5, 120).toLowerCase(), pw = str(body.password, 8, 100);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !['student', 'community'].includes(body.role)) fail(400, 'invalid_input');
      if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) fail(409, 'email_taken');
      const { salt, hash } = auth.hashPassword(pw);
      if (body.termsAccepted !== true) fail(400, 'terms_required');
      const verified = requireVerified ? 0 : 1;
      const id = Number(db.prepare('INSERT INTO users(name,email,salt,hash,role,verified,terms_accepted_at) VALUES(?,?,?,?,?,?,?)').run(name, email, salt, hash, body.role, verified, Date.now()).lastInsertRowid);
      const user = publicUser({ id, name, email, role: body.role, verified });
      if (requireVerified) await sendLink(user, 'verify');
      return send(201, { token: auth.sign({ id, tv: 0 }), user, verifyRequired: requireVerified });
    }
    if (method === 'POST' && p === '/api/login') {
      if (process.env.DEMO_MODE === '1') fail(403, 'demo_mode');
      const email = String(body.email || '').toLowerCase().trim(), ek = 'login:' + email, ik = 'loginip:' + ip;
      if (limiter.count(ek, WINDOW) >= R.loginEmail || limiter.count(ik, WINDOW) >= R.loginIp) fail(429, 'too_many_requests');
      const row = db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (!row || !auth.checkPassword(String(body.password || ''), row.salt, row.hash)) {
        limiter.hit(ek, R.loginEmail + 1, WINDOW); limiter.hit(ik, R.loginIp + 1, WINDOW);
        fail(401, 'invalid_credentials');
      }
      limiter.clear(ek);
      if (row.blocked) fail(403, 'account_blocked');
      return send(200, { token: auth.sign({ id: row.id, tv: row.tv }), user: publicUser(row) });
    }
    if (method === 'GET' && p === '/api/me') {
      needUser();
      return send(200, { user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(me.id)) });
    }

    // ----- account data portability and deletion (password re-confirmation required)
    if (method === 'GET' && p === '/api/account/export') {
      needUser();
      const user = db.prepare('SELECT id,name,email,role,verified,terms_accepted_at FROM users WHERE id=?').get(me.id);
      const reports = db.prepare('SELECT id,venue_id,place,type,status,created_at,expires_at FROM reports WHERE user_id=? ORDER BY id').all(me.id);
      const votes = db.prepare('SELECT report_id FROM votes WHERE user_id=? ORDER BY report_id').all(me.id).map((r) => r.report_id);
      const favorites = db.prepare('SELECT venue_id,place FROM favorites WHERE user_id=? ORDER BY venue_id,place').all(me.id);
      const manages = db.prepare('SELECT venue_id FROM venue_admins WHERE user_id=? ORDER BY venue_id').all(me.id).map((r) => r.venue_id);
      const email = db.prepare('SELECT lower(email) AS email FROM users WHERE id=?').get(me.id).email;
      const audit = db.prepare("SELECT at,action,venue_id,target,detail FROM audit WHERE actor_id=? OR lower(COALESCE(target,''))=? OR instr(lower(COALESCE(detail,'')),?)>0 ORDER BY at").all(me.id, email, email);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="darb-my-data.json"', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ exportedAt: new Date().toISOString(), account: user, reports, votes, favorites, managedVenues: manages, administrativeActivity: audit }, null, 2));
    }
    if (method === 'POST' && p === '/api/account/delete') {
      needUser();
      const row = db.prepare('SELECT id,email,salt,hash,role FROM users WHERE id=?').get(me.id);
      if (!row || !auth.checkPassword(String(body.password || ''), row.salt, row.hash)) fail(401, 'invalid_credentials');
      if (row.role === 'admin' && db.prepare("SELECT COUNT(*) AS n FROM users WHERE role='admin' AND blocked=0 AND id<>?").get(me.id).n === 0) fail(400, 'last_admin');
      db.exec('BEGIN');
      try {
        db.prepare('DELETE FROM votes WHERE user_id=? OR report_id IN (SELECT id FROM reports WHERE user_id=?)').run(me.id, me.id);
        db.prepare('DELETE FROM reports WHERE user_id=?').run(me.id);
        db.prepare('DELETE FROM favorites WHERE user_id=?').run(me.id);
        db.prepare('DELETE FROM venue_admins WHERE user_id=?').run(me.id);
        db.prepare('DELETE FROM email_tokens WHERE user_id=?').run(me.id);
        db.prepare("DELETE FROM audit WHERE actor_id=? OR lower(COALESCE(target,''))=? OR instr(lower(COALESCE(detail,'')),?)>0").run(me.id, row.email.toLowerCase(), row.email.toLowerCase());
        db.prepare('DELETE FROM users WHERE id=?').run(me.id);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return send(200, { ok: true });
    }

    // ----- email verification, password reset, password change
    if (method === 'POST' && p === '/api/verify') {
      db.prepare('UPDATE users SET verified=1 WHERE id=?').run(consume(body.token, 'verify'));
      return send(200, { ok: true });
    }
    if (method === 'POST' && p === '/api/resend') {
      needUser();
      const row = db.prepare('SELECT * FROM users WHERE id=?').get(me.id);
      if (!row.verified) {
        if (!limiter.hit('mailip:' + ip, R.mailIp, HOUR) || !limiter.hit('mail:' + row.email, R.mailEmail, HOUR)) fail(429, 'too_many_requests');
        await sendLink(row, 'verify');
      }
      return send(200, { ok: true });
    }
    if (method === 'POST' && p === '/api/forgot') {
      const email = String(body.email || '').toLowerCase().trim();
      if (!limiter.hit('mailip:' + ip, R.mailIp, HOUR) || !limiter.hit('mail:' + email, R.mailEmail, HOUR)) fail(429, 'too_many_requests');
      const row = db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (row) await sendLink(row, 'reset');
      return send(200, { ok: true });     // same answer whether or not the account exists
    }
    if (method === 'POST' && p === '/api/reset') {
      const pw = str(body.password, 8, 100), uid = consume(body.token, 'reset'), { salt, hash } = auth.hashPassword(pw);
      db.prepare('UPDATE users SET salt=?, hash=?, tv=tv+1, verified=1 WHERE id=?').run(salt, hash, uid);   // also signs out every old session
      return send(200, { ok: true });
    }
    if (method === 'POST' && p === '/api/password') {
      needUser();
      const row = db.prepare('SELECT * FROM users WHERE id=?').get(me.id), pw = str(body.password, 8, 100);
      if (!auth.checkPassword(String(body.current || ''), row.salt, row.hash)) fail(401, 'invalid_credentials');
      const { salt, hash } = auth.hashPassword(pw);
      db.prepare('UPDATE users SET salt=?, hash=?, tv=tv+1 WHERE id=?').run(salt, hash, me.id);
      return send(200, { token: auth.sign({ id: me.id, tv: row.tv + 1 }) });
    }

    // ----- reports
    if (method === 'GET' && p === '/api/reports') return send(200, { reports: listReports(me, venueRow(me, u.searchParams.get('venue') ?? undefined).id) });
    if (method === 'POST' && p === '/api/reports') {
      needVerified();
      const vr = venueRow(me, body.venue);
      if (!Number.isInteger(body.place) || body.place < 0 || body.place >= vr.places || !TYPES.includes(body.type)) fail(400, 'invalid_input');
      if (db.prepare("SELECT 1 FROM reports WHERE venue_id=? AND place=? AND type=? AND status IN ('pending','active')").get(vr.id, body.place, body.type)) fail(409, 'duplicate');
      const status = isMgr(me, vr.id) ? 'active' : 'pending';
      const id = Number(db.prepare('INSERT INTO reports(venue_id,place,type,user_id,status,created_at,expires_at) VALUES(?,?,?,?,?,?,?)').run(vr.id, body.place, body.type, me.id, status, Date.now(), status === 'active' ? Date.now() + TTL : null).lastInsertRowid);
      return send(201, { id, status });
    }
    if (method === 'GET' && p === '/api/favorites') {
      needUser();
      const vr = venueRow(me, u.searchParams.get('venue') ?? undefined);
      return send(200, { favorites: db.prepare('SELECT place FROM favorites WHERE user_id=? AND venue_id=? ORDER BY place').all(me.id, vr.id).map((r) => r.place) });
    }
    const f = p.match(/^\/api\/favorites\/(\d+)$/);
    if (f && (method === 'PUT' || method === 'DELETE')) {
      needUser();
      const place = Number(f[1]), vr = venueRow(me, u.searchParams.get('venue') ?? undefined);
      if (place >= vr.places) fail(400, 'invalid_input');
      if (method === 'PUT') db.prepare('INSERT OR IGNORE INTO favorites(user_id,venue_id,place) VALUES(?,?,?)').run(me.id, vr.id, place);
      else db.prepare('DELETE FROM favorites WHERE user_id=? AND venue_id=? AND place=?').run(me.id, vr.id, place);
      return send(200, { ok: true });
    }
    const v = p.match(/^\/api\/reports\/(\d+)\/vote$/);
    if (method === 'POST' && v) {
      needVerified();
      const rep = db.prepare('SELECT * FROM reports WHERE id=?').get(Number(v[1]));
      if (!rep || !['pending', 'active'].includes(rep.status)) fail(404, 'not_found');
      venueRow(me, rep.venue_id);
      if (rep.user_id === me.id) fail(403, 'forbidden');
      db.prepare('INSERT OR IGNORE INTO votes(report_id,user_id) VALUES(?,?)').run(rep.id, me.id);
      const votes = db.prepare('SELECT COUNT(*) AS n FROM votes WHERE report_id=?').get(rep.id).n;
      let status = rep.status;
      if (status === 'pending' && votes >= VOTES_TO_ACTIVATE) {
        status = 'active';
        db.prepare("UPDATE reports SET status='active', expires_at=? WHERE id=?").run(Date.now() + TTL, rep.id);
      }
      return send(200, { votes, status });
    }
    if (method === 'GET' && p === '/api/stats') {
      needUser();
      const vr = venueRow(me, u.searchParams.get('venue') ?? undefined);
      if (!isMgr(me, vr.id)) fail(403, 'forbidden');
      listReports(me, vr.id);   // runs expiry first
      const group = (sql) => Object.fromEntries(db.prepare(sql).all(vr.id).map((r) => [r.k, r.n]));
      return send(200, {
        users: me.role === 'admin' ? Object.fromEntries(db.prepare('SELECT role AS k, COUNT(*) AS n FROM users GROUP BY role').all().map((r) => [r.k, r.n])) : null,
        status: group('SELECT status AS k, COUNT(*) AS n FROM reports WHERE venue_id=? GROUP BY status'),
        types: group('SELECT type AS k, COUNT(*) AS n FROM reports WHERE venue_id=? GROUP BY type'),
        topPlaces: db.prepare('SELECT place, COUNT(*) AS n FROM reports WHERE venue_id=? GROUP BY place ORDER BY n DESC, place LIMIT 5').all(vr.id),
      });
    }
    // ----- venues (buildings)
    if (method === 'GET' && p === '/api/venues') {
      const rows = db.prepare('SELECT id,slug,name_ar,name_en,places,published FROM venues ORDER BY id').all();
      return send(200, { venues: rows.filter((r) => r.published || isMgr(me, r.id)).map((r) => ({ ...r, published: !!r.published })) });
    }
    if (method === 'POST' && p === '/api/venues') {
      needUser();
      if (me.role !== 'admin') fail(403, 'forbidden');
      const slug = str(body.slug, 2, 40).toLowerCase(), name_ar = str(body.name_ar, 1, 80), name_en = str(body.name_en, 1, 80);
      if (!/^[a-z0-9-]+$/.test(slug)) fail(400, 'invalid_input');
      if (db.prepare('SELECT 1 FROM venues WHERE slug=?').get(slug)) fail(409, 'slug_taken');
      const empty = JSON.stringify({ floors: [], N: [], E: [], P: [], W: 100, H: 100 });
      const id = Number(db.prepare('INSERT INTO venues(slug,name_ar,name_en,map,places,published,created_at) VALUES(?,?,?,?,0,0,?)').run(slug, name_ar, name_en, empty, Date.now()).lastInsertRowid);
      log(me, 'venue_create', { venue: id, target: slug });
      return send(201, { id });
    }
    const vm = p.match(/^\/api\/venues\/(\d+)\/(map|admins|plan)(?:\/(\d+))?$/);
    const sendPlan = (vr, f) => {
      const row = db.prepare('SELECT plans FROM venues WHERE id=?').get(vr.id), data = (row.plans ? JSON.parse(row.plans) : {})[f];
      if (!data) fail(404, 'not_found');
      const etag = `W/"plan-${vr.id}-${vr.version}-${f}"`;
      res.setHeader('ETag', etag); res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
      if (req.headers['if-none-match'] === etag) { res.writeHead(304); return res.end(); }
      const [, type, b64] = data.match(/^data:(image\/\w+);base64,(.*)$/);
      res.writeHead(200, { 'Content-Type': type }); return res.end(Buffer.from(b64, 'base64'));
    };
    if (method === 'GET' && vm && vm[2] === 'map') {
      const vr = venueRow(me, vm[1]), etag = `W/"${vr.id}-${vr.version}"`;
      res.setHeader('Cache-Control', 'no-cache'); res.setHeader('ETag', etag);
      if (req.headers['if-none-match'] === etag) { res.writeHead(304); return res.end(); }
      const row = db.prepare('SELECT map, spaces, plans FROM venues WHERE id=?').get(vr.id);
      const floorsWithPlan = Object.keys(row.plans ? JSON.parse(row.plans) : {}).map(Number);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(`{"map":${row.map},"spaces":${row.spaces || 'null'},"plans":${JSON.stringify(floorsWithPlan)},"version":${vr.version}}`);
    }
    if (method === 'GET' && vm && vm[2] === 'plan') {
      const vr = venueRow(me, vm[1]), f = String(Number(vm[3] ?? 0));
      return sendPlan(vr, f);
    }
    if (method === 'PUT' && vm && vm[2] === 'map') {
      needUser(); const vr = venueRow(me, vm[1]);
      if (!isMgr(me, vr.id)) fail(403, 'forbidden');
      const map = mapcheck.validateMap(body.map), F = map.floors.length;
      const spaces = mapcheck.validateSpaces(body.spaces, F), incoming = mapcheck.validatePlans(body.plans, F);
      const stored = db.prepare('SELECT plans FROM venues WHERE id=?').get(vr.id).plans;
      let plans = stored ? JSON.parse(stored) : {};
      for (const [k, v] of Object.entries(incoming)) { if (v === null) delete plans[k]; else plans[k] = v; }
      plans = Object.fromEntries(Object.entries(plans).filter(([k]) => Number(k) < F));
      const count = map.P.length;
      const remap = body.remap;
      if (remap !== undefined && (!remap || typeof remap !== 'object' || Array.isArray(remap) || !Object.entries(remap).every(([k, v]) => /^\d+$/.test(k) && (v === null || (Number.isInteger(v) && v >= 0 && v < count))))) fail(400, 'invalid_map');
      const target = (old) => (remap ? (remap[String(old)] ?? null) : (old < count ? old : null));   // where does an old place index end up?
      db.exec('BEGIN');
      try {
        for (const r of db.prepare('SELECT id,place FROM reports WHERE venue_id=?').all(vr.id)) {
          const np = target(r.place);
          if (np === null) { db.prepare('DELETE FROM votes WHERE report_id=?').run(r.id); db.prepare('DELETE FROM reports WHERE id=?').run(r.id); }
          else if (np !== r.place) db.prepare('UPDATE reports SET place=? WHERE id=?').run(np, r.id);
        }
        const favs = db.prepare('SELECT user_id,place FROM favorites WHERE venue_id=?').all(vr.id);
        db.prepare('DELETE FROM favorites WHERE venue_id=?').run(vr.id);
        favs.forEach((f) => { const np = target(f.place); if (np !== null) db.prepare('INSERT OR IGNORE INTO favorites(user_id,venue_id,place) VALUES(?,?,?)').run(f.user_id, vr.id, np); });
        const ok = count > 0 && mapcheck.disconnected(map).length === 0;
        db.prepare('UPDATE venues SET map=?, spaces=?, plans=?, places=?, version=version+1, published=CASE WHEN ? THEN published ELSE 0 END WHERE id=?')
          .run(JSON.stringify(map), spaces ? JSON.stringify(spaces) : null, Object.keys(plans).length ? JSON.stringify(plans) : null, count, ok ? 1 : 0, vr.id);
        log(me, 'map_save', { venue: vr.id, detail: count + ' places' });
        if (vr.published && !ok) log(me, 'venue_unpublish', { venue: vr.id, detail: 'auto' });
        db.exec('COMMIT');
        return send(200, { ok: true, places: count, version: vr.version + 1, unpublished: !!vr.published && !ok });
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    }
    if (method === 'GET' && vm && vm[2] === 'admins') {
      needUser(); const vr = venueRow(me, vm[1]);
      if (!isMgr(me, vr.id)) fail(403, 'forbidden');
      return send(200, { admins: db.prepare('SELECT u.id,u.name,u.email FROM venue_admins a JOIN users u ON u.id=a.user_id WHERE a.venue_id=?').all(vr.id) });
    }
    if (method === 'POST' && vm && vm[2] === 'admins') {
      needUser(); if (me.role !== 'admin') fail(403, 'forbidden');
      const vr = venueRow(me, vm[1]), target = db.prepare('SELECT id FROM users WHERE email=?').get(str(body.email, 3, 120).toLowerCase());
      if (!target) fail(404, 'user_not_found');
      db.prepare('INSERT OR IGNORE INTO venue_admins(venue_id,user_id) VALUES(?,?)').run(vr.id, target.id);
      log(me, 'admin_add', { venue: vr.id, target: String(body.email).toLowerCase().trim() });
      return send(200, { ok: true });
    }
    const va = p.match(/^\/api\/venues\/(\d+)\/admins\/(\d+)$/);
    if (method === 'DELETE' && va) {
      needUser(); if (me.role !== 'admin') fail(403, 'forbidden');
      db.prepare('DELETE FROM venue_admins WHERE venue_id=? AND user_id=?').run(Number(va[1]), Number(va[2]));
      log(me, 'admin_remove', { venue: Number(va[1]), target: 'user #' + va[2] });
      return send(200, { ok: true });
    }
    const vp = p.match(/^\/api\/venues\/(\d+)$/);
    if (method === 'PATCH' && vp) {
      needUser(); const vr = venueRow(me, vp[1]);
      if (!isMgr(me, vr.id)) fail(403, 'forbidden');
      if (body.name_ar !== undefined || body.name_en !== undefined) log(me, 'venue_rename', { venue: vr.id });
      if (body.name_ar !== undefined) db.prepare('UPDATE venues SET name_ar=? WHERE id=?').run(str(body.name_ar, 1, 80), vr.id);
      if (body.name_en !== undefined) db.prepare('UPDATE venues SET name_en=? WHERE id=?').run(str(body.name_en, 1, 80), vr.id);
      if (body.published !== undefined) {
        if (typeof body.published !== 'boolean' || (body.published && vr.places === 0)) fail(400, 'invalid_input');   // an empty venue cannot go live
        if (body.published && mapcheck.disconnected(JSON.parse(db.prepare('SELECT map FROM venues WHERE id=?').get(vr.id).map)).length) fail(400, 'not_connected');
        db.prepare('UPDATE venues SET published=? WHERE id=?').run(body.published ? 1 : 0, vr.id);
        log(me, body.published ? 'venue_publish' : 'venue_unpublish', { venue: vr.id });
      }
      return send(200, { ok: true });
    }
    // ----- user management and activity log
    if (method === 'GET' && p === '/api/users') {
      needUser(); if (me.role !== 'admin') fail(403, 'forbidden');
      const q = '%' + String(u.searchParams.get('q') || '').replace(/[\\%_]/g, (c) => '\\' + c) + '%';
      const limit = Math.min(100, Number(u.searchParams.get('limit')) || 50), offset = Math.max(0, Number(u.searchParams.get('offset')) || 0);
      const where = "WHERE (u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')";
      return send(200, {
        total: db.prepare(`SELECT COUNT(*) AS n FROM users u ${where}`).get(q, q).n,
        users: db.prepare(`SELECT u.id,u.name,u.email,u.role,u.verified,u.blocked,(SELECT COUNT(*) FROM reports r WHERE r.user_id=u.id) AS reports FROM users u ${where} ORDER BY u.id DESC LIMIT ? OFFSET ?`).all(q, q, limit, offset)
          .map((r) => ({ ...r, verified: !!r.verified, blocked: !!r.blocked })),
      });
    }
    const um = p.match(/^\/api\/users\/(\d+)$/);
    if (method === 'PATCH' && um) {
      needUser(); if (me.role !== 'admin') fail(403, 'forbidden');
      const id = Number(um[1]), target = db.prepare('SELECT id,role,blocked,email FROM users WHERE id=?').get(id);
      if (!target) fail(404, 'not_found');
      if (id === me.id) fail(403, 'forbidden');                       // nobody changes their own role or blocks themselves
      if (body.blocked !== undefined && typeof body.blocked !== 'boolean') fail(400, 'invalid_input');
      if (body.role !== undefined && !['student', 'community', 'admin'].includes(body.role)) fail(400, 'invalid_input');
      const losesAdmin = target.role === 'admin' && !target.blocked && (body.blocked === true || (body.role !== undefined && body.role !== 'admin'));
      if (losesAdmin && db.prepare("SELECT COUNT(*) AS n FROM users WHERE role='admin' AND blocked=0 AND id<>?").get(id).n === 0) fail(400, 'last_admin');
      if (body.blocked !== undefined) { db.prepare('UPDATE users SET blocked=? WHERE id=?').run(body.blocked ? 1 : 0, id); log(me, body.blocked ? 'user_block' : 'user_unblock', { target: target.email }); }
      if (body.role !== undefined) { db.prepare('UPDATE users SET role=? WHERE id=?').run(body.role, id); log(me, 'user_role', { target: target.email, detail: body.role }); }
      return send(200, { ok: true });
    }
    if (method === 'GET' && p === '/api/audit') {
      needUser();
      const vq = u.searchParams.get('venue'), limit = Math.min(100, Number(u.searchParams.get('limit')) || 50);
      let rows;
      const cols = 'SELECT a.id,a.at,a.action,a.venue_id,a.target,a.detail,u.name AS actor FROM audit a LEFT JOIN users u ON u.id=a.actor_id';
      if (vq !== null) { const vr = venueRow(me, vq); if (!isMgr(me, vr.id)) fail(403, 'forbidden'); rows = db.prepare(`${cols} WHERE a.venue_id=? ORDER BY a.id DESC LIMIT ?`).all(vr.id, limit); }
      else { if (me.role !== 'admin') fail(403, 'forbidden'); rows = db.prepare(`${cols} ORDER BY a.id DESC LIMIT ?`).all(limit); }
      return send(200, { entries: rows });
    }
    const m = p.match(/^\/api\/reports\/(\d+)$/);
    if (method === 'PATCH' && m) {
      needUser();
      const target = db.prepare('SELECT venue_id FROM reports WHERE id=?').get(Number(m[1]));
      if (!target) fail(404, 'not_found');
      if (!isMgr(me, target.venue_id)) fail(403, 'forbidden');
      if (!STATUSES.includes(body.status)) fail(400, 'invalid_input');
      const r = db.prepare('UPDATE reports SET status=?, expires_at=? WHERE id=?').run(body.status, body.status === 'active' ? Date.now() + TTL : null, Number(m[1]));
      if (!r.changes) fail(404, 'not_found');
      log(me, 'report_status', { venue: target.venue_id, target: '#' + m[1], detail: body.status });
      return send(200, { ok: true });
    }
    fail(404, 'not_found');
  }

  return http.createServer(async (req, res) => {
    const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
    if (process.env.FORCE_HTTPS === '1' && !secure && req.headers.host) { res.writeHead(301, { Location: `https://${req.headers.host}${req.url}` }); return res.end(); }
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    try {
      const u = new URL(req.url, 'http://localhost');
      if (u.pathname.startsWith('/api/')) { res.setHeader('Cache-Control', 'no-store'); return await handle(req, res, u); }
      const rel = path.normalize(decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
      const file = path.join(PUB, rel);
      if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', ...(rel === path.sep + 'sw.js' ? { 'Cache-Control': 'no-cache' } : {}) });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) {
        const record = { level: 'error', app: 'darb', status, code: e.code || 'server_error', path: (() => { try { return new URL(req.url, 'http://localhost').pathname; } catch { return '/'; } })(), at: new Date().toISOString() };
        console.error(JSON.stringify(record));
        if (process.env.ERROR_WEBHOOK_URL) fetch(process.env.ERROR_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `[Darb] ${record.status} ${record.code} at ${record.path} (${record.at})` }), signal: AbortSignal.timeout(4000) }).catch(() => {});
      }
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.code || 'server_error' }));
    }
  });
}
module.exports = { createApp };
