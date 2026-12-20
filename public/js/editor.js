/* Map editor for building managers: draw walkways, places, lifts and rooms on top of an optional floor-plan image. */
(() => {
const ET = {
  ar: { details: 'تفاصيل المكان', descAr: 'الوصف بالعربي', descEn: 'الوصف بالإنجليزي', hours: 'مواعيد العمل', phone: 'الهاتف', exportMap: 'تصدير', importMap: 'استيراد', importAsk: 'الاستيراد هيستبدل الخريطة الحالية (تقدر تتراجع بـ Ctrl+Z وماتتحفظش إلا لما تضغط حفظ). نكمل؟', importBad: 'الملف ده مش خريطة صالحة.', imported: 'تم الاستيراد. راجع الخريطة ثم احفظ.', wca: 'دورة مياه لذوي الهمم', food: 'أكل وشرب', title: 'محرر الخريطة', save: 'حفظ', check: 'فحص', undo: 'تراجع', close: 'إغلاق', saved: 'تم حفظ الخريطة ✓', unsaved: 'فيه تعديلات لم تُحفظ. تقفل بدون حفظ؟', unpub: 'اتخفى المبنى لأن الخريطة ناقصة أو مش متصلة.',
    path: 'رسم ممرات', place: 'إضافة مكان', conn: 'مصعد / سلم متحرك', room: 'رسم غرفة', select: 'تحديد وتعديل',
    hPath: 'اضغط لإضافة نقاط الممر. اضغط على نقطة موجودة للوصل بها. Esc لإنهاء الخط.', hPlace: 'اضغط على الخريطة لتحديد المكان، واكتب الاسم ثم أضف.', hConn: 'اضغط نقطة في دور، غيّر الدور، ثم اضغط نقطة في الدور التاني.', hRoom: 'اضغط لرسم حدود الغرفة، وارجع للنقطة الأولى أو اضغط "إنهاء".', hSelect: 'اضغط على نقطة أو مكان أو ممر لتعديله. اسحب النقط لتحريكها.',
    floors: 'الأدوار', addFloor: 'إضافة دور', delFloor: 'حذف آخر دور', floorName: 'اسم الدور', plan: 'صورة مخطط هذا الدور', uploadPlan: 'رفع صورة', rmPlan: 'إزالة الصورة', width: 'العرض (متر)', height: 'الطول (متر)',
    nameEn: 'الاسم بالإنجليزي', nameAr: 'الاسم بالعربي', type: 'النوع', ent: 'مدخل', wc: 'خدمات', shop: 'محل', other: 'أخرى', addPlace: 'أضف المكان', cancel: 'إلغاء', del: 'حذف', finish: 'إنهاء الغرفة', rooms: 'الغرف في هذا الدور',
    lift: 'مصعد', esc: 'سلم متحرك', noFloor: 'أضف دور الأول.', tapNode: 'اضغط على نقطة ممر.', connNext: 'غيّر الدور واضغط النقطة التانية.', needName: 'اكتب اسم المكان.', tapMap: 'اضغط على الخريطة لتحديد مكان الإضافة.',
    selNode: 'نقطة ممر', selPlace: 'مكان', selEdge: 'ممر', none: 'لا يوجد تحديد.', stats: 'نقاط: {n} · ممرات: {e} · أماكن: {p}', ok: 'الخريطة سليمة ✓ كل الأماكن متصلة.', noPlaces: 'لسه مفيش أماكن.', disc: '{n} مكان غير متصل بباقي الشبكة (متحدد بدايرة حمرا).', isolated: '{n} نقطة معزولة.', rmFloorFirst: 'امسح نقاط الدور الأول.' },
  en: { details: 'Place details', descAr: 'Description (Arabic)', descEn: 'Description (English)', hours: 'Opening hours', phone: 'Phone', exportMap: 'Export', importMap: 'Import', importAsk: 'Importing replaces the current map (Ctrl+Z undoes it, and nothing is saved until you press Save). Continue?', importBad: 'That file is not a valid map.', imported: 'Imported. Review the map, then save.', wca: 'Accessible restroom', food: 'Food & drink', title: 'Map editor', save: 'Save', check: 'Check', undo: 'Undo', close: 'Close', saved: 'Map saved ✓', unsaved: 'You have unsaved changes. Close anyway?', unpub: 'The building was hidden because its map is incomplete or disconnected.',
    path: 'Draw walkways', place: 'Add place', conn: 'Lift / escalator', room: 'Draw room', select: 'Select & edit',
    hPath: 'Tap to add walkway points. Tap an existing point to join it. Esc ends the line.', hPlace: 'Tap the map to pick the spot, type a name, then add.', hConn: 'Tap a point on one floor, switch floor, then tap a point on the other.', hRoom: 'Tap to outline a room; return to the first point or press Finish.', hSelect: 'Tap a point, place or walkway to edit it. Drag points to move them.',
    floors: 'Floors', addFloor: 'Add floor', delFloor: 'Delete last floor', floorName: 'Floor name', plan: 'Floor-plan image for this floor', uploadPlan: 'Upload image', rmPlan: 'Remove image', width: 'Width (m)', height: 'Height (m)',
    nameEn: 'English name', nameAr: 'Arabic name', type: 'Type', ent: 'Entrance', wc: 'Services', shop: 'Shop', other: 'Other', addPlace: 'Add place', cancel: 'Cancel', del: 'Delete', finish: 'Finish room', rooms: 'Rooms on this floor',
    lift: 'Lift', esc: 'Escalator', noFloor: 'Add a floor first.', tapNode: 'Tap a walkway point.', connNext: 'Switch floor and tap the other point.', needName: 'Enter a place name.', tapMap: 'Tap the map to choose where to add it.',
    selNode: 'Walkway point', selPlace: 'Place', selEdge: 'Walkway', none: 'Nothing selected.', stats: 'Points: {n} · Walkways: {e} · Places: {p}', ok: 'Map looks good ✓ all places are connected.', noPlaces: 'No places yet.', disc: '{n} place(s) not connected to the rest of the network (circled in red).', isolated: '{n} isolated point(s).', rmFloorFirst: 'Delete the points on that floor first.' }
};
const et = (k) => (ET[S.lang] || ET.ar)[k] || k;
const svg = $('edsvg'), r1 = (x) => Math.round(x * 10) / 10;
let ed = null, uid = 1, drawQueued = false;
const TOOLS = [['path', '✏️'], ['place', '📍'], ['conn', '🛗'], ['room', '⬛'], ['select', '👆']];
const kk = () => ed.vb.w / (svg.clientWidth || 900);

/* ---------- model ---------- */
const rebuild = () => { ed.nm = new Map(ed.nodes.map((n) => [n.id, n])); };
function snap() { ed.undo.push(JSON.stringify({ nodes: ed.nodes, edges: ed.edges, places: ed.places, rooms: ed.rooms, floors: ed.floors, raw: ed.raw, W: ed.W, H: ed.H })); if (ed.undo.length > 30) ed.undo.shift(); ed.dirty = true; }
function undo() {
  const s = ed.undo.pop(); if (!s) return;
  Object.assign(ed, JSON.parse(s)); ed.sel = ed.last = ed.pend = ed.pendPlace = null; ed.roomPts = []; rebuild(); ed.view = Math.min(ed.view, Math.max(0, ed.floors.length - 1)); redraw(); side();
}
function addNode(f, x, y) { const n = { id: uid++, f, x: r1(Math.min(Math.max(x, 0), ed.W)), y: r1(Math.min(Math.max(y, 0), ed.H)) }; ed.nodes.push(n); ed.nm.set(n.id, n); return n; }
function addEdge(a, b, flag) { if (a !== b && !ed.edges.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) ed.edges.push({ a, b, flag }); }
function nearest(n) { let best = null, bd = Infinity; ed.nodes.forEach((m) => { if (m.f !== n.f || m.id === n.id) return; const d = Math.hypot(m.x - n.x, m.y - n.y); if (d < bd) { bd = d; best = m; } }); return best; }
function hitNode(x, y, rad) { let best = null, bd = rad; ed.nodes.forEach((n) => { if (n.f !== ed.view) return; const d = Math.hypot(n.x - x, n.y - y); if (d <= bd) { bd = d; best = n; } }); return best; }
function segDist(px, py, a, b) { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l)) : 0; return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy)); }
function check() {
  const up = new Map(ed.nodes.map((n) => [n.id, n.id])), find = (x) => { while (up.get(x) !== x) { up.set(x, up.get(up.get(x))); x = up.get(x); } return x; };
  ed.edges.forEach((e) => { if (up.has(e.a) && up.has(e.b)) up.set(find(e.a), find(e.b)); });
  const msgs = []; ed.disc = [];
  if (!ed.places.length) msgs.push(et('noPlaces'));
  else {
    const cnt = new Map(); ed.places.forEach((p) => cnt.set(find(p.node), (cnt.get(find(p.node)) || 0) + 1));
    const main = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0];
    ed.disc = ed.places.filter((p) => find(p.node) !== main);
    if (ed.disc.length) msgs.push(et('disc').replace('{n}', ed.disc.length));
  }
  const used = new Set(); ed.edges.forEach((e) => { used.add(e.a); used.add(e.b); });
  const iso = ed.nodes.filter((n) => !used.has(n.id) && !ed.places.some((p) => p.node === n.id)).length;
  if (iso) msgs.push(et('isolated').replace('{n}', iso));
  ed.issues = msgs.length ? msgs : [et('ok')]; ed.good = !msgs.length;
}

