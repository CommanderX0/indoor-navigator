const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { hashPassword } = require('./auth');

/** Database lives in a fixed folder (not inside the project) so updating/moving the project never loses accounts. */
function resolveFile() {
  if (process.env.DB_FILE) return process.env.DB_FILE;
  const dir = path.join(os.homedir(), 'IndoorNavigator');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'navigator.db');
  if (!fs.existsSync(file)) {   // one-time import of a database created by an older version
    for (const old of [path.resolve('data.db'), path.join(__dirname, '..', 'data.db')]) {
      if (fs.existsSync(old)) { fs.copyFileSync(old, file); console.log('Imported existing accounts from', old); break; }
    }
  }
  return file;
}

/** Venue #1: the bundled sample building (so a fresh install is usable immediately). */
function seedVenue(db) {
  if (db.prepare('SELECT 1 FROM venues').get()) return;
  const dir = path.join(__dirname, '..', 'public', 'data');
  if (!fs.existsSync(path.join(dir, 'map.json'))) return;
  const map = fs.readFileSync(path.join(dir, 'map.json'), 'utf8');
  const spaces = fs.existsSync(path.join(dir, 'spaces.json')) ? fs.readFileSync(path.join(dir, 'spaces.json'), 'utf8') : null;
  db.prepare('INSERT INTO venues(slug,name_ar,name_en,map,spaces,places,published,created_at) VALUES(?,?,?,?,?,?,1,?)')
    .run('demo-faculty', 'مبنى كلية تجريبي', 'Demo faculty building', map, spaces, JSON.parse(map).P.length, Date.now());
  const infoFile = path.join(dir, 'info.json');
  if (fs.existsSync(infoFile)) {
    const vid = db.prepare('SELECT id FROM venues WHERE slug=?').get('demo-faculty').id;
    for (const [pid, i] of Object.entries(JSON.parse(fs.readFileSync(infoFile, 'utf8')))) db.prepare('INSERT INTO place_info(venue_id,pid,desc_ar,desc_en,hours,phone) VALUES(?,?,?,?,?,?)').run(vid, pid, i.d_ar || null, i.d_en || null, i.hours || null, i.phone || null);
  }
}

function openDb(file = resolveFile()) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      salt TEXT NOT NULL, hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student','community','admin')),
      verified INTEGER NOT NULL DEFAULT 0, tv INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0, terms_at INTEGER);
    CREATE TABLE IF NOT EXISTS venues(
      id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name_ar TEXT NOT NULL, name_en TEXT NOT NULL,
      map TEXT NOT NULL, spaces TEXT, plans TEXT, places INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1,
      published INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS venue_admins(
      venue_id INTEGER NOT NULL REFERENCES venues(id), user_id INTEGER NOT NULL REFERENCES users(id),
      PRIMARY KEY(venue_id, user_id));
    CREATE TABLE IF NOT EXISTS reports(
      id INTEGER PRIMARY KEY, venue_id INTEGER NOT NULL DEFAULT 1, place INTEGER NOT NULL, type TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS votes(
      report_id INTEGER NOT NULL REFERENCES reports(id), user_id INTEGER NOT NULL REFERENCES users(id),
      PRIMARY KEY(report_id, user_id));
    CREATE TABLE IF NOT EXISTS favorites(
      user_id INTEGER NOT NULL REFERENCES users(id), venue_id INTEGER NOT NULL DEFAULT 1, place INTEGER NOT NULL,
      PRIMARY KEY(user_id, venue_id, place));
    CREATE TABLE IF NOT EXISTS place_info(
      venue_id INTEGER NOT NULL, pid TEXT NOT NULL, desc_ar TEXT, desc_en TEXT, hours TEXT, phone TEXT,
      PRIMARY KEY(venue_id, pid));
    CREATE TABLE IF NOT EXISTS events(   -- anonymous usage counters: no user, no IP, no timestamps finer than a day
      venue_id INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(venue_id, day, kind, key));
    CREATE TABLE IF NOT EXISTS audit(
      id INTEGER PRIMARY KEY, at INTEGER NOT NULL, actor_id INTEGER, venue_id INTEGER,
      action TEXT NOT NULL, target TEXT, detail TEXT);
    CREATE TABLE IF NOT EXISTS email_tokens(
      id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), kind TEXT NOT NULL,
      hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);`);
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
  if (!cols('reports').includes('expires_at')) db.exec('ALTER TABLE reports ADD COLUMN expires_at INTEGER');
  // accounts created by older versions are treated as already verified, so nobody gets locked out
  if (!cols('users').includes('verified')) db.exec('ALTER TABLE users ADD COLUMN verified INTEGER NOT NULL DEFAULT 1');
  if (!cols('venues').includes('plans')) db.exec('ALTER TABLE venues ADD COLUMN plans TEXT');
  if (!cols('reports').includes('venue_id')) db.exec('ALTER TABLE reports ADD COLUMN venue_id INTEGER NOT NULL DEFAULT 1');
  if (!cols('favorites').includes('venue_id')) {   // pre-multi-venue favourites belong to venue 1
    db.exec(`ALTER TABLE favorites RENAME TO favorites_old;
      CREATE TABLE favorites(user_id INTEGER NOT NULL REFERENCES users(id), venue_id INTEGER NOT NULL DEFAULT 1, place INTEGER NOT NULL, PRIMARY KEY(user_id, venue_id, place));
      INSERT INTO favorites(user_id,venue_id,place) SELECT user_id,1,place FROM favorites_old; DROP TABLE favorites_old;`);
  }
  seedVenue(db);
  if (!cols('users').includes('terms_at')) db.exec('ALTER TABLE users ADD COLUMN terms_at INTEGER');
  db.prepare('DELETE FROM events WHERE day < ?').run(new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10));   // keep ~13 months
  if (!cols('users').includes('blocked')) db.exec('ALTER TABLE users ADD COLUMN blocked INTEGER NOT NULL DEFAULT 0');
  if (!cols('users').includes('tv')) db.exec('ALTER TABLE users ADD COLUMN tv INTEGER NOT NULL DEFAULT 0');

  if (!db.prepare('SELECT 1 FROM users WHERE role=?').get('admin')) {
    const email = (process.env.ADMIN_EMAIL || 'admin@navigator.local').toLowerCase();
    const generated = !process.env.ADMIN_PASSWORD;
    const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
    const { salt, hash } = hashPassword(password);
    db.prepare('INSERT INTO users(name,email,salt,hash,role,verified) VALUES(?,?,?,?,?,1)').run('Admin', email, salt, hash, 'admin');
    if (generated) console.log(`\n=== Admin account created ===\n  email:    ${email}\n  password: ${password}\n  (shown only once - save it, then change it)\n`);
  }
  return db;
}

/** Consistent snapshot into <db folder>/backups, keeping the newest `keep` files. */
function backup(db, file, keep = Number(process.env.BACKUP_KEEP) || 7) {
  if (file === ':memory:') return null;
  const dir = path.join(path.dirname(path.resolve(file)), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 13);   // YYYYMMDDHH
  const dest = path.join(dir, `navigator-${stamp}.db`);
  if (fs.existsSync(dest)) fs.rmSync(dest);
  db.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`);
  fs.readdirSync(dir).filter((f) => /^navigator-\d+\.db$/.test(f)).sort().slice(0, -keep).forEach((f) => fs.rmSync(path.join(dir, f)));
  return dest;
}
openDb.resolveFile = resolveFile;
openDb.backup = backup;
module.exports = openDb;
