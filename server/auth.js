const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/** Signing secret: APP_SECRET, or a random one generated once and kept next to the database. Never a public default. */
function loadSecret() {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('APP_SECRET must be set in production');
  const dir = process.env.DB_FILE ? path.dirname(path.resolve(process.env.DB_FILE)) : path.join(os.homedir(), 'Darb');
  const file = path.join(dir, 'secret.key');
  try { return fs.readFileSync(file, 'utf8').trim(); } catch { /* try legacy location */ }
  if (!process.env.DB_FILE) { try { return fs.readFileSync(path.join(os.homedir(), 'IndoorNavigator', 'secret.key'), 'utf8').trim(); } catch { /* first run */ } }
  const s = crypto.randomBytes(48).toString('hex');
  try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, s, { mode: 0o600 }); } catch { /* read-only FS: secret lives for this run only */ }
  return s;
}
const SECRET = loadSecret();
const b64 = (s) => Buffer.from(s).toString('base64url');
const mac = (body) => crypto.createHmac('sha256', SECRET).update(body).digest('base64url');

function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 32).toString('hex') };
}
function checkPassword(pw, salt, hash) {
  const a = Buffer.from(crypto.scryptSync(pw, salt, 32).toString('hex')), b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function sign(payload) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + 7 * 864e5 }));
  return body + '.' + mac(body);
}
function verifyToken(tok) {
  try {
    const [body, sig] = String(tok).split('.');
    if (!body || !sig) return null;
    const a = Buffer.from(sig), b = Buffer.from(mac(body));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}
module.exports = { hashPassword, checkPassword, sign, verifyToken };
