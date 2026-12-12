// Import the one-floor Bibliotheca Alexandrina E-level schematic pilot into the local Darb database.
// The schematic is based on the Library's public directory, but its route geometry is NOT field-surveyed.
const fs = require('node:fs');
const path = require('node:path');
const openDb = require('../server/db');
const mapcheck = require('../server/mapcheck');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'bibalex-e-pilot.json'), 'utf8'));
const map = mapcheck.validateMap(data.map);
const spaces = mapcheck.validateSpaces(data.spaces, map.floors.length);
const disconnected = mapcheck.disconnected(map);
if (disconnected.length) throw new Error(`Pilot map contains disconnected destinations: ${disconnected.join(', ')}`);

const file = openDb.resolveFile();
const db = openDb(file);
const slug = 'bibalex-e-pilot';
const existing = db.prepare('SELECT id FROM venues WHERE slug=?').get(slug);
const nameAr = 'مكتبة الإسكندرية — المستوى E (رسم تخطيطي مستند إلى الدليل الرسمي)';
const nameEn = 'Bibliotheca Alexandrina — E Level (Official-guide schematic redraw)';
const values = [nameAr, nameEn, JSON.stringify(map), JSON.stringify(spaces), map.P.length];
if (existing) {
  db.prepare('UPDATE venues SET name_ar=?, name_en=?, map=?, spaces=?, places=?, version=version+1, published=1 WHERE id=?')
    .run(...values, existing.id);
  console.log(`Updated Bibliotheca Alexandrina pilot venue #${existing.id}.`);
} else {
  const result = db.prepare('INSERT INTO venues(slug,name_ar,name_en,map,spaces,places,published,created_at) VALUES(?,?,?,?,?,?,1,?)')
    .run(slug, nameAr, nameEn, JSON.stringify(map), JSON.stringify(spaces), map.P.length, Date.now());
  console.log(`Imported Bibliotheca Alexandrina pilot venue #${result.lastInsertRowid}.`);
}
console.log(`Database: ${file}`);
console.log(`Imported ${map.floors.length} floor, ${map.N.length} graph nodes, ${map.E.length} schematic links, ${map.P.length} destinations.`);
console.log('IMPORTANT: schematic only; do not rely on routes or accessibility claims before venue permission and on-site verification.');
