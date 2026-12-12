/* Darb | درب – browser client */
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = {
  ar: { title: 'درب | طريقك داخل المبنى', search: 'ابحث عن مكان...', calc: 'ابدأ الاتجاهات', acc: 'مسار لذوي الهمم', accHint: 'بدون سلالم متحركة، بالمصاعد فقط', hint: 'اضغط على نقطتين في الخريطة، أو اسحب وكبّر.',
    tRoute: 'المسار', tReports: 'البلاغات', tAdmin: 'الإحصائيات', report: 'بلّغ عن عائق', reports: 'البلاغات الحالية', send: 'أرسل البلاغ', stats: 'إحصائيات',
    login: 'تسجيل الدخول', register: 'حساب جديد', logout: 'تسجيل الخروج', guest: 'تصفح كزائر', yourname: 'اسمك', email: 'البريد الإلكتروني', password: 'كلمة المرور (8 أحرف على الأقل)', hello: 'أهلاً', signin: 'دخول',
    student: 'طالب', community: 'زائر', admin: 'أدمن', maint: 'صيانة', elev: 'مصعد معطل', closed: 'طريق مغلق', crowd: 'ازدحام', pending: 'قيد المراجعة', active: 'نشط', resolved: 'تم الحل', rejected: 'مرفوض',
    approve: 'اعتمد', reject: 'ارفض', solved: 'تم الحل', confirm: 'أكّد', expires: 'ينتهي بعد {h} ساعة', near: 'قرب',
    same: 'اختر مكانين مختلفين.', nopath: 'لا يوجد مسار متاح حالياً بسبب العوائق أو القيود.', m: 'متر', min: 'دقيقة', accBadge: 'لذوي الهمم', walkm: 'امشِ {m} متر', left: 'لف يسار', right: 'لف يمين',
    start: 'ابدأ من', arrive: 'وصول إلى', lift: 'المصعد', esc: 'السلم المتحرك', take: 'استخدم {x} من {a} إلى {b}',
    sent: 'تم إرسال البلاغ للمراجعة.', sentadm: 'تم تفعيل العائق مباشرة.', upd: 'تم التحديث. أعد حساب المسار.', none: 'لا توجد بلاغات.', totalUsers: 'المستخدمين', totalReports: 'البلاغات', topPlaces: 'أكتر الأماكن بلاغات', welcome: 'أهلاً بيك',
    e_demo_mode: 'نسخة العرض لا تدعم الحسابات أو البلاغات.', e_invalid_credentials: 'البريد أو كلمة المرور غير صحيحة.', e_email_taken: 'البريد ده مسجّل بالفعل.', e_invalid_input: 'راجع البيانات المدخلة.', e_duplicate: 'البلاغ ده موجود بالفعل.', e_unauthorized: 'سجّل الدخول الأول.', e_forbidden: 'مش مسموح لك بالعملية دي.', e_not_found: 'غير موجود.', e_server_error: 'حصل خطأ في السيرفر.' },
  en: { title: 'Darb | Indoor Navigation', search: 'Search for a place...', calc: 'Get directions', acc: 'Accessible route', accHint: 'No escalators, lifts only', hint: 'Tap two points on the map, or drag and zoom.',
    tRoute: 'Route', tReports: 'Reports', tAdmin: 'Statistics', report: 'Report an obstacle', reports: 'Current reports', send: 'Submit report', stats: 'Statistics',
    login: 'Sign in', register: 'Create account', logout: 'Sign out', guest: 'Continue as guest', yourname: 'Your name', email: 'Email', password: 'Password (min 8 characters)', hello: 'Hello', signin: 'Sign in',
    student: 'Student', community: 'Visitor', admin: 'Admin', maint: 'Maintenance', elev: 'Lift out of order', closed: 'Road closed', crowd: 'Crowded', pending: 'Pending', active: 'Active', resolved: 'Resolved', rejected: 'Rejected',
    approve: 'Approve', reject: 'Reject', solved: 'Resolved', confirm: 'Confirm', expires: 'expires in {h} h', near: 'near',
    same: 'Pick two different places.', nopath: 'No route available right now because of obstacles or restrictions.', m: 'm', min: 'min', accBadge: 'Accessible', walkm: 'Walk {m} m', left: 'Turn left', right: 'Turn right',
    start: 'Start at', arrive: 'Arrive at', lift: 'the lift', esc: 'the escalator', take: 'Take {x} from {a} to {b}',
    sent: 'Report sent for review.', sentadm: 'Obstacle activated immediately.', upd: 'Updated. Recalculate the route.', none: 'No reports.', totalUsers: 'Users', totalReports: 'Reports', topPlaces: 'Most reported places', welcome: 'Welcome',
    e_demo_mode: 'Accounts are disabled in this public demo.', e_invalid_credentials: 'Wrong email or password.', e_email_taken: 'This email is already registered.', e_invalid_input: 'Please check the entered data.', e_duplicate: 'This report already exists.', e_unauthorized: 'Please sign in first.', e_forbidden: 'You are not allowed to do that.', e_not_found: 'Not found.', e_server_error: 'Server error.' }
};
Object.assign(T.ar, { editMap: 'تحرير خريطة المبنى', e_invalid_map: 'بيانات الخريطة غير صالحة. اضغط فحص وراجع.', e_not_connected: 'مينفعش النشر: فيه أماكن غير متصلة بباقي الشبكة.', nomap: 'المبنى ده لسه مفيهوش خريطة.', venues: 'المباني', published: 'منشور', draft: 'مسودة', places: 'مكان', publish: 'انشر', unpublish: 'إخفاء', adminEmail: 'إيميل مدير المبنى', addAdmin: 'إضافة مدير', newVenue: 'مبنى جديد', nameAr: 'الاسم بالعربي', nameEn: 'الاسم بالإنجليزي', create: 'إنشاء', adminAdded: 'تمت إضافة المدير.', venueDone: 'تم التحديث.', e_slug_taken: 'الاسم المختصر مستخدم بالفعل.', e_user_not_found: 'مفيش مستخدم بالإيميل ده.', forgot: 'نسيت كلمة المرور؟', sendLink: 'أرسل رابط الاستعادة', resetBtn: 'تعيين كلمة المرور', newPw: 'كلمة المرور الجديدة (8 أحرف على الأقل)', back: 'رجوع', forgotSent: 'لو الإيميل مسجّل عندنا، هيوصلك رابط الاستعادة خلال دقايق.', resetOk: 'تم تغيير كلمة المرور. سجّل الدخول بها.', verifyMsg: 'أكّد بريدك الإلكتروني (شيّك على الإيميل) عشان تقدر تبلّغ وتأكّد البلاغات.', resend: 'أعد الإرسال', verifyOk: 'تم تأكيد بريدك الإلكتروني ✓', verifySent: 'بعتنا لك رابط التأكيد على الإيميل.', e_too_many_requests: 'محاولات كتير. جرّب بعد شوية.', e_email_not_verified: 'لازم تأكّد بريدك الإلكتروني الأول.', e_invalid_token: 'الرابط غير صالح أو منتهي.' });
Object.assign(T.en, { editMap: 'Edit building map', e_invalid_map: 'The map data is invalid. Run Check and review.', e_not_connected: 'Cannot publish: some places are not connected to the rest of the network.', nomap: 'This building has no map yet.', venues: 'Buildings', published: 'Published', draft: 'Draft', places: 'places', publish: 'Publish', unpublish: 'Unpublish', adminEmail: 'Building admin email', addAdmin: 'Add admin', newVenue: 'New building', nameAr: 'Arabic name', nameEn: 'English name', create: 'Create', adminAdded: 'Admin added.', venueDone: 'Updated.', e_slug_taken: 'That short name is already used.', e_user_not_found: 'No user with that email.', forgot: 'Forgot password?', sendLink: 'Send reset link', resetBtn: 'Set password', newPw: 'New password (min 8 characters)', back: 'Back', forgotSent: 'If that email is registered, a reset link is on its way.', resetOk: 'Password changed. Please sign in.', verifyMsg: 'Please confirm your email (check your inbox) to report and confirm obstacles.', resend: 'Resend', verifyOk: 'Email confirmed ✓', verifySent: 'We sent a confirmation link to your email.', e_too_many_requests: 'Too many attempts. Try again later.', e_email_not_verified: 'Please confirm your email first.', e_invalid_token: 'This link is invalid or has expired.' });

