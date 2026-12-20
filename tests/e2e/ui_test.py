"""End-to-end UI tests (Playwright for Python). Starts its own server with a throw-away database.
Run:  pip install playwright && python -m playwright install chromium && python tests/e2e/ui_test.py
"""
import json, os, socket, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ADMIN = ('admin@navigator.local', 'E2e-Admin-1')
fails, passes = [], 0

def ok(cond, msg):
    global passes
    if cond: passes += 1; print('  ok  ', msg)
    else: fails.append(msg); print('  FAIL', msg)

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

port = free_port(); tmp = tempfile.mkdtemp()
env = dict(os.environ, PORT=str(port), DB_FILE=os.path.join(tmp, 'e2e.db'), APP_SECRET='e2e-secret', ADMIN_PASSWORD=ADMIN[1], NODE_ENV='development')
srv = subprocess.Popen(['node', 'server/index.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
U = f'http://localhost:{port}/'
for _ in range(60):
    try: urllib.request.urlopen(U + 'api/health', timeout=1); break
    except Exception: time.sleep(0.25)
else: print('server did not start'); srv.kill(); sys.exit(2)

SKIP_TOUR = "localStorage.setItem('tour','1')"
NAMES = """() => { const bad = []; document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea').forEach(el => {
  if (!el.getClientRects().length) return;
  const lab = el.labels ? [...el.labels].map(l => l.textContent).join('') : '';
  const name = (el.getAttribute('aria-label') || lab || el.textContent || el.getAttribute('title') || el.placeholder || '').trim();
  if (!name) bad.push(el.outerHTML.slice(0, 90)); }); return bad; }"""
DUPES = "() => { const seen = {}, d = []; document.querySelectorAll('[id]').forEach(e => { if (seen[e.id]) d.push(e.id); seen[e.id] = 1; }); return d; }"

def login(pg, email, pw):
    pg.click('#acct'); pg.fill('#em', email); pg.fill('#pw', pw); pg.click('#authgo'); pg.wait_for_timeout(900)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()

        print('Desktop: routing, search, place card, language')
        ctx = b.new_context(viewport={'width': 1280, 'height': 800}, locale='ar-EG', accept_downloads=True); ctx.add_init_script(SKIP_TOUR)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text and '401' not in m.text else None)
        pg.goto(U); pg.wait_for_timeout(1500)
        ok(pg.locator('#map .pm').count() > 3, 'map shows place markers')
        ok(pg.evaluate("document.documentElement.dir") == 'rtl', 'Arabic UI is right-to-left')
        pg.click('#go'); pg.wait_for_timeout(600)
        ok(pg.locator('.steps li').count() >= 4 and 'متر' in pg.inner_text('#result'), 'route with turn-by-turn steps is shown')
        pg.click('#near button:has-text("لذوي الهمم")'); pg.wait_for_timeout(500)
        ok('لذوي الهمم' in pg.eval_on_selector('#to', 'e=>e.options[e.selectedIndex].text'), '"nearest accessible restroom" sets the destination')
        pg.fill('#q', 'cafe'); pg.wait_for_timeout(200)
        ok('الكافتيريا' in ' '.join(pg.locator('#from option').all_inner_texts()), 'English search finds an Arabic-named place')
        pg.fill('#q', '')
        pg.locator('#map .pm').first.dispatch_event('pointerdown'); pg.locator('#map .pm').first.dispatch_event('pointerup')
        pg.evaluate("showPlace(D.P.findIndex(p => p[0] === 'Library'))"); pg.wait_for_timeout(300)
        ok(pg.is_visible('#pcard') and 'المكتبة' in pg.inner_text('#pcard') and '+20 2 5555 0101' in pg.inner_text('#pcard'), 'place card shows description, hours and phone')
        pg.click('#pcard [data-pc=to]'); pg.wait_for_timeout(600)
        ok('المكتبة' in pg.eval_on_selector('#to', 'e=>e.options[e.selectedIndex].text'), '"directions here" from the place card')
        pg.click('#pcard [data-pc=fav]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("document.getElementById('authdlg').open"), 'saving a favourite asks guests to sign in'); pg.click('#guest')
        pg.click('#lang'); pg.wait_for_timeout(300)
        ok(pg.evaluate("document.documentElement.dir") == 'ltr' and 'Route' in pg.inner_text('#tabs'), 'English switch flips direction and texts')
        pg.click('#lang')
        ok(pg.request.get(U + 'privacy.html').status == 200 and pg.request.get(U + 'terms.html').status == 200, 'privacy and terms pages are served')

        print('Accounts: consent, export, deletion')
        pg.click('#acct'); pg.click('#m-register'); pg.fill('#nm', 'E2E User'); pg.fill('#em', 'e2e@example.com'); pg.fill('#pw', 'password123'); pg.click('#authgo'); pg.wait_for_timeout(400)
        ok('الشروط' in pg.inner_text('#am'), 'registration is refused without accepting the terms')
        pg.check('#terms'); pg.click('#authgo'); pg.wait_for_timeout(1000)
        ok('E2E User' in pg.inner_text('#acct'), 'registration succeeds once the terms are accepted')
        pg.click('#acct')
        with pg.expect_download() as dl: pg.click('#exportdata')
        data = json.load(open(dl.value.path()))
        ok(data['user']['email'] == 'e2e@example.com' and 'hash' not in json.dumps(data), 'data export downloads a JSON without credentials')
        pg.click('#delacct'); pg.fill('#delpw', 'wrong-password'); pg.click('#delgo'); pg.wait_for_timeout(500)
        ok(pg.inner_text('#delmsg').strip() != '', 'account deletion with a wrong password is refused')
        pg.fill('#delpw', 'password123'); pg.click('#delgo'); pg.wait_for_timeout(1200)
        ok('دخول' in pg.inner_text('#acct'), 'account deletion signs the user out')
        pg.click('#acct'); pg.fill('#em', 'e2e@example.com'); pg.fill('#pw', 'password123'); pg.click('#authgo'); pg.wait_for_timeout(600)
        ok(pg.inner_text('#am').strip() != '', 'a deleted account can no longer sign in'); pg.click('#guest')

        print('Admin: reports, rerouting, analytics, users, backup, QR sheet')
        login(pg, *ADMIN)
        pg.click('#tabs button[data-k=route]'); pg.select_option('#from', label='المدخل الرئيسي · G'); pg.select_option('#to', label='التراس · F2'); pg.click('#go'); pg.wait_for_timeout(600)
        before = pg.inner_text('#result').split('\n')[0]
        pg.click('#tabs button[data-k=reports]'); pg.select_option('#re', label='الكافتيريا · G'); pg.click('#types button[data-k=elev]'); pg.click('#rep'); pg.wait_for_timeout(900)
        pg.click('#tabs button[data-k=route]'); pg.click('#go'); pg.wait_for_timeout(600)
        after = pg.inner_text('#result').split('\n')[0]
        ok(before != after, f'an active "lift out of order" report changes the route ({before} -> {after})')
        pg.click('#tabs button[data-k=admin]'); pg.wait_for_timeout(1200)
        cnt = (pg.locator('#analyticsbox .stat').count(), pg.locator('#userlist .card').count(), len(pg.inner_text('#auditlist').strip()))
        ok(cnt[0] == 1 and cnt[1] >= 1 and cnt[2] > 0, f'admin tab shows analytics, users and the activity log (counts {cnt})')
        with pg.expect_download() as dl2: pg.click('#backupbtn')
        ok(open(dl2.value.path(), 'rb').read(15) == b'SQLite format 3', 'database backup downloads as a valid SQLite file')
        pg.click('#qrbtn'); pg.wait_for_timeout(400)
        ok(pg.locator('.qrcard svg').count() == 19, 'QR sheet has a code for every place'); pg.click('#qrclose')
        ok(not errors, f'no JavaScript errors on desktop {errors[:2]}')

        print('Accessibility')
        pg.click('#acct'); ok(pg.evaluate(NAMES) == [], f'every visible control has an accessible name (menu open) {pg.evaluate(NAMES)}')
        pg.click('#logout'); pg.wait_for_timeout(600); pg.click('#acct'); pg.click('#m-register')
        ok(pg.evaluate(NAMES) == [], f'... and in the registration dialog {pg.evaluate(NAMES)}'); pg.click('#guest')
        pg.click('#tabs button[data-k=route]')
        ok(pg.evaluate(NAMES) == [], f'... and on the main screen {pg.evaluate(NAMES)}')
        ok(pg.evaluate(DUPES) == [], 'no duplicate element ids')
        ok(pg.get_attribute('#tabs button.on', 'aria-selected') == 'true' and pg.get_attribute('#result', 'aria-live') == 'polite', 'tabs expose their state and the result is announced')
        vb0 = pg.get_attribute('#map', 'viewBox'); pg.focus('#map'); pg.keyboard.press('+'); pg.keyboard.press('ArrowLeft')
        ok(pg.get_attribute('#map', 'viewBox') != vb0, 'the map can be zoomed and panned with the keyboard')
        ctx.close()

        print('Mobile: bottom sheet')
        mctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ar-EG'); mctx.add_init_script(SKIP_TOUR)
        mp = mctx.new_page(); mp.goto(U); mp.wait_for_timeout(1500)
        h = lambda: mp.evaluate("Math.round(document.querySelector('.panel').getBoundingClientRect().height)")
        h0 = h(); mp.tap('#grab'); mp.wait_for_timeout(500); h1 = h()
        ok(h0 < 200 < h1, f'tapping the handle opens the sheet ({h0} -> {h1} px)')
        mp.tap('#go'); mp.wait_for_timeout(1000)
        ok('متر' in mp.inner_text('#result') and not mp.evaluate('document.documentElement.scrollWidth > innerWidth'), 'phone: route shown, no horizontal scrolling')
        ok(mp.evaluate(NAMES) == [], 'phone: every visible control has an accessible name')
        mctx.close()

        print('In-app QR scanner')
        import cv2, numpy as np
        def qr_png(text, name):   # independent encoder (OpenCV), so this also checks the app's own codes are readable
            m = cv2.QRCodeEncoder_create().encode(text); m = cv2.copyMakeBorder(m, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=255)
            path = os.path.join(tmp, name); cv2.imwrite(path, cv2.resize(m, None, fx=4, fy=4, interpolation=cv2.INTER_NEAREST)); return path
        vs = json.load(urllib.request.urlopen(U + 'api/venues'))['venues'][0]
        mp_ = json.load(urllib.request.urlopen(U + f"api/venues/{vs['id']}/map"))['map']
        target = next(pl for pl in mp_['P'] if pl[5] and pl[4] != 'ent'); pidx = [pl[5] for pl in mp_['P']].index(target[5])
        sctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='en-US'); sctx.add_init_script(SKIP_TOUR + ";localStorage.setItem('lang','en')")
        sp = sctx.new_page(); serr = []
        sp.on('pageerror', lambda e: serr.append(str(e)))
        sp.goto(U); sp.wait_for_timeout(1500)
        sp.click('#scanbtn'); sp.wait_for_timeout(800)
        ok(sp.evaluate("document.getElementById('scandlg').open"), 'scanner dialog opens')
        ok(len(sp.inner_text('#scanmsg').strip()) > 10, 'no camera: a clear message is shown instead of failing silently')
        sp.set_input_files('#scanpic', qr_png('hello world', 'bad.png')); sp.wait_for_timeout(1200)
        ok(sp.evaluate("document.getElementById('scandlg').open") and 'not belong' in sp.inner_text('#scanmsg'), 'a QR that is not a place is rejected')
        blank = os.path.join(tmp, 'blank.png'); cv2.imwrite(blank, np.full((300, 300), 255, np.uint8))
        sp.set_input_files('#scanpic', blank); sp.wait_for_timeout(1200)
        ok('No clear QR' in sp.inner_text('#scanmsg'), 'a photo without a code gives a helpful message')
        good = qr_png(f"{U}?v={vs['slug']}&at={target[5]}", 'good.png')
        sp.set_input_files('#scanpic', good); sp.wait_for_timeout(1500)
        ok(not sp.evaluate("document.getElementById('scandlg').open"), 'a valid code closes the scanner')
        ok(sp.eval_on_selector('#from', 'e => +e.value') == pidx, 'the start point (A) is set to the scanned place')
        ok('You are here' in sp.inner_text('#toast'), 'the user is told where they are')
        ok(not serr, 'no script errors in the scanner flow ' + str(serr))
        sctx.close()

        print('Offline (service worker)')
        octx = b.new_context(viewport={'width': 1280, 'height': 800}, locale='ar-EG'); octx.add_init_script(SKIP_TOUR)
        op = octx.new_page(); op.goto(U); op.wait_for_timeout(1500); op.evaluate("navigator.serviceWorker.ready.then(() => 1)"); op.reload(); op.wait_for_timeout(1500)
        ok(op.evaluate("!!navigator.serviceWorker.controller"), 'service worker controls the page')
        octx.set_offline(True); op.reload(); op.wait_for_timeout(2000)
        ok(op.is_visible('#offline'), 'offline banner is shown')
        op.click('#go'); op.wait_for_timeout(600)
        ok('متر' in op.inner_text('#result'), 'routing works without a connection')
        octx.set_offline(False); octx.close(); b.close()
finally:
    srv.kill()

print(f'\n{passes} passed, {len(fails)} failed')
for f in fails: print(' -', f)
sys.exit(1 if fails else 0)
