const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const assert = require('node:assert/strict');

async function freePort() {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)); });
  });
}
async function waitForHealth(url, child) {
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(`Darb server exited with code ${child.exitCode}`);
    try { const r = await fetch(url + '/api/health'); if (r.ok) return; } catch { /* server is starting */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Darb server did not become healthy');
}

(async () => {
  const port = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'darb-e2e-'));
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server/index.js'], {
    cwd: path.resolve(__dirname, '..'), stdio: 'ignore',
    env: { ...process.env, PORT: String(port), DB_FILE: path.join(dir, 'darb.db'), APP_SECRET: 'ui-test-secret-keep-local', ADMIN_EMAIL: 'admin@darb.local', ADMIN_PASSWORD: 'Test-admin-password-123', NODE_ENV: 'test' },
  });
  let browser;
  try {
    await waitForHealth(base, child);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#mk .pm', { timeout: 10000 });

    // Branding, real rendered map and keyboard operability.
    assert.match(await page.title(), /Darb|درب/);
    assert.equal(await page.locator('#install').isVisible(), true, 'install action should be visible on desktop');
    assert.equal(await page.locator('#map').getAttribute('role'), 'group');
    const marker = page.locator('#mk .pm').first();
    assert.ok(await marker.getAttribute('aria-label'));
    await marker.focus();
    await page.keyboard.press('Enter');
    await page.locator('#map').focus();
    const before = await page.locator('#map').getAttribute('viewBox');
    await page.keyboard.press('ArrowRight');
    const after = await page.locator('#map').getAttribute('viewBox');
    assert.notEqual(after, before, 'arrow key should pan the map');

    // Legal pages are reachable and render as standalone public resources.
    await page.goto(base + '/privacy.html');
    assert.match(await page.title(), /Privacy Policy/);
    await page.goto(base + '/terms.html');
    assert.match(await page.title(), /Terms of Use/);

    // In-app export and deletion flow.
    const registration = await page.request.post(base + '/api/register', { data: { name: 'Browser Test', email: 'browser-ui@test.invalid', password: 'Ui-test-password-123', role: 'student', termsAccepted: true } });
    assert.equal(registration.status(), 201);
    const session = await registration.json();
    await page.goto(base);
    await page.evaluate(({ token, user }) => { localStorage.setItem('tok', token); localStorage.setItem('user', JSON.stringify(user)); }, session);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#acct').click();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#exportData').click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'darb-my-data.json');
    await page.locator('#acct').click();
    await page.locator('#deleteAccount').click();
    await page.locator('#deletePassword').fill('Ui-test-password-123');
    await page.locator('#confirmDelete').click();
    await page.waitForFunction(() => !localStorage.getItem('tok'));
    assert.equal(await page.locator('#accountdlg').evaluate((el) => el.open), false);

    // External deletion route used by a store's account-deletion URL.
    const second = await page.request.post(base + '/api/register', { data: { name: 'External Delete', email: 'external-delete@test.invalid', password: 'External-delete-123', role: 'student', termsAccepted: true } });
    assert.equal(second.status(), 201);
    await page.goto(base + '/delete-account.html');
    await page.locator('input[name="email"]').fill('external-delete@test.invalid');
    await page.locator('input[name="password"]').fill('External-delete-123');
    await page.locator('#deleteForm button[type="submit"]').click();
    await page.getByText(/Account and associated data deleted/).waitFor({ timeout: 10000 });

    // Mobile viewport smoke check.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base);
    await page.waitForSelector('#mk .pm');
    assert.equal(await page.locator('#map').isVisible(), true);
    assert.equal(await page.locator('#install').isVisible(), true, 'install action should be visible on mobile');
    console.log('Darb browser E2E checks passed.');
  } finally {
    if (browser) await browser.close();
    child.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