Object.assign(T.ar, { pilotNotice: 'خريطة معاد رسمها تخطيطيًا استنادًا إلى دليل المستوى E الرسمي المنشور من مكتبة الإسكندرية. مواضع النقاط وشبكة الممرات تقريبية وليست رفعًا هندسيًا أو مسحًا ميدانيًا؛ لا تعتمد عليها للتنقل الفعلي أو الإتاحة. مسار ذوي الهمم والبلاغات معطّلان حتى التحقق الميداني وموافقة المكتبة.', pilotRouteBadge: 'مسار تخطيطي — غير معتمد ميدانيًا', pilotWalk: 'اتبع الخط التخطيطي على الخريطة حتى نقطة الانعطاف التالية' });
Object.assign(T.en, { pilotNotice: 'A schematic redraw based on the Bibliotheca Alexandrina official public E-level guide. Point positions and aisle connections are approximate, not an architectural survey or field verification. Do not rely on this map for real navigation or accessibility. Accessible routing and obstacle reports remain disabled pending an on-site survey and venue approval.', pilotRouteBadge: 'Schematic route — not field-verified', pilotWalk: 'Follow the schematic line on the map to the next turn' });
Object.assign(T.ar, { nearest: 'الأقرب إليك:', nearRestroom: 'دورة مياه', nearAccRestroom: 'دورة مياه لذوي الهمم', nearEntrance: 'مدخل', nearFood: 'أكل وشرب', nearNone: 'مفيش مكان من النوع ده متاح.', nearestIs: 'الأقرب:', share: 'مشاركة المسار', copied: 'تم نسخ الرابط.', routeChanged: 'المسار اتغيّر بسبب بلاغ جديد.', youAreHere: 'أنت هنا:', qrBtn: 'أكواد QR للأماكن', qrTitle: 'أكواد QR للأماكن', qrHint: 'اطبع الأكواد وعلّقها في أماكنها. لما حد يمسحها بكاميرا الموبايل، بيفتح التطبيق وبيبدأ المسار من مكانه.', qrNeedSave: 'بعض الأماكن ملهاش كود. افتح المحرر واحفظ الخريطة مرة عشان تتولد أكوادها.', qrLocal: 'تنبيه: الأكواد بتشاور على عنوان الجهاز الحالي (localhost). افتح التطبيق من رابطه النهائي قبل الطباعة.', print: 'طباعة', close: 'إغلاق' });
Object.assign(T.en, { nearest: 'Nearest to you:', nearRestroom: 'Restroom', nearAccRestroom: 'Accessible restroom', nearEntrance: 'Entrance', nearFood: 'Food & drink', nearNone: 'No place of that kind is available.', nearestIs: 'Nearest:', share: 'Share route', copied: 'Link copied.', routeChanged: 'Your route changed because of a new report.', youAreHere: 'You are here:', qrBtn: 'QR codes for places', qrTitle: 'QR codes for places', qrHint: 'Print the codes and put them at their places. Scanning one with a phone camera opens the app with the route starting from there.', qrNeedSave: 'Some places have no code yet. Open the editor and save the map once to generate them.', qrLocal: 'Note: the codes point to this device (localhost). Open the app from its final URL before printing.', print: 'Print', close: 'Close' });
Object.assign(T.ar, { iosInstall: 'على الآيفون: افتح الموقع في Safari، اضغط زر المشاركة ⬆️ ثم اختر إضافة إلى الشاشة الرئيسية.', install: '📲 ثبّت التطبيق', installHelpAndroid: 'لتثبيت درب على Android: افتح الرابط في Chrome، اضغط ⋮ ثم اختر تثبيت التطبيق أو Add to Home screen.', installHelpDesktop: 'لتثبيت درب على الكمبيوتر: افتح الموقع في Chrome أو Edge، ثم اختر Install Darb من قائمة المتصفح أو أيقونة التثبيت بجوار شريط العنوان.', installHelpMac: 'على Mac: افتح الموقع في Safari، ثم من File اختر Add to Dock لإضافته كتطبيق.', installHelpOther: 'لأفضل تجربة تثبيت، افتح رابط درب في Chrome أو Microsoft Edge على الكمبيوتر، أو Chrome على Android، ثم اختر Install app / Add to Home screen.', offlineMsg: 'أنت غير متصل بالإنترنت. بتشوف آخر بيانات محفوظة، والمسارات شغالة.', e_offline: 'لا يوجد اتصال بالإنترنت.', users: 'المستخدمون', activity: 'سجل العمليات', searchUsers: 'ابحث بالاسم أو الإيميل...', block: 'حظر', unblock: 'إلغاء الحظر', blocked: 'محظور', e_account_blocked: 'الحساب ده محظور. تواصل مع الإدارة.', e_last_admin: 'مينفعش: ده آخر أدمن نشط.',
  a_report_status: 'غيّر حالة بلاغ', a_venue_create: 'أنشأ مبنى', a_venue_publish: 'نشر مبنى', a_venue_unpublish: 'أخفى مبنى', a_venue_rename: 'غيّر اسم مبنى', a_map_save: 'حفظ خريطة', a_admin_add: 'أضاف مدير مبنى', a_admin_remove: 'أزال مدير مبنى', a_user_block: 'حظر مستخدم', a_user_unblock: 'ألغى حظر', a_user_role: 'غيّر صلاحية', speak: 'اقرأ الاتجاهات', stopSpeak: 'إيقاف الصوت', noVoice: 'جهازك مفيهوش صوت عربي. ممكن تضيفه من إعدادات اللغة.', ok: 'تم' });
Object.assign(T.en, { iosInstall: 'On iPhone: open Darb in Safari, tap Share ⬆️, then choose Add to Home Screen.', install: '📲 Install app', installHelpAndroid: 'To install Darb on Android: open this site in Chrome, tap ⋮, then choose Install app or Add to Home screen.', installHelpDesktop: 'To install Darb on your computer: open this site in Chrome or Edge, then choose Install Darb from the browser menu or the install icon near the address bar.', installHelpMac: 'On Mac: open this site in Safari, then choose File → Add to Dock.', installHelpOther: 'For the best install experience, open Darb in Chrome or Microsoft Edge on desktop, or Chrome on Android, then choose Install app / Add to Home screen.', offlineMsg: 'You are offline. Showing the last saved data; routing still works.', e_offline: 'No internet connection.', users: 'Users', activity: 'Activity log', searchUsers: 'Search by name or email...', block: 'Block', unblock: 'Unblock', blocked: 'Blocked', e_account_blocked: 'This account is blocked. Contact the administrators.', e_last_admin: 'Not allowed: this is the last active admin.',
  a_report_status: 'changed a report', a_venue_create: 'created a building', a_venue_publish: 'published a building', a_venue_unpublish: 'hid a building', a_venue_rename: 'renamed a building', a_map_save: 'saved a map', a_admin_add: 'added a building admin', a_admin_remove: 'removed a building admin', a_user_block: 'blocked a user', a_user_unblock: 'unblocked a user', a_user_role: 'changed a role', speak: 'Read directions aloud', stopSpeak: 'Stop audio', noVoice: 'This device has no Arabic voice installed. You can add one in the language settings.', ok: 'OK' });