/* ---------- drawing ---------- */
function redraw() { if (drawQueued) return; drawQueued = true; requestAnimationFrame(() => { drawQueued = false; draw(); }); }
function setVB() { svg.setAttribute('viewBox', `${ed.vb.x} ${ed.vb.y} ${ed.vb.w} ${ed.vb.h}`); svg.classList.toggle('zoomed', ed.vb.w < ed.W * 0.45); redraw(); }
function fit() { const a = (svg.clientWidth || 1) / (svg.clientHeight || 1); let w = ed.W + 20, h = ed.H + 20; if (w / h < a) w = h * a; else h = w / a; ed.vb = { x: ed.W / 2 - w / 2, y: ed.H / 2 - h / 2, w, h }; setVB(); }
function draw() {
  if (!ed) return;
  const k = kk(), f = ed.view, H = ed.H; let h = '';
  const plan = ed.plans[f];
  if (plan) { const src = plan === 'srv' ? planUrl(ed.venue, f, ed.version) : plan; if (src) h += `<image href="${src}" x="0" y="0" width="${ed.W}" height="${H}" preserveAspectRatio="none" opacity=".85"/>`; }
  h += `<rect class="edframe" x="0" y="0" width="${ed.W}" height="${H}"/>`;
  const rooms = ed.rooms.filter((r) => r.f === f).map((r) => 'M' + r.pts.map((p) => `${p[0]},${H - p[1]}`).join('L') + 'Z').join('');
  h += `<path class="rm" d="${(ed.raw[f] || '') + rooms}"/>`;
  let ep = '', sel = ''; const conn = new Set();
  ed.edges.forEach((e) => {
    const a = ed.nm.get(e.a), b = ed.nm.get(e.b); if (!a || !b) return;
    if (e.flag) { conn.add(a.id); conn.add(b.id); return; }
    if (a.f !== f) return;
    const d = `M${a.x},${H - a.y}L${b.x},${H - b.y}`;
    if (ed.sel && ed.sel.type === 'edge' && ed.sel.a === e.a && ed.sel.b === e.b) sel = d; else ep += d;
  });
  h += `<path class="bg ed" d="${ep}"/>${sel ? `<path class="ed-sel" d="${sel}"/>` : ''}`;
  ed.nodes.forEach((n) => {
    if (n.f !== f) return;
    const c = ['edn', n.id === ed.last ? 'last' : '', n.id === ed.pend ? 'pend' : '', conn.has(n.id) ? 'cn' : '', ed.sel && ed.sel.type === 'node' && ed.sel.id === n.id ? 'sel' : ''].join(' ');
    h += `<circle class="${c}" cx="${n.x}" cy="${H - n.y}" r="${(conn.has(n.id) ? 6 : 3.5) * k}"/>`;
  });
  ed.places.forEach((p, i) => {
    if (p.f !== f) return; const n = ed.nm.get(p.node); if (!n) return;
    const bad = ed.disc && ed.disc.includes(p), s = ed.sel && ed.sel.type === 'place' && ed.sel.i === i;
    h += `<g class="pm ${p.type} ${s ? 'a' : ''}" transform="translate(${n.x},${H - n.y})">${bad ? `<circle class="bad" r="${11 * k}"/>` : ''}<circle r="${6 * k}"/><text class="lb" y="${-9 * k}" style="font-size:${11 * k}px;stroke-width:${3 * k}px">${esc(S.lang === 'en' ? p.en : p.ar)}</text></g>`;
  });
  if (ed.roomPts.length) h += `<path class="ed-room" d="M${ed.roomPts.map((p) => `${p[0]},${H - p[1]}`).join('L')}"/>` + ed.roomPts.map((p) => `<circle class="edn last" cx="${p[0]}" cy="${H - p[1]}" r="${4 * k}"/>`).join('');
  if (ed.pendPlace && ed.pendPlace.f === f) h += `<circle class="pulse" cx="${ed.pendPlace.x}" cy="${H - ed.pendPlace.y}" r="${9 * k}"/>`;
  svg.innerHTML = h;
  const fl = ed.floors.map((n, i) => `<button class="${ed.view === i ? 'on' : ''}" data-f="${i}">${esc(n)}</button>`).reverse().join('');
  if ($('edfl').dataset.k !== fl) { $('edfl').innerHTML = fl; $('edfl').dataset.k = fl; }
}

