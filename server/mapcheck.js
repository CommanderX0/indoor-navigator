/** Strict validation of venue maps coming from the editor (never trust the client). */
const TYPES = ['ent', 'wc', 'wca', 'shop', 'food', 'other'];   // wca = accessible restroom, food = restaurant / cafe
const PID_RE = /^[a-z0-9-]{3,24}$/;                              // stable id used in QR codes and share links
const PATH_RE = /^[MLZ0-9.,\- ]*$/;                                   // SVG path data only: nothing that could break out of an attribute
const DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const bad = () => { throw Object.assign(new Error('invalid_map'), { status: 400, code: 'invalid_map' }); };
const num = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const text = (v, max = 80) => typeof v === 'string' && v.trim().length >= 1 && v.length <= max;

function validateMap(m) {
  if (!m || typeof m !== 'object') bad();
  const { floors, N, E, P, W, H } = m;
  if (!Array.isArray(floors) || floors.length > 30 || !floors.every((f) => text(f, 20))) bad();
  if (!num(W, 10, 5000) || !num(H, 10, 5000)) bad();
  if (!Array.isArray(N) || N.length > 20000 || !Array.isArray(E) || E.length > 60000 || !Array.isArray(P) || P.length > 3000) bad();
  const F = floors.length;
  for (const n of N) if (!Array.isArray(n) || n.length !== 3 || !int(n[0], 0, F - 1) || !num(n[1], -50, W + 50) || !num(n[2], -50, H + 50)) bad();
  for (const e of E) {
    if (!Array.isArray(e) || e.length !== 4 || !int(e[0], 0, N.length - 1) || !int(e[1], 0, N.length - 1) || e[0] === e[1] || !num(e[2], 0, 5000) || ![0, 1, 2].includes(e[3])) bad();
    if ((e[3] === 0) !== (N[e[0]][0] === N[e[1]][0])) bad();          // walkways stay on one floor, lifts/escalators change floor
  }
  const pids = new Set();
  for (const p of P) { if (p.length > 5 && p[5] !== undefined && p[5] !== null) { if (typeof p[5] !== 'string' || !PID_RE.test(p[5]) || pids.has(p[5])) bad(); pids.add(p[5]); } }
  for (const p of P) if (!Array.isArray(p) || p.length < 5 || !text(p[0]) || !text(p[1]) || !int(p[2], 0, F - 1) || !int(p[3], 0, N.length - 1) || N[p[3]][0] !== p[2] || !TYPES.includes(p[4])) bad();
  return { floors, N, E, P: P.map((p) => (p[5] ? p.slice(0, 6) : p.slice(0, 5))), W, H };
}
function validateSpaces(s, floors) {
  if (s === null || s === undefined) return null;
  if (!Array.isArray(s) || s.length > floors) bad();
  s.forEach((x) => { if (typeof x !== 'string' || x.length > 4e6 || !PATH_RE.test(x)) bad(); });
  return s;
}
function validatePlans(pl, floors) {
  if (pl === undefined) return {};
  if (!pl || typeof pl !== 'object' || Array.isArray(pl)) bad();
  for (const [k, v] of Object.entries(pl)) {
    if (!int(Number(k), 0, floors - 1)) bad();
    if (v !== null && (typeof v !== 'string' || v.length > 4e6 || !DATA_RE.test(v))) bad();
  }
  return pl;
}
/** Place details keyed by stable place id. Unknown ids and malformed values are rejected; empty fields are dropped. */
function validateInfo(info, P) {
  if (info === undefined) return undefined;
  if (!info || typeof info !== 'object' || Array.isArray(info)) bad();
  const pids = new Set(P.map((p) => p[5]).filter(Boolean)), out = {};
  for (const [pid, v] of Object.entries(info)) {
    if (!pids.has(pid) || !v || typeof v !== 'object') bad();
    const o = {};
    for (const [k, max] of [['d_ar', 300], ['d_en', 300], ['hours', 120]]) { if (v[k] === undefined || v[k] === '') continue; if (typeof v[k] !== 'string' || v[k].length > max) bad(); o[k] = v[k].trim(); }
    if (v.phone !== undefined && v.phone !== '') { if (typeof v.phone !== 'string' || !/^[0-9+()\- ]{5,20}$/.test(v.phone)) bad(); o.phone = v.phone.trim(); }
    if (Object.keys(o).length) out[pid] = o;
  }
  return out;
}
/** Are all places reachable from each other (through walkways, lifts and escalators)? Returns the unreachable place indices. */
function disconnected(m) {
  const up = m.N.map((_, i) => i), find = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  m.E.forEach((e) => { up[find(e[0])] = find(e[1]); });
  if (!m.P.length) return [];
  const count = new Map();
  m.P.forEach((p) => count.set(find(p[3]), (count.get(find(p[3])) || 0) + 1));
  const main = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return m.P.map((p, i) => (find(p[3]) === main ? -1 : i)).filter((i) => i >= 0);
}
module.exports = { validateInfo, validateMap, validateSpaces, validatePlans, disconnected, TYPES };