Object.assign(T.ar, { exportData: 'تنزيل بياناتي', privacy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', deleteAccount: 'حذف الحساب', deleteTitle: 'حذف حساب درب', deleteExplain: 'سيتم حذف حسابك وبياناتك المرتبطة به، بما فيها المفضلة والبلاغات والتصويتات. الإجراء نهائي ولا يمكن التراجع عنه.', currentPassword: 'كلمة المرور الحالية للتأكيد', confirmDelete: 'تأكيد حذف الحساب نهائيًا', cancel: 'إلغاء', deleteDone: 'تم حذف الحساب وبياناته.', e_last_admin: 'لا يمكن حذف آخر حساب مدير نشط. أضف مديرًا آخر أولًا.', e_terms_required: 'يجب الموافقة على شروط الاستخدام وسياسة الخصوصية لإنشاء حساب.', e_export_failed: 'تعذر تنزيل بياناتك. حاول مرة أخرى.', exportDone: 'بدأ تنزيل ملف بياناتك.', termsConsentStart: 'أوافق على', termsConsentJoin: 'وأقر بقراءة', e_backup_unavailable: 'النسخ الاحتياطي غير متاح حاليًا.' });
Object.assign(T.en, { exportData: 'Download my data', privacy: 'Privacy policy', terms: 'Terms of use', deleteAccount: 'Delete account', deleteTitle: 'Delete your Darb account', deleteExplain: 'Your account and associated data, including favourites, reports and votes, will be deleted. This action is permanent.', currentPassword: 'Current password to confirm', confirmDelete: 'Permanently delete account', cancel: 'Cancel', deleteDone: 'Your account and data have been deleted.', e_last_admin: 'The last active administrator cannot delete this account. Add another administrator first.', e_terms_required: 'You must accept the Terms of Use and acknowledge the Privacy Policy to create an account.', e_export_failed: 'Could not export your data. Please try again.', exportDone: 'Your data export has started.', termsConsentStart: 'I agree to the', termsConsentJoin: 'and acknowledge the', e_backup_unavailable: 'Backups are not available right now.' });

let D, tok = localStorage.getItem('tok') || '';
const S = { venue: 0, venues: [], demoMode: false, lang: localStorage.getItem('lang') || 'ar', user: null, O: [], fav: [], stats: null, tab: 'route', rtype: 'maint', from: 0, to: 0, route: null, view: 2, mode: 'login', gp: 0 };
/* ---------- bottom sheet (phones) ---------- */
const isMobile = () => matchMedia('(max-width:860px)').matches;
const sheetPx = (st) => (st === 'peek' ? 150 : st === 'half' ? Math.round(innerHeight * 0.5) : Math.round(innerHeight * 0.86));
function setSheet(st) {
  const root = document.documentElement.style;
  if (!isMobile()) { root.removeProperty('--sheet-vis'); S.inset = 0; S.sheet = null; return; }
  S.sheet = st; S.inset = sheetPx(st); root.setProperty('--sheet-vis', S.inset + 'px');
}
(function sheetGestures() {
  const g = $('grab'), panel = document.querySelector('.panel'); let y0 = 0, h0 = 0, t0 = 0, moving = false, h = 0;
  g.addEventListener('pointerdown', (e) => { moving = true; y0 = e.clientY; h0 = sheetPx(S.sheet || 'peek'); h = h0; t0 = e.timeStamp; g.setPointerCapture(e.pointerId); panel.classList.add('drag'); });
  g.addEventListener('pointermove', (e) => { if (!moving) return; h = Math.min(sheetPx('full'), Math.max(sheetPx('peek'), h0 + (y0 - e.clientY))); document.documentElement.style.setProperty('--sheet-vis', h + 'px'); S.inset = h; });
  const end = (e) => {
    if (!moving) return; moving = false; panel.classList.remove('drag');
    const states = ['peek', 'half', 'full'], dy = y0 - e.clientY, v = dy / Math.max(1, e.timeStamp - t0), target = h + v * 120;   // a quick flick carries on
    let best = states.reduce((a, s) => (Math.abs(sheetPx(s) - target) < Math.abs(sheetPx(a) - target) ? s : a));
    if (Math.abs(dy) < 6) best = S.sheet === 'peek' ? 'half' : 'peek';                  // a tap toggles
    setSheet(best); if (S.route && S.route.nodes) fitRoute();
  };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  panel.addEventListener('focusin', (e) => { if (isMobile() && S.sheet === 'peek' && e.target.matches('input,select')) setSheet('half'); });
})();
const planCache = new Map();
/** Floor-plan images need the auth header (drafts are private), so fetch them and cache an object URL. */
function planUrl(v, f, ver) {
  const k = `${v}:${f}:${ver}`; if (planCache.has(k)) return planCache.get(k);
  planCache.set(k, null);
  fetch(`/api/venues/${v}/plan/${f}`, { headers: tok ? { Authorization: 'Bearer ' + tok } : {} }).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) { planCache.set(k, URL.createObjectURL(b)); map(); if (window.edRedraw) window.edRedraw(); } });
  return null;
}
const isSuper = () => S.user?.role === 'admin';
const canMgr = () => !!S.user && (isSuper() || S.user.manages.includes(S.venue));
const vn = (v) => (S.lang === 'en' ? v.name_en : v.name_ar);
const isBibalexPilot = () => S.venues.some((v) => v.id === S.venue && v.slug === 'bibalex-e-pilot');
const t = (k) => (T[S.lang] || T.ar)[k] || k;
const PN = (i) => D.P[i][S.lang === 'en' ? 0 : 1], lab = (i) => PN(i) + ' · ' + D.floors[D.P[i][2]];
const ICON = { walk: '🚶', left: '↰', right: '↱', lift: '🛗', esc: '↗' };

async function api(path, method = 'GET', body) {
  let r;
  try { r = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json', ...(tok && { Authorization: 'Bearer ' + tok }) }, body: body && JSON.stringify(body) }); } catch { throw new Error('offline'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'server_error');
  return j;
}
/** Signing in/out clears the service worker's cached API data (private data must not outlive the session). */
function clearApiCache() {
  const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
  if (!sw) return Promise.resolve();
  return new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(); sw.postMessage('clear-api', [ch.port2]); setTimeout(res, 800); });
}
/** After the cache was cleared, store the current building again so the app still opens offline. */
async function warmCache() {
  const h = tok ? { Authorization: 'Bearer ' + tok } : {};
  try { await fetch(`/api/venues/${S.venue}/map`, { headers: h }); for (const f of D.plans || []) await fetch(`/api/venues/${S.venue}/plan/${f}`, { headers: h }); } catch { /* offline */ }
}
let toastTimer;
function toast(msg, ms = 3200) { const e = $('toast'); e.textContent = msg; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (e.hidden = true), ms); }
const oops = (e) => { if (e.message === 'unauthorized') openAuth('login'); toast(t('e_' + e.message)); };
async function load() {
  try { S.venues = (await api('venues')).venues; } catch { /* keep the previous list */ }
  try { S.O = (await api('reports?venue=' + S.venue)).reports; } catch { S.O = []; }
  try { S.stats = canMgr() ? await api('stats?venue=' + S.venue) : null; } catch { S.stats = null; }
  try { S.fav = S.user ? (await api('favorites?venue=' + S.venue)).favorites : []; } catch { S.fav = []; }
}