/* ---------- interaction ---------- */
function world(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: ed.H - q.y }; }
function zoomAt(f, cx, cy) { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; const q = p.matrixTransform(svg.getScreenCTM().inverse()), v = ed.vb, w = Math.min(ed.W * 1.6, Math.max(ed.W / 40, v.w / f)), s = w / v.w; ed.vb = { x: q.x - (q.x - v.x) * s, y: q.y - (q.y - v.y) * s, w, h: v.h * s }; setVB(); }
function tap(w) {
  if (!ed.floors.length) return toast(et('noFloor'));
  const f = ed.view, rad = 11 * kk(), hn = hitNode(w.x, w.y, rad);
  if (ed.tool === 'path') { snap(); const n = hn || addNode(f, w.x, w.y); if (ed.last && ed.last !== n.id) addEdge(ed.last, n.id, 0); ed.last = n.id; }
  else if (ed.tool === 'place') ed.pendPlace = { f, x: w.x, y: w.y, node: hn ? hn.id : null };
  else if (ed.tool === 'conn') {
    if (!hn) return toast(et('tapNode'));
    if (!ed.pend) { ed.pend = hn.id; toast(et('connNext')); }
    else { const a = ed.nm.get(ed.pend); if (a.f === hn.f) ed.pend = hn.id; else { snap(); addEdge(a.id, hn.id, ed.conn); ed.pend = null; } }
  } else if (ed.tool === 'room') {
    const first = ed.roomPts[0];
    if (ed.roomPts.length >= 3 && Math.hypot(first[0] - w.x, first[1] - w.y) < rad) finishRoom(); else ed.roomPts.push([r1(w.x), r1(w.y)]);
  } else {
    const pi = ed.places.findIndex((p) => { const n = ed.nm.get(p.node); return p.f === f && n && Math.hypot(n.x - w.x, n.y - w.y) <= rad * 1.2; });
    if (pi >= 0) ed.sel = { type: 'place', i: pi };
    else if (hn) ed.sel = { type: 'node', id: hn.id };
    else { const e = ed.edges.find((x) => { const a = ed.nm.get(x.a), b = ed.nm.get(x.b); return !x.flag && a && b && a.f === f && segDist(w.x, w.y, a, b) <= rad; }); ed.sel = e ? { type: 'edge', a: e.a, b: e.b } : null; }
  }
  redraw(); side();
}
function finishRoom() { if (ed.roomPts.length >= 3) { snap(); ed.rooms.push({ f: ed.view, pts: ed.roomPts }); } ed.roomPts = []; redraw(); side(); }
function deleteSel() {
  const s = ed.sel; if (!s) return; snap();
  if (s.type === 'place') ed.places.splice(s.i, 1);
  else if (s.type === 'edge') ed.edges = ed.edges.filter((e) => !(e.a === s.a && e.b === s.b));
  else { ed.edges = ed.edges.filter((e) => e.a !== s.id && e.b !== s.id); ed.places = ed.places.filter((p) => p.node !== s.id); ed.nodes = ed.nodes.filter((n) => n.id !== s.id); rebuild(); if (ed.last === s.id) ed.last = null; if (ed.pend === s.id) ed.pend = null; }
  ed.sel = null; redraw(); side();
}
(function gestures() {
  const ptrs = new Map(); let moved = 0, down = null, drag = null, last = 0, snapped = false;
  const pd = () => { const v = [...ptrs.values()]; return v.length === 2 ? Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) : 0; };
  svg.addEventListener('pointerdown', (e) => {
    if (!ed) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]); svg.setPointerCapture(e.pointerId);
    if (ptrs.size === 1) { moved = 0; down = world(e); snapped = false; drag = ed.tool === 'select' ? hitNode(down.x, down.y, 10 * kk()) : null; } else drag = null;
    last = pd();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!ed || !ptrs.has(e.pointerId)) return;
    const [px, py] = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const d = pd(), v = [...ptrs.values()]; if (last) zoomAt(d / last, (v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2); last = d; moved = 99; return; }
    moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
    if (drag && moved > 4) { if (!snapped) { snap(); snapped = true; } const w = world(e); drag.x = r1(Math.min(Math.max(w.x, 0), ed.W)); drag.y = r1(Math.min(Math.max(w.y, 0), ed.H)); redraw(); }
    else if (!drag && moved > 6) { const m = svg.getScreenCTM(); ed.vb.x -= (e.clientX - px) / m.a; ed.vb.y -= (e.clientY - py) / m.d; setVB(); }
  });
  const up = (e) => { if (!ed || !ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (!ptrs.size) { if (!drag && moved <= 6) tap(down); if (drag) side(); } };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
  svg.addEventListener('wheel', (e) => { if (!ed) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
})();

/* ---------- side panel ---------- */
const field = (id, label, val = '') => `<label class="lbl">${label}<input id="${id}" class="field" value="${esc(val)}"></label>`;
function side() {
  if (!ed) return;
  const tool = ed.tool, f = ed.view, s = ed.sel; let h = `<p class="mu">${et({ path: 'hPath', place: 'hPlace', conn: 'hConn', room: 'hRoom', select: 'hSelect' }[tool])}</p>`;
  if (tool === 'place') h += `<div class="card">${field('edpen', et('nameEn'))}${field('edpar', et('nameAr'))}<label class="lbl">${et('type')}<select id="edptype" class="field">${['shop', 'food', 'ent', 'wc', 'wca', 'other'].map((x) => `<option value="${x}">${et(x)}</option>`).join('')}</select></label><button class="btn" data-act="addPlace" style="margin-top:8px">${et('addPlace')}</button></div>`;
  if (tool === 'conn') h += `<label class="lbl">${et('type')}<select class="field" data-chg="conn"><option value="1" ${ed.conn === 1 ? 'selected' : ''}>${et('lift')}</option><option value="2" ${ed.conn === 2 ? 'selected' : ''}>${et('esc')}</option></select></label>`;
  if (tool === 'room' && ed.roomPts.length) h += `<button class="btn" data-act="finishRoom">${et('finish')}</button>`;
  if (tool === 'select') {
    h += '<div class="card">';
    if (!s) h += `<span class="mu">${et('none')}</span>`;
    else if (s.type === 'place') { const p = ed.places[s.i]; h += `<b>${et('selPlace')}</b>${field('edsen', et('nameEn'), p.en)}${field('edsar', et('nameAr'), p.ar)}<label class="lbl">${et('type')}<select id="edstype" class="field">${['shop', 'food', 'ent', 'wc', 'wca', 'other'].map((x) => `<option value="${x}" ${p.type === x ? 'selected' : ''}>${et(x)}</option>`).join('')}</select></label><b>${et('details')}</b>${field('edsdar', et('descAr'), (p.info || {}).d_ar || '')}${field('edsden', et('descEn'), (p.info || {}).d_en || '')}${field('edshours', et('hours'), (p.info || {}).hours || '')}${field('edsphone', et('phone'), (p.info || {}).phone || '')}`; }
    else h += `<b>${et(s.type === 'node' ? 'selNode' : 'selEdge')}</b>`;
    if (s) h += `<button class="btn sm d" data-act="delSel" style="margin-top:8px">${et('del')}</button>`;
    h += '</div>';
  }
  const rooms = ed.rooms.map((r, i) => [r, i]).filter(([r]) => r.f === f);
  if (rooms.length) h += `<h2>${et('rooms')}</h2>` + rooms.map(([, i]) => `<div class="li2"><span>#${i + 1}</span><button class="btn sm d" data-act="delRoom" data-i="${i}">${et('del')}</button></div>`).join('');
  h += `<h2>${et('floors')}</h2>` + ed.floors.map((n, i) => `<div class="li2"><button class="btn sm ${ed.view === i ? '' : 's'}" data-act="view" data-i="${i}">${i + 1}</button><input class="field" data-chg="floorName" data-i="${i}" value="${esc(n)}" aria-label="${et('floorName')}"></div>`).join('')
    + `<div class="row2"><button class="btn sm s" data-act="addFloor">${et('addFloor')}</button><button class="btn sm s" data-act="delFloor">${et('delFloor')}</button></div>`;
  if (ed.floors.length) h += `<h2>${et('plan')}</h2><div class="row2"><label class="btn sm s" style="cursor:pointer">${et('uploadPlan')}<input type="file" accept="image/*" data-chg="plan" hidden></label>${ed.plans[f] ? `<button class="btn sm s" data-act="rmPlan">${et('rmPlan')}</button>` : ''}</div>`;
  h += `<div class="row2"><label class="lbl">${et('width')}<input class="field" type="number" min="10" max="5000" data-chg="W" value="${ed.W}"></label><label class="lbl">${et('height')}<input class="field" type="number" min="10" max="5000" data-chg="H" value="${ed.H}"></label></div>`;
  h += `<p class="mu">${et('stats').replace('{n}', ed.nodes.length).replace('{e}', ed.edges.length).replace('{p}', ed.places.length)}</p>`;
  if (ed.issues) h += `<div class="card ${ed.good ? 'okc' : 'badc'}">${ed.issues.map((m) => `<div>${esc(m)}</div>`).join('')}</div>`;
  $('edside').innerHTML = h;
}
function chrome() {
  $('edtitle').textContent = `${et('title')} — ${ed.name}`;
  $('edsave').textContent = et('save'); $('edexport').textContent = et('exportMap'); $('edimportbtn').textContent = et('importMap'); $('edcheck').textContent = et('check'); $('edundo').textContent = et('undo'); $('edclose').textContent = et('close');
  $('edtools').innerHTML = TOOLS.map(([k, i]) => `<button class="${ed.tool === k ? 'on' : ''}" data-tool="${k}" title="${et(k)}" aria-label="${et(k)}">${i}</button>`).join('');
}
function setView(i) { ed.view = i; ed.last = null; ed.roomPts = []; ed.pendPlace = null; ed.sel = null; $('edfl').dataset.k = ''; redraw(); side(); }
async function toPlan(file) {
  const bmp = await createImageBitmap(file), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/jpeg', 0.8), ratio: c.height / c.width };
}
$('edside').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || !ed) return; const a = b.dataset.act, i = +b.dataset.i;
  if (a === 'view') return setView(i);
  if (a === 'finishRoom') return finishRoom();
  if (a === 'delSel') return deleteSel();
  if (a === 'delRoom') { snap(); ed.rooms.splice(i, 1); redraw(); return side(); }
  if (a === 'rmPlan') { ed.plans[ed.view] = null; ed.dirty = true; redraw(); return side(); }
  if (a === 'addFloor') { snap(); ed.floors.push('F' + (ed.floors.length + 1)); ed.raw.push(''); ed.view = ed.floors.length - 1; $('edfl').dataset.k = ''; if (ed.floors.length === 1) fit(); redraw(); return side(); }
  if (a === 'delFloor') {
    const last = ed.floors.length - 1; if (last < 0) return;
    if (ed.nodes.some((n) => n.f === last)) return toast(et('rmFloorFirst'));
    snap(); ed.floors.pop(); ed.raw.pop(); delete ed.plans[last]; ed.view = Math.max(0, last - 1); $('edfl').dataset.k = ''; redraw(); return side();
  }
  if (a === 'addPlace') {
    const en = $('edpen').value.trim(), ar = $('edpar').value.trim(), pp = ed.pendPlace;
    if (!en && !ar) return toast(et('needName')); if (!pp) return toast(et('tapMap'));
    snap(); let node = pp.node; if (!node) { const n = addNode(pp.f, pp.x, pp.y), near = nearest(n); if (near) addEdge(n.id, near.id, 0); node = n.id; }
    ed.places.push({ en: en || ar, ar: ar || en, f: pp.f, node, type: $('edptype').value, pid: null, info: {}, orig: null }); ed.pendPlace = null; redraw(); side();
  }
});
$('edside').addEventListener('input', (e) => {
  if (!ed || ed.sel?.type !== 'place') return; const p = ed.places[ed.sel.i], id = e.target.id;
  const detail = { edsdar: 'd_ar', edsden: 'd_en', edshours: 'hours', edsphone: 'phone' }[id];
  if (detail) { (p.info ||= {})[detail] = e.target.value; ed.dirty = true; return; }
  if (id === 'edsen') p.en = e.target.value; else if (id === 'edsar') p.ar = e.target.value; else return;
  ed.dirty = true; redraw();
});
$('edside').addEventListener('change', async (e) => {
  const el = e.target, c = el.dataset.chg; if (!ed) return;
  if (el.id === 'edstype' && ed.sel?.type === 'place') { snap(); ed.places[ed.sel.i].type = el.value; return redraw(); }
  if (c === 'conn') ed.conn = +el.value;
  else if (c === 'floorName') { ed.floors[+el.dataset.i] = el.value.trim().slice(0, 20) || ed.floors[+el.dataset.i]; ed.dirty = true; $('edfl').dataset.k = ''; redraw(); }
  else if (c === 'W' || c === 'H') { ed[c] = Math.min(5000, Math.max(10, +el.value || ed[c])); ed.dirty = true; fit(); side(); }
  else if (c === 'plan' && el.files[0]) {
    try { const p = await toPlan(el.files[0]); if (!Object.values(ed.plans).some(Boolean)) ed.H = Math.min(5000, Math.max(10, r1(ed.W * p.ratio))); ed.plans[ed.view] = p.url; ed.dirty = true; fit(); side(); } catch { toast(et('tapMap')); }
  }
});
$('edtools').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (!b) return; ed.tool = b.dataset.tool; ed.last = ed.pend = null; ed.roomPts = []; ed.pendPlace = null; chrome(); redraw(); side(); });
$('edfl').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) setView(+b.dataset.f); });
$('edundo').onclick = undo;
$('edcheck').onclick = () => { check(); redraw(); side(); };
$('edzi').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1.4, r.left + r.width / 2, r.top + r.height / 2); };
$('edzo').onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(1 / 1.4, r.left + r.width / 2, r.top + r.height / 2); };
$('edzr').onclick = fit;
addEventListener('keydown', (e) => {
  if (!ed || $('ed').hidden || e.target.matches('input,select,textarea')) return;
  if (e.key === 'Escape') { ed.last = ed.pend = null; ed.roomPts = []; ed.pendPlace = null; redraw(); side(); }
  else if (e.key === 'Delete' || e.key === 'Backspace') deleteSel();
  else if (e.key === 'Enter' && ed.tool === 'room') finishRoom();
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
});
addEventListener('resize', () => { if (ed && !$('ed').hidden) fit(); });

