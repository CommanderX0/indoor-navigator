/**
 * Generates the bundled demo building (original design, 3 floors, 120 m x 80 m).
 * Output: public/data/map.json (graph + places) and public/data/spaces.json (room outlines).
 * Run: node tools/generate-demo-map.js
 */
const fs = require('node:fs');
const path = require('node:path');
const { validateMap, disconnected } = require('../server/mapcheck');

const W = 120, H = 80, floors = ['G', 'F1', 'F2'];
const N = [], E = [], P = [], spaces = [];
const node = (f, x, y) => N.push([f, x, y]) - 1;
const dist = (a, b) => Math.round(Math.hypot(N[a][1] - N[b][1], N[a][2] - N[b][2]) * 10) / 10;
const edge = (a, b, flag = 0) => E.push([a, b, flag ? 20 : dist(a, b), flag]);
const rect = (x1, x2, y1, y2) => `M${x1},${H - y1}L${x2},${H - y1}L${x2},${H - y2}L${x1},${H - y2}Z`;

// room = [x1, x2, English, Arabic, door x, type]. South rooms: y 5-35, north rooms: y 45-75, corridor: y 35-45.
const LAYOUT = [
  { // ground floor
    south: [[5, 22, 'Accessible restroom', 'دورة مياه لذوي الهمم', 15, 'wca'], [24, 52, 'Lecture Hall A', 'المدرج أ', 30, 'other'], [54, 70, 'Main entrance', 'المدخل الرئيسي', 60, 'ent'], [75, 115, 'Cafeteria', 'الكافتيريا', 95, 'food']],
    north: [[5, 40, 'Library', 'المكتبة', 25, 'other'], [45, 75, 'Administration', 'الإدارة', 60, 'other'], [80, 115, 'Restrooms', 'دورات المياه', 105, 'wc']],
  },
  { // first floor
    south: [[5, 52, 'Lecture Hall B', 'المدرج ب', 30, 'other'], [54, 74, 'Study area', 'منطقة المذاكرة', 60, 'other'], [76, 115, 'Faculty offices', 'مكاتب أعضاء هيئة التدريس', 95, 'other']],
    north: [[5, 40, 'Programming lab', 'معمل البرمجة', 25, 'other'], [45, 75, 'Networks lab', 'معمل الشبكات', 60, 'other'], [80, 115, 'Restrooms', 'دورات المياه', 105, 'wc']],
  },
  { // second floor
    south: [[5, 52, 'Lecture Hall C', 'المدرج ج', 30, 'other'], [54, 74, 'Student affairs', 'شئون الطلاب', 60, 'other'], [76, 115, 'Roof terrace', 'التراس', 95, 'other']],
    north: [[5, 40, "Dean's office", 'مكتب العميد', 25, 'other'], [45, 75, 'Meeting room', 'قاعة الاجتماعات', 60, 'other'], [80, 115, 'Restrooms', 'دورات المياه', 105, 'wc']],
  },
];

const lift = [], lift2 = [], esc = [];   // two lifts (east + west end) so there is an accessible alternative when one is out of order
LAYOUT.forEach((L, f) => {
  const doors = [...L.south, ...L.north].map((r) => r[4]);
  const xs = [...new Set([5, 115, 45, 80, ...doors])].sort((a, b) => a - b);
  const corridor = Object.fromEntries(xs.map((x) => [x, node(f, x, 40)]));
  xs.slice(1).forEach((x, i) => edge(corridor[xs[i]], corridor[x]));
  let outline = rect(5, 115, 35, 45);
  for (const [rooms, y, y1, y2] of [[L.south, 22, 5, 35], [L.north, 58, 45, 75]]) {
    let prev = null;
    for (const [x1, x2, en, ar, door, type] of [...rooms].sort((a, b) => a[4] - b[4])) {
      const inside = node(f, door, y);                     // door of the room, on its own side street
      edge(inside, corridor[door]);                         // ...connected to the main corridor
      if (prev !== null) edge(prev, inside);                // ...and to the neighbouring room (gives alternative routes)
      prev = inside; outline += rect(x1, x2, y1, y2);
      if (type === 'ent') { const gate = node(f, door, 8); edge(gate, inside); P.push([en, ar, f, gate, type]); }
      else P.push([en, ar, f, inside, type]);
    }
  }
  lift.push(corridor[80]); lift2.push(corridor[5]); esc.push(corridor[45]); spaces.push(outline);
});
[0, 1].forEach((f) => { edge(lift[f], lift[f + 1], 1); edge(lift2[f], lift2[f + 1], 1); edge(esc[f], esc[f + 1], 2); });

// stable place ids (used in QR codes and share links): slug of the English name, floor suffix when it repeats
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const seen = new Set();
P.forEach((p) => { let id = slug(p[0]); if (seen.has(id)) id += '-' + floors[p[2]].toLowerCase(); seen.add(id); p.push(id); });
// the first occurrence of a repeated name also gets its floor suffix, so ids are symmetric
const counts = {}; P.forEach((p) => { counts[p[0]] = (counts[p[0]] || 0) + 1; });
P.forEach((p) => { if (counts[p[0]] > 1) p[5] = slug(p[0]) + '-' + floors[p[2]].toLowerCase(); });
// optional place details (shown in the place card): description (ar/en), opening hours, phone
const INFO = {
  Library: { d_ar: 'قاعة قراءة هادئة وأجهزة للاستعارة الذاتية.', d_en: 'Quiet reading hall with self-service lending.', hours: 'Sun-Thu 8:00-18:00', phone: '+20 2 5555 0101' },
  Cafeteria: { d_ar: 'مشروبات ووجبات خفيفة.', d_en: 'Drinks and light meals.', hours: 'Sun-Thu 8:00-17:00' },
  Administration: { d_ar: 'شؤون إدارية واستفسارات عامة.', d_en: 'Administrative services and general enquiries.', hours: 'Sun-Thu 9:00-15:00', phone: '+20 2 5555 0100' },
  'Programming lab': { d_ar: '40 جهاز، متاح بالحجز.', d_en: '40 workstations, bookable.', hours: 'Sun-Thu 9:00-17:00' },
  "Dean's office": { d_ar: 'المواعيد بالحجز المسبق.', d_en: 'By appointment.', phone: '+20 2 5555 0111' },
  'Student affairs': { d_ar: 'الأوراق والشهادات والاستفسارات.', d_en: 'Certificates, paperwork and questions.', hours: 'Sun-Thu 9:00-14:00' },
  'Roof terrace': { d_ar: 'مساحة مفتوحة للاستراحة.', d_en: 'Open-air break area.', hours: 'Daily 8:00-16:00' },
};
const info = {};
P.forEach((p) => { if (INFO[p[0]]) info[p[5]] = INFO[p[0]]; });
const map = validateMap({ floors, N, E, P, W, H });
if (disconnected(map).length) throw new Error('demo map is not fully connected');
const dir = path.join(__dirname, '..', 'public', 'data');
fs.writeFileSync(path.join(dir, 'map.json'), JSON.stringify(map));
fs.writeFileSync(path.join(dir, 'spaces.json'), JSON.stringify(spaces));
fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info));
console.log(`demo map: ${map.floors.length} floors, ${map.N.length} points, ${map.E.length} walkways, ${map.P.length} places`);