/* ---------- texts, header, tabs ---------- */
function texts() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'en' ? 'ltr' : 'rtl'; document.title = t('title');
  document.querySelectorAll('[data-i]').forEach((e) => (e.textContent = t(e.dataset.i)));
  document.querySelectorAll('[data-ph]').forEach((e) => (e.placeholder = t(e.dataset.ph)));
  $('lang').textContent = S.lang === 'en' ? 'العربية' : 'EN';
  $('map').setAttribute('aria-label', t('title'));
}
function header() {
  const u = S.user;
  const pilot = isBibalexPilot();
  $('pilotNotice').hidden = !pilot;
  $('pilotSource').hidden = !pilot;
  $('acct').hidden = S.demoMode;
  $('favbtn').hidden = S.demoMode;
  $('acc').disabled = pilot;
  if (pilot) $('acc').checked = false;
  $('acct').innerHTML = u ? `<span class="av">${esc(u.name.trim()[0] || '?').toUpperCase()}</span>${esc(u.name)}` : esc(t('signin'));
  $('who').innerHTML = u ? `<b>${esc(u.name)}</b><small>${esc(u.email)} · ${t(u.role)}</small>` : '';
  if (!u) $('menu').hidden = true;
  $('venue').innerHTML = S.venues.map((v) => `<option value="${v.id}">${esc(vn(v))}${v.published ? '' : ' (' + t('draft') + ')'}</option>`).join('');
  $('venue').value = S.venue; $('venue').hidden = S.venues.length < 2;
  $('nomap').hidden = D.P.length > 0;
  $('vbar').hidden = !(u && !u.verified);
}
function tabs() {
  const list = [['route', 'tRoute'], ...(!isBibalexPilot() && !S.demoMode ? [['reports', 'tReports']] : []), ...(!S.demoMode && canMgr() ? [['admin', 'tAdmin']] : [])];
  if (!list.some((x) => x[0] === S.tab)) S.tab = 'route';
  $('tabs').innerHTML = list.map(([k, l]) => `<button role="tab" class="${S.tab === k ? 'on' : ''}" data-k="${k}">${t(l)}</button>`).join('');
  $('tabs').querySelectorAll('button').forEach((b) => (b.onclick = () => { S.tab = b.dataset.k; tabs(); if (isMobile() && S.sheet === 'peek') setSheet('half'); if (S.tab === 'admin') adminData(); }));
  ['route', 'reports', 'admin'].forEach((k) => ($('t-' + k).hidden = S.tab !== k));
}

/* ---------- route tab ---------- */
function fill() {
  const q = $('q').value.trim().toLowerCase(), keep = new Set([S.from, S.to, +$('re').value || 0]);
  const hay = (i) => `${D.P[i][0]} ${D.P[i][1]} ${D.floors[D.P[i][2]]}`.toLowerCase();   // searches both languages
  const items = D.P.map((p, i) => i).filter((i) => !q || hay(i).includes(q) || keep.has(i)).sort((a, b) => D.P[a][2] - D.P[b][2]).map((i) => `<option value="${i}">${esc(lab(i))}</option>`).join('');
  const re = +$('re').value;
  $('from').innerHTML = items; $('to').innerHTML = items;
  $('from').value = S.from; $('to').value = S.to;
  if (!$('re').options.length) $('re').innerHTML = D.P.map((p, i) => i).sort((a, b) => D.P[a][2] - D.P[b][2]).map((i) => `<option value="${i}">${esc(lab(i))}</option>`).join('');
  else { const keepRe = $('re').value; $('re').innerHTML = D.P.map((p, i) => i).sort((a, b) => D.P[a][2] - D.P[b][2]).map((i) => `<option value="${i}">${esc(lab(i))}</option>`).join(''); $('re').value = keepRe; }
}
function favUI() {
  $('favs').innerHTML = S.fav.map((p) => `<button data-fp="${p}" class="${S.to === p ? 'on' : ''}">★ ${esc(PN(p))}</button>`).join('');
  $('favs').querySelectorAll('button').forEach((b) => (b.onclick = () => { setSel('to', +b.dataset.fp); }));
  $('favbtn').textContent = S.fav.includes(S.to) ? '★' : '☆';
}
const NEAR = [['🚻', 'nearRestroom', ['wc', 'wca']], ['♿', 'nearAccRestroom', ['wca']], ['🚪', 'nearEntrance', ['ent']], ['🍴', 'nearFood', ['food', 'shop']]];
function nearUI() {
  $('near').innerHTML = NEAR.map(([i, k], n) => `<button data-n="${n}">${i} ${t(k)}</button>`).join('');
  $('near').querySelectorAll('button').forEach((b) => (b.onclick = () => goNearest(+b.dataset.n)));
}
function goNearest(n) {
  if (!D.P.length) return;
  const types = NEAR[n][2], cand = D.P.map((p, i) => i).filter((i) => types.includes(D.P[i][4]) && i !== S.from);
  const k = cand.length ? Routing.nearest(D, S.O, D.P[S.from][3], cand.map((i) => D.P[i][3]), $('acc').checked) : -1;
  if (k < 0) return toast(t('nearNone'));
  S.to = cand[k]; $('q').value = ''; fill(); favUI(); calc(); toast(`${t('nearestIs')} ${PN(S.to)} · ${D.floors[D.P[S.to][2]]}`);
}
function speak() {
  const synth = window.speechSynthesis; if (!synth) return;
  if (synth.speaking) { synth.cancel(); return; }
  const prefix = S.lang === 'en' ? 'en' : 'ar', voices = synth.getVoices(), voice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (voices.length && !voice) toast(t('noVoice'));
  (S.speech || []).forEach((text) => { const u = new SpeechSynthesisUtterance(text); u.lang = voice ? voice.lang : prefix === 'en' ? 'en-US' : 'ar-SA'; if (voice) u.voice = voice; synth.speak(u); });
}
function shareUrl() {
  const v = S.venues.find((x) => x.id === S.venue), u = new URL(location.origin + '/');
  u.searchParams.set('v', v.slug); if (D.P[S.from][5]) u.searchParams.set('at', D.P[S.from][5]); if (D.P[S.to][5]) u.searchParams.set('to', D.P[S.to][5]); if ($('acc').checked) u.searchParams.set('acc', '1');
  return u.toString();
}
async function share() {
  const url = shareUrl();
  try { if (navigator.share) await navigator.share({ title: t('title'), url }); else { await navigator.clipboard.writeText(url); toast(t('copied')); } } catch { /* cancelled */ }
}
/** Re-run the current route after new reports arrive; true if it changed. */
function recalc() {
  const L = S.last; if (!L || !S.route || !S.route.nodes) return false;
  const r = Routing.route(D, S.O, D.P[L.from][3], D.P[L.to][3], L.acc);
  if (r && JSON.stringify(r.nodes) === JSON.stringify(S.route.nodes)) return false;
  if (r) { r.accessible = L.acc; S.route = r; } else S.route = 'none';
  result(); floors(); map(); return true;
}
function result() {
  const box = $('result'), r = S.route;
  if (!r) { box.hidden = true; return; }
  if (r === 'same' || r === 'none') { box.hidden = false; box.className = 'result err'; box.textContent = t(r === 'same' ? 'same' : 'nopath'); return; }
  const schematic = isBibalexPilot();
  const steps = Routing.directions(D, r);
  const rows = [[ICON.walk, `${t('start')} ${lab(S.from)}`], ...steps.map((x) => x.t === 'walk' ? [ICON.walk, schematic ? t('pilotWalk') : t('walkm').replace('{m}', x.m)] : x.t === 'turn' ? [ICON[x.d], t(x.d)] : [ICON[x.t], t('take').replace('{x}', t(x.t)).replace('{a}', D.floors[x.from]).replace('{b}', D.floors[x.to])]), ['📍', `${t('arrive')} ${lab(S.to)}`]];
  box.hidden = false; box.className = 'result';
  const pills = schematic ? `<span class="pill">${t('pilotRouteBadge')}</span>` : `<span class="pill">${r.metres} ${t('m')}</span><span class="pill">~${Math.max(1, Math.round(r.metres / 72))} ${t('min')}</span>${r.accessible ? `<span class="pill o">♿ ${t('accBadge')}</span>` : ''}`;
  box.innerHTML = `<div class="pills">${pills}</div><ol class="steps">${rows.map(([i, x]) => `<li><span class="ic">${i}</span><span>${esc(x)}</span></li>`).join('')}</ol><div class="row2"><button class="btn sm s" id="share">🔗 ${t('share')}</button>${window.speechSynthesis ? `<button class="btn sm s" id="speak">🔊 ${t('speak')}</button>` : ''}</div>`;
  S.speech = rows.map(([, x]) => x);
  $('share').onclick = share; if ($('speak')) $('speak').onclick = speak;
}
function setSel(which, p) {
  S[which] = p; S.route = null; $('q').value = ''; fill(); favUI(); result(); floors(); map();
}
function calc() {
  if (!D.P.length) return;
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (S.from === S.to) { S.route = 'same'; result(); return; }
  const r = Routing.route(D, S.O, D.P[S.from][3], D.P[S.to][3], $('acc').checked);
  if (!r) { S.route = 'none'; result(); floors(); map(); return; }
  setSheet('half');   // phones: show the steps, map refits above the sheet
  r.accessible = $('acc').checked; S.route = r; S.last = { from: S.from, to: S.to, acc: r.accessible }; S.view = D.N[r.nodes[0]][0];
  result(); floors(); map(); fitRoute();
  if (isMobile()) { const pn = document.querySelector('.panel'); pn.scrollTo({ top: Math.max(0, $('result').offsetTop - 64), behavior: 'smooth' }); }   // bring the steps into view
}

