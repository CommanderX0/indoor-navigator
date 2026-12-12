const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('Darb branding and install metadata are consistent', () => {
  const html = read('public/index.html'), app = read('public/js/app.js'), manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.match(html, /<title>Darb \| درب<\/title>/);
  assert.match(app, /title: 'Darb \| Indoor Navigation'/);
  assert.equal(manifest.short_name, 'Darb');
  assert.match(manifest.name, /درب/);
});

test('main map exposes keyboard access instructions and focusable location controls', () => {
  const html = read('public/index.html'), app = read('public/js/app.js'), css = read('public/style.css');
  assert.match(html, /id="map" role="group" tabindex="0" aria-label="[^"]+" aria-describedby="map-instructions"/);
  assert.match(html, /id="map-instructions"/);
  assert.match(app, /data-p="\$\{i\}" tabindex="0" role="button" aria-label=/);
  assert.match(app, /e\.key === 'Enter' \|\| e\.key === ' '/);
  assert.match(app, /e\.key === 'Home'/);
  assert.match(css, /\.pm:focus circle/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('privacy, terms and external deletion pages are shipped', () => {
  for (const p of ['public/privacy.html','public/terms.html','public/delete-account.html']) assert.ok(fs.existsSync(path.join(root,p)), `${p} should exist`);
  const html = read('public/index.html');
  assert.match(html, /href="\/privacy\.html"/);
  assert.match(html, /href="\/terms\.html"/);
  assert.match(html, /id="legalConsent"/);
});

test('account export and deletion controls are visible in the account menu', () => {
  const html = read('public/index.html'), js = read('public/js/app.js');
  assert.match(html, /id="exportData"/);
  assert.match(html, /id="deleteAccount"/);
  assert.match(js, /account\/export/);
  assert.match(js, /account\/delete/);
});

test('install action is always visible on website and supports browser prompt fallbacks', () => {
  const html = read('public/index.html'), app = read('public/js/app.js'), sw = read('public/sw.js');
  const button = html.match(/<button[^>]*id="install"[^>]*>/)?.[0] || '';
  assert.ok(button, 'install button must exist in the page header');
  assert.doesNotMatch(button, /\shidden(?:=|\s|>)/, 'install button must not be hidden until beforeinstallprompt');
  assert.match(app, /addEventListener\('beforeinstallprompt'/);
  assert.match(app, /installHelpAndroid/);
  assert.match(app, /installHelpDesktop/);
  assert.match(app, /installHelpMac/);
  assert.match(app, /appinstalled/);
  assert.match(sw, /const VERSION = 'v6'/);
});