/* ---------- open / save / close ---------- */
window.openEditor = async function () {
  const r = await api(`venues/${S.venue}/map`), m = r.map, nodes = m.N.map(([f, x, y]) => ({ id: uid++, f, x, y }));
  const v = S.venues.find((x) => x.id === S.venue) || { name_ar: '', name_en: '' };
  ed = { venue: S.venue, name: vn(v), floors: [...m.floors], W: m.W, H: m.H, nodes, nm: null, version: r.version, view: Math.max(0, m.floors.indexOf('F1')), tool: 'path', sel: null, last: null, pend: null, pendPlace: null, roomPts: [], rooms: [], undo: [], dirty: false, conn: 1, issues: null, disc: [], good: false, vb: null,
    edges: m.E.map(([a, b, , flag]) => ({ a: nodes[a].id, b: nodes[b].id, flag })), places: m.P.map((p, i) => ({ en: p[0], ar: p[1], f: p[2], node: nodes[p[3]].id, type: p[4], pid: p[5] || null, info: { ...((r.info || {})[p[5]] || {}) }, orig: i })),
    raw: r.spaces ? [...r.spaces] : [], plans: Object.fromEntries(r.plans.map((f) => [f, 'srv'])), origCount: m.P.length };
  while (ed.raw.length < ed.floors.length) ed.raw.push('');
  rebuild(); $('ed').hidden = false; document.body.style.overflow = 'hidden'; $('edfl').dataset.k = '';
  chrome(); fit(); side();
};
window.edRedraw = () => { if (ed && !$('ed').hidden) redraw(); };
function payload() {
  const idx = new Map(ed.nodes.map((n, i) => [n.id, i]));
  const taken = new Set(ed.places.map((p) => p.pid).filter(Boolean));
  ed.places.forEach((p) => {   // stable ids for QR codes / share links: assigned once, never changed
    if (p.pid) return;
    let base = (p.en || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16); if (base.length < 3) base = 'place';
    let id = base; while (taken.has(id) || id.length < 3) id = base + '-' + Math.random().toString(36).slice(2, 5);
    p.pid = id; taken.add(id);
  });
  const map = {
    floors: ed.floors, W: ed.W, H: ed.H, N: ed.nodes.map((n) => [n.f, n.x, n.y]),
    E: ed.edges.filter((e) => idx.has(e.a) && idx.has(e.b)).map((e) => { const a = ed.nm.get(e.a), b = ed.nm.get(e.b); return [idx.get(e.a), idx.get(e.b), e.flag ? 20 : Math.max(0.1, r1(Math.hypot(a.x - b.x, a.y - b.y))), e.flag]; }),
    P: ed.places.map((p) => [p.en || p.ar, p.ar || p.en, p.f, idx.get(p.node), p.type, p.pid]),
  };
  const remap = {}; ed.places.forEach((p, i) => { if (p.orig !== null) remap[p.orig] = i; });
  for (let o = 0; o < ed.origCount; o++) if (!(o in remap)) remap[o] = null;
  const spaces = ed.floors.map((_, f) => (ed.raw[f] || '') + ed.rooms.filter((r) => r.f === f).map((r) => 'M' + r.pts.map((p) => `${p[0]},${r1(ed.H - p[1])}`).join('L') + 'Z').join(''));
  const plans = {}; Object.entries(ed.plans).forEach(([f, v]) => { if (v !== 'srv') plans[f] = v; });
  const info = {}; ed.places.forEach((p) => { const i = p.info || {}, o = {}; for (const k of ['d_ar', 'd_en', 'hours', 'phone']) if (i[k] && String(i[k]).trim()) o[k] = String(i[k]).trim(); if (Object.keys(o).length) info[p.pid] = o; });
  return { map, spaces, plans, remap, info };
}
$('edsave').onclick = async () => {
  check(); const { map, spaces, plans, remap, info } = payload();
  try {
    const r = await api(`venues/${ed.venue}/map`, 'PUT', { map, spaces, plans, remap, info });
    ed.version = r.version; ed.origCount = ed.places.length; ed.places.forEach((p, i) => { p.orig = i; });
    ed.raw = spaces; ed.rooms = []; Object.keys(ed.plans).forEach((f) => { if (ed.plans[f] !== 'srv') ed.plans[f] = ed.plans[f] ? 'srv' : undefined; });
    ed.dirty = false; ed.undo = []; toast(et(r.unpublished ? 'unpub' : 'saved')); await load(); redraw(); side();
  } catch (e) { toast(t('e_' + e.message)); }
};
$('edclose').onclick = async () => {
  if (ed.dirty && !confirm(et('unsaved'))) return;
  $('ed').hidden = true; document.body.style.overflow = ''; ed = null; svg.innerHTML = '';
  try { await loadVenue(S.venue); } catch (e) { oops(e); }
};
})();