/* ---------- map (pan / zoom) ---------- */
const svg = $('map'); let vb = { x: 0, y: 0, w: 1, h: 1 };
let mkQueued = false;
const setVB = () => {
  svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); svg.classList.toggle('zoomed', vb.w < D.W * 0.4);
  if (!mkQueued) { mkQueued = true; requestAnimationFrame(() => { mkQueued = false; markers(); }); }
};
function fitBox(x0, y0, x1, y1, pad = 20) {
  const W = svg.clientWidth || 1, Hh = svg.clientHeight || 1, vis = Math.max(120, Hh - (S.inset || 0));   // map area not covered by the bottom sheet
  const r = Math.max((x1 - x0 + pad * 2) / W, (y1 - y0 + pad * 2) / vis);
  vb = { x: (x0 + x1) / 2 - (W * r) / 2, y: (y0 + y1) / 2 - (vis * r) / 2, w: W * r, h: Hh * r }; setVB();
}
const fitAll = () => fitBox(0, 0, D.W, D.H, 10);
function fitRoute() {
  const pts = S.route && S.route.nodes ? S.route.nodes.map((n) => D.N[n]).filter((n) => n[0] === S.view) : [];
  if (!pts.length) return fitAll();
  fitBox(Math.min(...pts.map((p) => p[1])), D.H - Math.max(...pts.map((p) => p[2])), Math.max(...pts.map((p) => p[1])), D.H - Math.min(...pts.map((p) => p[2])), 30);
}
function zoomAt(f, cx, cy) {
  const p = svg.createSVGPoint(); p.x = cx; p.y = cy; const q = p.matrixTransform(svg.getScreenCTM().inverse());
  const w = Math.min(D.W * 1.3, Math.max(D.W / 14, vb.w / f)), k = w / vb.w;
  vb = { x: q.x - (q.x - vb.x) * k, y: q.y - (q.y - vb.y) * k, w, h: vb.h * k }; setVB();
}
function map() {
  const seg = (a, b) => `M${a[1]},${D.H - a[2]}L${b[1]},${D.H - b[2]}`;
  let bg = '', rt = '';
  D.E.forEach((e) => { const a = D.N[e[0]]; if (e[3] === 0 && a[0] === S.view) bg += seg(a, D.N[e[1]]); });
  const R = S.route;
  if (R && R.edges) R.edges.forEach((ei, k) => { const a = D.N[R.nodes[k]], b = D.N[R.nodes[k + 1]]; if (D.E[ei][3] === 0 && a[0] === S.view) rt += seg(a, b); });
  const pilotPlan = isBibalexPilot() && S.view === 0 ? '/data/bibalex-e-level.svg' : null;
  const planSrc = pilotPlan || (D.plans && D.plans.includes(S.view) ? planUrl(S.venue, S.view, D.version) : null);
  let h = (planSrc ? `<image href="${planSrc}" x="0" y="0" width="${D.W}" height="${D.H}" preserveAspectRatio="none" opacity="${pilotPlan ? '1' : '.85'}"/>` : '') + (pilotPlan ? '' : `<path class="rm" d="${(D.spaces && D.spaces[S.view]) || ''}"/>`) + `<path class="bg" d="${bg}"/>`;
  if (rt) h += `<path class="rtc" d="${rt}"/><path class="rt" d="${rt}"/>`;
  S.O.filter((o) => o.status === 'active' && D.P[o.place][2] === S.view).forEach((o) => { const n = D.N[D.P[o.place][3]]; h += `<circle class="ob" cx="${n[1]}" cy="${D.H - n[2]}" r="${Routing.RAD[o.type] || 15}"/>`; });
  h += '<g id="mk"></g>';
  svg.innerHTML = h; markers();
}
/** Markers keep a constant on-screen size, whatever the zoom level. */
function markers() {
  const g = $('mk'); if (!g) return;
  const k = vb.w / (svg.clientWidth || 900); let h = '';
  D.P.forEach((p, i) => {
    if (p[2] !== S.view) return;
    const n = D.N[p[3]], c = i === S.from ? 'a' : i === S.to ? 'b' : S.fav.includes(i) ? 'fv' : '', sel = c === 'a' || c === 'b', r = (sel ? 10 : 6) * k;
    h += `<g class="pm ${p[4]} ${c}" data-p="${i}" tabindex="0" role="button" aria-label="${esc(PN(i))}${i === S.from ? ' — ' + esc(t('start')) : i === S.to ? ' — ' + esc(t('arrive')) : ''}" transform="translate(${n[1]},${D.H - n[2]})"><circle class="hit" r="${16 * k}"/><circle r="${r}"/>${sel ? `<text class="ltr" y="${3.6 * k}" style="font-size:${11 * k}px">${c.toUpperCase()}</text>` : ''}<text class="lb" y="${-(r + 3 * k)}" style="font-size:${11 * k}px;stroke-width:${3 * k}px">${esc(p[S.lang === 'en' ? 0 : 1])}</text></g>`;
  });
  g.innerHTML = h;
}
function floors() {
  const used = new Set(S.route && S.route.nodes ? S.route.nodes.map((n) => D.N[n][0]) : []);
  $('fl').innerHTML = D.floors.map((f, i) => `<button class="${S.view === i ? 'on' : ''} ${used.has(i) ? 'hit' : ''}" data-f="${i}">${esc(f)}</button>`).reverse().join('');
  $('fl').querySelectorAll('button').forEach((b) => (b.onclick = () => { S.view = +b.dataset.f; floors(); map(); fitRoute(); }));
}
(function gestures() {
  const ptrs = new Map(); let moved = 0, target = null, last = 0;
  svg.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 1) { moved = 0; target = e.target.closest('[data-p]'); } else target = null; last = pinchDist(); });
  const pinchDist = () => { const v = [...ptrs.values()]; return v.length === 2 ? Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) : 0; };
  addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const [px, py] = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const d = pinchDist(), v = [...ptrs.values()]; if (last) zoomAt(d / last, (v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2); last = d; moved = 99; return; }
    moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
    if (moved > 6) { const m = svg.getScreenCTM(); vb.x -= (e.clientX - px) / m.a; vb.y -= (e.clientY - py) / m.d; setVB(); }
  });
  const up = (e) => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (!ptrs.size && moved <= 6 && target) setSel(S.gp++ % 2 ? 'to' : 'from', +target.dataset.p); };
  addEventListener('pointerup', up); addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
  svg.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  svg.addEventListener('keydown', (e) => {
    const marker = e.target.closest('[data-p]');
    if (marker && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSel(S.gp++ % 2 ? 'to' : 'from', Number(marker.dataset.p)); return; }
    if (e.target !== svg) return;
    const step = Math.max(12, vb.w * 0.08);
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) { e.preventDefault(); vb.x += e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0; vb.y += e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0; setVB(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(1.2, svg.getBoundingClientRect().left + svg.clientWidth/2, svg.getBoundingClientRect().top + svg.clientHeight/2); }
    else if (e.key === '-') { e.preventDefault(); zoomAt(1/1.2, svg.getBoundingClientRect().left + svg.clientWidth/2, svg.getBoundingClientRect().top + svg.clientHeight/2); }
    else if (e.key === 'Home') { e.preventDefault(); fitRoute(); }
  });
})();

