const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mapcheck = require('../server/mapcheck');
const Routing = require('../public/js/routing');

const pilot = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'bibalex-e-pilot.json'), 'utf8'));

test('Bibliotheca Alexandrina E-level pilot is a connected, valid one-floor schematic', () => {
  const map = mapcheck.validateMap(pilot.map);
  assert.deepEqual(map.floors, ['E']);
  assert.equal(map.P.length, 20);
  assert.equal(map.W, 1400);
  assert.equal(map.H, 720);
  assert.equal(map.N.length, 38);
  assert.equal(map.E.length, 47);
  assert.equal(mapcheck.disconnected(map).length, 0);
  assert.equal(mapcheck.validateSpaces(pilot.spaces, map.floors.length).length, 1);
  assert.ok(map.P.some((p) => p[5] === 'taha-hussein-library'));
  assert.ok(map.P.some((p) => p[5] === 'special-needs-library'));
  assert.ok(map.P.some((p) => p[5] === 'internet-archive'));
  assert.equal(map.P.filter((p) => p[5] === 'study-rooms').length, 1);
  assert.equal(map.P.filter((p) => p[5] === 'emergency-exit').length, 1);
  assert.ok(map.P.some((p) => p[5] === 'collection-892-7'));
  assert.ok(map.E.every((edge) => edge[3] === 0), 'the schematic has no invented lift/escalator links');
  assert.ok(pilot.metadata.status.includes('not-field-surveyed'));
  assert.match(pilot.metadata.source, /bibalex\.org/);
  assert.match(pilot.metadata.limitations, /Not a measured architectural plan/);
  const route = Routing.route(map, [], map.P.find((p) => p[5] === 'study-rooms')[3], map.P.find((p) => p[5] === 'reference-desk')[3], false);
  assert.ok(route && route.edges.length > 0, 'the schematic graph must connect real source-derived destinations');
});


test('Bibliotheca Alexandrina map uses its own official-guide redraw asset and attribution', () => {
  const svgPath = path.join(__dirname, '..', 'public', 'data', 'bibalex-e-level.svg');
  assert.ok(fs.existsSync(svgPath), 'dedicated Bibliotheca Alexandrina SVG must be present');
  const svg = fs.readFileSync(svgPath, 'utf8');
  assert.match(svg, /Bibliotheca Alexandrina · Level E/);
  assert.match(svg, /SCHEMATIC REDRAW/);
  assert.match(svg, /NOT FIELD VERIFIED/);
  assert.match(svg, /E Level Plan \(update 2021\)/);
  const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
  assert.match(app, /bibalex-e-level\.svg/);
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /E%20-%20Plan/);
  const sw = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
  assert.match(sw, /bibalex-e-level\.svg/);
});