/* ---------- export / import (backup a map, or copy it to another building) ---------- */
$('edexport').onclick = () => {
  const { map, spaces, info } = payload(), v = S.venues.find((x) => x.id === ed.venue);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'indoor-navigator-map', version: 1, map, spaces, info }, null, 1)], { type: 'application/json' }));
  a.download = `${(v && v.slug) || 'building'}-map.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
$('edimportbtn').onclick = () => $('edimport').click();
$('edimport').onchange = async (e) => {
  const file = e.target.files[0]; e.target.value = ''; if (!file || !ed) return;
  try {
    const j = JSON.parse(await file.text()), m = j.map;
    if (!m || !Array.isArray(m.floors) || !Array.isArray(m.N) || !Array.isArray(m.E) || !Array.isArray(m.P) || !(m.W > 0) || !(m.H > 0)) throw new Error('bad');
    if (!confirm(et('importAsk'))) return;
    const oldByPid = new Map(ed.places.filter((p) => p.pid && p.orig !== null).map((p) => [p.pid, p.orig]));   // keep reports attached to places that exist in both
    snap();
    const nodes = m.N.map(([f, x, y]) => ({ id: uid++, f, x, y }));
    ed.floors = [...m.floors]; ed.W = m.W; ed.H = m.H; ed.nodes = nodes;
    ed.edges = m.E.map(([a, b, , flag]) => ({ a: nodes[a].id, b: nodes[b].id, flag }));
    ed.places = m.P.map((p) => ({ en: p[0], ar: p[1], f: p[2], node: nodes[p[3]].id, type: p[4], pid: p[5] || null, info: { ...((j.info || {})[p[5]] || {}) }, orig: oldByPid.has(p[5]) ? oldByPid.get(p[5]) : null }));
    ed.raw = Array.isArray(j.spaces) ? [...j.spaces] : []; while (ed.raw.length < ed.floors.length) ed.raw.push('');
    ed.rooms = []; ed.sel = ed.last = ed.pend = ed.pendPlace = null; ed.roomPts = []; ed.view = 0; ed.issues = null; ed.dirty = true; rebuild();
    $('edfl').dataset.k = ''; chrome(); fit(); side(); toast(et('imported'));
  } catch { toast(et('importBad')); }
};