/* ---------- reports tab ---------- */
function types() {
  $('types').innerHTML = ['maint', 'elev', 'closed', 'crowd'].map((k) => `<button data-k="${k}" class="${S.rtype === k ? 'on' : ''}">${t(k)}</button>`).join('');
  $('types').querySelectorAll('button').forEach((b) => (b.onclick = () => { S.rtype = b.dataset.k; types(); }));
}
function list() {
  const adm = S.user?.role === 'admin';
  $('list').innerHTML = S.O.length ? S.O.map((o) => {
    const acts = adm ? (o.status === 'pending' ? `<button class="btn sm" data-a="active" data-i="${o.id}">${t('approve')}</button><button class="btn sm d" data-a="rejected" data-i="${o.id}">${t('reject')}</button>` : o.status === 'active' ? `<button class="btn sm s" data-a="resolved" data-i="${o.id}">${t('solved')}</button>` : '') : '';
    const vote = S.user && !o.mine && !o.voted && ['pending', 'active'].includes(o.status) ? `<button class="btn sm s" data-v="${o.id}">👍 ${t('confirm')}</button>` : '';
    const exp = o.expires_at && o.status === 'active' ? ' · ' + t('expires').replace('{h}', Math.max(1, Math.ceil((o.expires_at - Date.now()) / 3600e3))) : '';
    return `<div class="card"><b>${t(o.type)}</b> <span class="badge ${o.status}">${t(o.status)}</span><div class="mu">${t('near')} ${esc(lab(o.place))} · ${esc(o.user)}${exp}</div><div class="row"><span class="badge">👍 ${o.votes}</span>${vote}${acts}</div></div>`;
  }).join('') : `<p class="mu">${t('none')}</p>`;
  $('list').querySelectorAll('button').forEach((b) => (b.onclick = async () => {
    try { if (b.dataset.v) await api('reports/' + b.dataset.v + '/vote', 'POST'); else await api('reports/' + b.dataset.i, 'PATCH', { status: b.dataset.a }); await load(); S.route = null; result(); render(); toast(t('upd')); } catch (e) { oops(e); }
  }));
}
function statsUI() {
  const st = S.stats; if (!st) { $('statsbody').innerHTML = ''; return; }
  const n = (o, k) => (o && o[k]) || 0, sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), box = (l, v) => `<div><div class="mu">${l}</div><div class="big">${v}</div></div>`;
  $('statsbody').innerHTML = `<div class="grid">${st.users ? box(t('totalUsers'), sum(st.users)) : ''}${box(t('totalReports'), sum(st.status))}${['pending', 'active', 'resolved', 'rejected'].map((k) => box(t(k), n(st.status, k))).join('')}</div><h2>${t('topPlaces')}</h2>${st.topPlaces.map((x) => `<div class="card" style="margin-bottom:6px;display:flex;justify-content:space-between"><span>${esc(lab(x.place))}</span><span class="badge">${x.n}</span></div>`).join('') || '—'}`;
}

/* ---------- auth ---------- */
function authMode(m) {
  S.mode = m; const lr = m === 'login' || m === 'register';
  $('m-login').classList.toggle('on', m === 'login'); $('m-register').classList.toggle('on', m === 'register');
  document.querySelector('.seg').hidden = !lr;
  $('regf').hidden = m !== 'register'; $('legalConsent').checked = false; $('em').hidden = m === 'reset'; $('pw').hidden = m === 'forgot'; $('forgot').hidden = m !== 'login';
  $('pw').placeholder = t(m === 'reset' ? 'newPw' : 'password'); $('pw').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('guest').textContent = t(lr ? 'guest' : 'back');
  $('authgo').textContent = t({ login: 'login', register: 'register', forgot: 'sendLink', reset: 'resetBtn' }[m]); $('am').textContent = '';
}
function openAuth(m = 'login') { authMode(m); if (!$('authdlg').open) $('authdlg').showModal(); }
async function enter() {
  const m = S.mode, say = (k, ok) => { $('am').className = 'note ' + (ok ? 'ok' : 'er'); $('am').textContent = t(k); };
  try {
    if (m === 'forgot') { await api('forgot', 'POST', { email: $('em').value }); return say('forgotSent', true); }
    if (m === 'reset') { await api('reset', 'POST', { token: S.resetToken, password: $('pw').value }); $('pw').value = ''; S.resetToken = ''; authMode('login'); return say('resetOk', true); }
    const body = { email: $('em').value, password: $('pw').value };
    if (m === 'register') { if (!$('legalConsent').checked) return say('e_terms_required', false); body.name = $('nm').value; body.role = $('rl').value; body.termsAccepted = true; }
    const r = await api(m, 'POST', body);
    tok = r.token; localStorage.setItem('tok', tok); localStorage.setItem('user', JSON.stringify(r.user)); S.user = r.user; $('pw').value = ''; $('authdlg').close();
    await clearApiCache(); await warmCache(); await load(); render(); toast(r.verifyRequired ? t('verifySent') : `${t('welcome')} ${r.user.name}`);
  } catch (e) { say('e_' + e.message, false); }
}

/* ---------- wiring ---------- */
function venuesUI() {
  const box = $('venuebody');
  if (!isSuper()) { box.innerHTML = ''; return; }
  box.innerHTML = `<h2>${t('venues')}</h2>${S.venues.map((v) => `<div class="card" style="margin-bottom:8px"><b>${esc(vn(v))}</b> <span class="badge">${v.published ? t('published') : t('draft')}</span><div class="mu">/${esc(v.slug)} · ${v.places} ${t('places')}</div><div class="row"><button class="btn sm s" data-pub="${v.id}">${v.published ? t('unpublish') : t('publish')}</button><input class="field" style="flex:1;min-width:120px;padding:5px 8px" data-ae="${v.id}" placeholder="${t('adminEmail')}"><button class="btn sm" data-aa="${v.id}">${t('addAdmin')}</button></div></div>`).join('')}
    <div class="card"><b>${t('newVenue')}</b><input id="nvs" class="field" placeholder="slug (a-z 0-9 -)" style="margin-top:6px"><input id="nva" class="field" placeholder="${t('nameAr')}" style="margin-top:6px"><input id="nve" class="field" placeholder="${t('nameEn')}" style="margin-top:6px"><button class="btn" id="nvgo" style="margin-top:8px">${t('create')}</button></div>`;
  const done = async (msg) => { await load(); render(); adminData(); toast(t(msg)); };
  box.querySelectorAll('[data-pub]').forEach((b) => (b.onclick = async () => { const v = S.venues.find((x) => x.id === +b.dataset.pub); try { await api('venues/' + v.id, 'PATCH', { published: !v.published }); await done('venueDone'); } catch (e) { oops(e); } }));
  box.querySelectorAll('[data-aa]').forEach((b) => (b.onclick = async () => { try { await api(`venues/${b.dataset.aa}/admins`, 'POST', { email: box.querySelector(`[data-ae="${b.dataset.aa}"]`).value }); await done('adminAdded'); } catch (e) { oops(e); } }));
  $('nvgo').onclick = async () => { try { await api('venues', 'POST', { slug: $('nvs').value, name_ar: $('nva').value, name_en: $('nve').value }); await done('venueDone'); } catch (e) { oops(e); } };
}
const ROLES = ['student', 'community', 'admin'];
async function adminData() {
  $('adminextra').hidden = !canMgr(); if (!canMgr()) return;
  $('usersbox').hidden = !isSuper();
  if (isSuper()) {
    try {
      const r = await api('users?q=' + encodeURIComponent($('uq').value.trim()));
      $('userlist').innerHTML = r.users.map((u) => `<div class="card" style="margin-bottom:6px"><b>${esc(u.name)}</b> ${u.blocked ? `<span class="badge active">${t('blocked')}</span>` : ''}<div class="mu">${esc(u.email)} · ${u.reports} ${t('tReports')}</div>${u.id === S.user.id ? '' : `<div class="row"><select class="field" style="flex:1;padding:5px 8px" data-ur="${u.id}">${ROLES.map((x) => `<option value="${x}" ${u.role === x ? 'selected' : ''}>${t(x)}</option>`).join('')}</select><button class="btn sm ${u.blocked ? '' : 'd'}" data-ub="${u.id}" data-state="${u.blocked ? 1 : 0}">${t(u.blocked ? 'unblock' : 'block')}</button></div>`}</div>`).join('') || '—';
    } catch (e) { oops(e); }
  }
  try {
    const r = await api(isSuper() ? 'audit?limit=40' : `audit?venue=${S.venue}&limit=40`);
    $('auditlist').innerHTML = r.entries.map((e) => `<div class="li2" style="padding:4px 0;border-bottom:1px dashed var(--bd)"><span>${esc(e.actor || '—')} · ${t('a_' + e.action)}${e.target ? ' ' + esc(e.target) : ''}${e.detail ? ' (' + esc(t(e.detail)) + ')' : ''}</span><span class="mu">${new Date(e.at).toLocaleString(S.lang === 'en' ? 'en-GB' : 'ar-EG', { dateStyle: 'short', timeStyle: 'short' })}</span></div>`).join('') || `<p class="mu">${t('none')}</p>`;
  } catch { /* offline or not allowed: leave as is */ }
}
let uqTimer;
$('uq').oninput = () => { clearTimeout(uqTimer); uqTimer = setTimeout(adminData, 300); };
$('userlist').addEventListener('change', async (e) => { const id = e.target.dataset.ur; if (!id) return; try { await api('users/' + id, 'PATCH', { role: e.target.value }); toast(t('ok')); } catch (x) { oops(x); } adminData(); });
$('userlist').addEventListener('click', async (e) => { const b = e.target.closest('[data-ub]'); if (!b) return; try { await api('users/' + b.dataset.ub, 'PATCH', { blocked: b.dataset.state !== '1' }); toast(t('ok')); } catch (x) { oops(x); } adminData(); });
async function loadVenue(id) {
  const r = await api('venues/' + id + '/map');
  D = r.map; D.spaces = r.spaces; D.plans = r.plans; D.version = r.version; S.venue = id; localStorage.setItem('venue', id);
  S.route = null; S.last = null; S.fav = []; S.O = []; S.stats = null; $('q').value = ''; $('re').innerHTML = '';
  const ent = D.P.findIndex((p) => p[4] === 'ent');   // start at an entrance, head for the top floor
  S.from = Math.max(0, ent); S.view = D.P.length ? D.P[S.from][2] : 0;
  S.to = Math.max(0, D.P.findIndex((p, i) => i !== S.from && p[2] === D.floors.length - 1));
  if (S.to === S.from && D.P.length > 1) S.to = S.from === 0 ? 1 : 0;
  await load(); render(); if (!S.sheet) setSheet('peek'); fitAll();
}
function render() { texts(); header(); tabs(); fill(); favUI(); nearUI(); types(); result(); floors(); map(); list(); statsUI(); venuesUI(); }
$('lang').onclick = () => { if (window.speechSynthesis) speechSynthesis.cancel(); S.lang = S.lang === 'en' ? 'ar' : 'en'; localStorage.setItem('lang', S.lang); render(); authMode(S.mode); };
$('acct').onclick = () => (S.user ? ($('menu').hidden = !$('menu').hidden) : openAuth('login'));
$('exportData').onclick = async () => {
  try {
    const r = await fetch('/api/account/export', { headers: { Authorization: 'Bearer ' + tok } });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'e_export_failed'); }
    const blob = await r.blob(), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'darb-my-data.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); toast(t('exportDone')); $('menu').hidden = true;
  } catch (e) { toast(t(e.message) || t('e_export_failed')); }
};
$('deleteAccount').onclick = () => { $('menu').hidden = true; $('deletePassword').value = ''; $('deleteMessage').textContent = ''; $('accountdlg').showModal(); };
$('cancelDelete').onclick = () => $('accountdlg').close();
$('confirmDelete').onclick = async () => {
  $('confirmDelete').disabled = true;
  try {
    await api('account/delete', 'POST', { password: $('deletePassword').value });
    $('accountdlg').close(); tok = ''; localStorage.removeItem('tok'); localStorage.removeItem('user'); S.user = null;
    await clearApiCache(); await load(); if (!S.venues.some((v) => v.id === S.venue) && S.venues[0]) { await loadVenue(S.venues[0].id); } else { render(); } toast(t('deleteDone'));
  } catch (e) { $('deleteMessage').textContent = t('e_' + e.message) || e.message; }
  finally { $('confirmDelete').disabled = false; }
};
$('logout').onclick = async () => { tok = ''; localStorage.removeItem('tok'); localStorage.removeItem('user'); S.user = null; $('menu').hidden = true; await clearApiCache(); await warmCache(); await load(); if (!S.venues.some((v) => v.id === S.venue) && S.venues[0]) return loadVenue(S.venues[0].id); render(); };
$('venue').onchange = async () => { try { await loadVenue(+$('venue').value); } catch (e) { oops(e); } };
$('forgot').onclick = () => authMode('forgot');
$('resend').onclick = async () => { try { await api('resend', 'POST'); toast(t('verifySent')); } catch (e) { oops(e); } };
$('m-login').onclick = () => authMode('login'); $('m-register').onclick = () => authMode('register');
$('authgo').onclick = enter; $('guest').onclick = () => (S.mode === 'forgot' || S.mode === 'reset' ? authMode('login') : $('authdlg').close());
$('authdlg').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') enter(); });
$('go').onclick = calc;
$('editmap').onclick = async () => { try { await window.openEditor(); } catch (e) { oops(e); } };
$('from').onchange = () => setSel('from', +$('from').value); $('to').onchange = () => setSel('to', +$('to').value);
$('swap').onclick = () => { const f = S.from; S.from = S.to; S.to = f; S.route = null; fill(); favUI(); result(); map(); };
$('acc').onchange = () => { if (S.route) calc(); };
$('q').oninput = fill;
$('favbtn').onclick = async () => {
  if (!S.user) return openAuth('login');
  try { await api(`favorites/${S.to}?venue=${S.venue}`, S.fav.includes(S.to) ? 'DELETE' : 'PUT'); await load(); favUI(); map(); } catch (e) { oops(e); }
};
$('rep').onclick = async () => {
  if (!S.user) return openAuth('login');
  try { const r = await api('reports', 'POST', { venue: S.venue, place: +$('re').value, type: S.rtype }); toast(t(r.status === 'active' ? 'sentadm' : 'sent')); await load(); render(); } catch (e) { oops(e); }
};
$('zi').onclick = () => zoomAt(1.4, svg.clientWidth / 2 + svg.getBoundingClientRect().left, svg.clientHeight / 2 + svg.getBoundingClientRect().top);
$('zo').onclick = () => zoomAt(1 / 1.4, svg.clientWidth / 2 + svg.getBoundingClientRect().left, svg.clientHeight / 2 + svg.getBoundingClientRect().top);
$('zr').onclick = fitRoute;
document.addEventListener('click', (e) => { if (!e.target.closest('#menu,#acct')) $('menu').hidden = true; });
addEventListener('resize', () => { setSheet(S.sheet || 'peek'); fitRoute(); });
setInterval(async () => {
  if (!D || document.hidden || $('authdlg').open || !navigator.onLine) return;
  await load(); const changed = recalc(); list(); if (!changed) map(); statsUI(); if (changed) toast(t('routeChanged'));
}, 30000);
$('qrbtn').onclick = () => {
  const v = S.venues.find((x) => x.id === S.venue), ids = D.P.map((p, i) => i).filter((i) => D.P[i][5]);
  $('qrnote').textContent = (ids.length < D.P.length ? t('qrNeedSave') + ' ' : '') + (/localhost|127\.0\.0\.1/.test(location.hostname) ? t('qrLocal') : '');
  $('qrgrid').innerHTML = ids.map((i) => `<figure class="qrcard">${QR.svg(`${location.origin}/?v=${encodeURIComponent(v.slug)}&at=${encodeURIComponent(D.P[i][5])}`, { size: 160 })}<figcaption><b>${esc(PN(i))}</b><br>${esc(D.floors[D.P[i][2]])}</figcaption></figure>`).join('');
  $('qrdlg').showModal();
};
$('qrclose').onclick = () => $('qrdlg').close(); $('qrprint').onclick = () => window.print();
(async () => {
  try { S.demoMode = !!(await api('health')).demoMode; } catch { S.demoMode = false; }
  if (tok && !S.demoMode) {
    try { S.user = (await api('me')).user; localStorage.setItem('user', JSON.stringify(S.user)); }
    catch (e) {
      if (e.message === 'offline') { try { S.user = JSON.parse(localStorage.getItem('user')); } catch { S.user = null; } }   // offline: keep the saved sign-in
      else { tok = ''; localStorage.removeItem('tok'); localStorage.removeItem('user'); }
    }
  }
  if (S.demoMode) { tok = ''; S.user = null; localStorage.removeItem('tok'); localStorage.removeItem('user'); }
  D = { floors: [], N: [], E: [], P: [], W: 100, H: 100 };
  try { S.venues = (await api('venues')).venues; } catch { S.venues = []; }
  const qs = new URLSearchParams(location.search);
  const first = S.venues.find((v) => v.slug === qs.get('v')) || S.venues.find((v) => v.id === +localStorage.getItem('venue')) || S.venues[0];
  if (first) { try { await loadVenue(first.id); } catch (e) { render(); toast(t('e_' + e.message)); } } else { render(); toast(t('nomap')); }
  if (first && qs.toString()) {   // links from QR codes and "share route": ?v=<building>&at=<start place>&to=<destination>&acc=1
    const find = (pid) => (pid ? D.P.findIndex((p) => p[5] === pid) : -1), a = find(qs.get('at')), b = find(qs.get('to'));
    if (a >= 0) { S.from = a; S.view = D.P[a][2]; }
    if (b >= 0) S.to = b;
    if (qs.get('acc') === '1') $('acc').checked = true;
    const nearIdx = { wc: 0, wca: 1, ent: 2, food: 3 }[qs.get('near')];   // app-icon shortcuts: /?near=wc
    if (nearIdx !== undefined) goNearest(nearIdx);
    if (a >= 0 || b >= 0) { fill(); favUI(); floors(); map(); if (a >= 0 && b >= 0) calc(); if (a >= 0) toast(`${t('youAreHere')} ${PN(a)} · ${D.floors[D.P[a][2]]}`); }
    history.replaceState(null, '', location.pathname);
  }
  const h = location.hash.match(/^#(verify|reset)=([\w-]+)$/);   // links from emails
  if (h) {
    history.replaceState(null, '', location.pathname + location.search);
    if (h[1] === 'verify') {
      try { await api('verify', 'POST', { token: h[2] }); toast(t('verifyOk')); if (tok) { S.user = (await api('me')).user; render(); } } catch (e) { toast(t('e_' + e.message)); }
    } else { S.resetToken = h[2]; openAuth('reset'); }
  }
})();

/* ---------- offline / install ---------- */
const net = () => { $('offline').hidden = navigator.onLine; };
addEventListener('online', async () => { net(); await load(); recalc(); render(); });   // back online: refresh everything
addEventListener('offline', net); net();
let installEvt = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ua = navigator.userAgent || '';
const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /android/i.test(ua);
const macSafari = /Macintosh/i.test(ua) && /Safari/i.test(ua) && !/(Chrome|Chromium|Edg)/i.test(ua);
// Keep the install action visible on the public website, even before the browser offers its native prompt.
$('install').hidden = standalone;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
$('install').onclick = async () => {
  if (standalone) return;
  if (installEvt) {
    const promptEvent = installEvt;
    installEvt = null;
    try {
      const promptResult = await promptEvent.prompt();
      const choice = promptResult || await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') toast(t('install'), 2500);
    } catch {
      toast(ios ? t('iosInstall') : android ? t('installHelpAndroid') : macSafari ? t('installHelpMac') : t('installHelpDesktop'), 10000);
    }
    return;
  }
  const help = ios ? t('iosInstall') : android ? t('installHelpAndroid') : macSafari ? t('installHelpMac') : /Chrome|Chromium|Edg/i.test(ua) ? t('installHelpDesktop') : t('installHelpOther');
  toast(help, 11000);
};
addEventListener('appinstalled', () => { $('install').hidden = true; toast(t('install'), 2500); });
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
