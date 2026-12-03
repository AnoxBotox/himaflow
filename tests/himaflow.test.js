'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Extract all element IDs from index.html
const idSet = new Set();
for (const m of html.matchAll(/\bid=["']([^"']+)["']/g)) {
  idSet.add(m[1]);
}

function makeEl(id) {
  const el = {
    id,
    value: '',
    checked: true,
    disabled: false,
    innerHTML: '',
    textContent: '',
    className: '',
    dataset: {},
    style: { display: '' },
    children: [],
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    getAttribute(k) { return this.attributes[k] || null; },
    addEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    remove() {},
    scrollIntoView() {},
    click() {},
    querySelector(sel) { return makeEl(id + '_' + sel); },
    getContext() {
      return {
        canvas: { width: 800, height: 400 },
        createLinearGradient: () => ({ addColorStop() {} }),
        fillRect() {},
        drawImage() {},
        fillStyle: ''
      };
    },
    width: 800,
    height: 400,
    toDataURL() { return 'data:image/png;base64,AAAA'; }
  };
  return el;
}

const elements = {};
for (const id of idSet) elements[id] = makeEl(id);
elements['efficiency'].value = '0.85';
elements['net-head'].value = '200';
elements['hs-input-eta'].value = '0.85';
elements['hs-basin-select'].value = 'gandaki_marsyangdi';
elements['hs-stream-thresh'].value = '10';
elements['hs-dem-source'].value = 'copernicus';
elements['flood-method'].value = 'hydest1990';
elements['flood-snow-area'].value = '0';

const docListeners = {};
const mockLayer = () => ({
  _layers: [],
  addTo() { return this; },
  clearLayers() { this._layers = []; return this; },
  addLayer(l) { this._layers.push(l); return this; },
  removeLayer() { return this; },
  bindTooltip() { return this; },
  bindPopup() { return this; },
  on() { return this; },
  getLatLng() { return { lat: 28.2, lng: 84.4 }; },
  setLatLng() {},
  getLayers() { return this._layers; },
  getBounds() { return { isValid: () => true }; },
  eachLayer(fn) { this._layers.forEach(fn); }
});

const sandbox = {
  console: { log: () => {}, warn: () => {}, error: console.error },
  Math, Date, JSON, Number, String, Array, Object, Set, Map, RegExp,
  parseFloat, parseInt, isNaN, isFinite, encodeURIComponent, AbortController,
  setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 1000)),
  clearTimeout,
  requestAnimationFrame: (() => { let c = 0; return (fn) => { if (++c < 5) fn(); }; })(),
  Blob: class Blob { constructor(p) { this.p = p; } },
  URL: { createObjectURL: () => 'blob:test' },
  localStorage: { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } },
  navigator: { clipboard: { writeText: async () => {} } },
  document: {
    documentElement: { _a: {}, setAttribute(k, v) { this._a[k] = v; }, getAttribute(k) { return this._a[k] || null; } },
    getElementById(id) { return elements[id] || null; },
    querySelectorAll(sel) {
      if (sel === 'input[name="rp"]:checked') {
        return [2, 5, 10, 20, 50, 100, 200, 500].map(v => ({ value: String(v), checked: true }));
      }
      if (sel === '.tab-btn') {
        return ['hydest', 'flood', 'fdc', 'hydrosite', 'reference', 'about'].map(t => {
          const e = elements['nav-' + t];
          e.dataset.tab = t;
          return e;
        });
      }
      if (sel === '.tab-content') {
        return ['hydest', 'flood', 'fdc', 'hydrosite', 'reference', 'about'].map(t => elements['tab-' + t]);
      }
      return [];
    },
    createElement(tag) { return makeEl('created_' + tag); },
    addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); }
  },
  Chart: class Chart { constructor(ctx, cfg) { this.ctx = ctx; this.cfg = cfg; } destroy() {} },
  XLSX: { utils: { book_new: () => ({}), aoa_to_sheet: (d) => d, book_append_sheet() {} }, writeFile() {} },
  jspdf: { jsPDF: class { constructor() { this.internal = { getNumberOfPages: () => 1 }; } setFillColor(){} rect(){} setTextColor(){} setFontSize(){} setFont(){} text(){} autoTable(){} addPage(){} setPage(){} save(){} } },
  L: {
    map: () => ({ setView() { return this; }, fitBounds() { return this; }, panTo() { return this; }, addLayer() { return this; }, removeLayer() { return this; }, addControl() { return this; }, hasLayer: () => true, invalidateSize() {}, on() {} }),
    tileLayer: () => ({ addTo() { return this; } }),
    control: { layers: () => ({ addTo() { return this; } }) },
    FeatureGroup: function() { return mockLayer(); },
    Rectangle: function() {},
    featureGroup: () => mockLayer(),
    layerGroup: () => mockLayer(),
    polyline: () => mockLayer(),
    polygon: () => mockLayer(),
    marker: () => mockLayer(),
    divIcon: (o) => o,
    Control: { Draw: function() { return {}; } },
    Draw: { Event: { CREATED: 'draw:created', EDITED: 'draw:edited', DELETED: 'draw:deleted' } }
  }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

// Compile & load all 4 JS source files
for (const file of ['app.js', 'hydrosite-data.js', 'hydrosite-engine.js', 'hydrosite.js']) {
  const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
}
for (const fn of (docListeners['DOMContentLoaded'] || [])) fn();

function assertWithinPct(actual, expected, pct, label) {
  const errPct = Math.abs(actual - expected) / expected * 100;
  assert.ok(
    errPct <= pct,
    `${label}: expected ~${expected} (±${pct}%), got ${actual.toFixed(3)} (diff ${errPct.toFixed(3)}%)`
  );
  console.log(`PASS | ${label}: ${actual.toFixed(2)} m3/s (expected ~${expected}, diff ${errPct.toFixed(2)}%)`);
}

function getByPeriod(rows, T) {
  const row = rows.find(r => r.period === T);
  assert.ok(row, `Return period T=${T} missing`);
  return row.Q;
}

// ── 1. KHOKANA BENCHMARKS (A = 609, A3000 = 609, a = 0) ─────────────
console.log('\n--- 1. Khokana Flood Benchmarks (A=609, A3000=609, a=0) ---');
const kh1990 = sandbox.calcFloodHYDEST1990(609);
assertWithinPct(getByPeriod(kh1990, 10),  978,  1, 'Khokana HYDEST 1990 Q10');
assertWithinPct(getByPeriod(kh1990, 20),  1166, 1, 'Khokana HYDEST 1990 Q20');
assertWithinPct(getByPeriod(kh1990, 100), 1623, 1, 'Khokana HYDEST 1990 Q100');

const kh2004 = sandbox.calcFloodModified2004(609);
assertWithinPct(getByPeriod(kh2004, 10),  1166, 1, 'Khokana Modified HYDEST 2004 Q10');
assertWithinPct(getByPeriod(kh2004, 20),  1430, 1, 'Khokana Modified HYDEST 2004 Q20');
assertWithinPct(getByPeriod(kh2004, 100), 2094, 1, 'Khokana Modified HYDEST 2004 Q100');

const khDickens = sandbox.calcFloodDickens(609, 0);
assertWithinPct(getByPeriod(khDickens, 10),  1179, 1, 'Khokana Modified Dickens Q10');
assertWithinPct(getByPeriod(khDickens, 100), 2064, 1, 'Khokana Modified Dickens Q100');

// ── 2. A3000 = 100 BENCHMARKS ────────────────────────────────────────
console.log('\n--- 2. A3000 = 100 km2 Benchmarks ---');
const a100_1990 = sandbox.calcFloodHYDEST1990(100);
assertWithinPct(getByPeriod(a100_1990, 2),   108, 1, 'A3000=100 HYDEST 1990 Q2');
assertWithinPct(getByPeriod(a100_1990, 100), 433, 1, 'A3000=100 HYDEST 1990 Q100');

const a100_2004 = sandbox.calcFloodModified2004(100);
assertWithinPct(getByPeriod(a100_2004, 2),   120, 1, 'A3000=100 Modified HYDEST 2004 Q2');
assertWithinPct(getByPeriod(a100_2004, 100), 570, 1, 'A3000=100 Modified HYDEST 2004 Q100');

// ── 3. UI FLOOD VALIDATION & COMPARE VIEW ────────────────────────────
console.log('\n--- 3. Flood Input Validation & Compare All 3 View ---');
elements['flood-total-area'].value = '500';
elements['area-3000'].value = '600'; // invalid: A3000 > A
elements['flood-snow-area'].value = '0';
sandbox.runFlood();
assert.strictEqual(elements['flood-results'].style.display, 'none', 'A3000 > A must hide results');
assert.ok(elements['flood-validity-box'].innerHTML.includes('cannot exceed'), 'A3000 > A shows clear error');

elements['flood-total-area'].value = '609';
elements['area-3000'].value = '609';
elements['flood-snow-area'].value = '0';
elements['flood-method'].value = 'compare';
sandbox.runFlood();
assert.strictEqual(elements['flood-results'].style.display, 'block', 'Compare mode shows results');
assert.ok(elements['flood-meta-box'].innerHTML.includes('snow area assumed 0'), 'Compare meta shows snow area assumed 0');
assert.ok(elements['flood-meta-box'].innerHTML.includes('Subedi et al. (2022)'), 'Compare meta includes citation');
console.log('PASS | Flood validation & compare-all-3 view verified');

// ── 4. MONTHLY FLOW & PRESET FILL CHECK ──────────────────────────────
console.log('\n--- 4. Monthly Flow Validation & Quick Load ---');
sandbox.loadPreset('marsyangdi');
assert.strictEqual(elements['total-area'].value, 4100, 'Quick Load fills A');
assert.strictEqual(elements['area-5000'].value, 3800, 'Quick Load fills A5000');
assert.strictEqual(elements['area-3000'].value, 3000, 'Quick Load fills A3000');
assert.strictEqual(elements['flood-total-area'].value, 4100, 'Quick Load fills Flood A');
assert.strictEqual(elements['mmp'].value, 1750, 'Quick Load fills MMP');
assert.strictEqual(elements['hydest-results'].style.display, 'block', 'Monthly flow calculates cleanly');
console.log('PASS | Monthly flow Quick Load & calculations verified');

// ── 5. HYDROSITE CUSTOM-POLYGON REGRESSION TEST (SECTION 4e) ─────────
console.log('\n--- 5. HydroSite Custom Polygon Regression Test (Tamakoshi) ---');
const params = { minDrainageArea: 10, minHeadM: 35, minLengthKm: 0.35, demSource: 'copernicus' };
const preloadedGeom = sandbox.buildBasinAreaGeometry('koshi', 'tamakoshi');
const preloadedRes = sandbox.detectSites(preloadedGeom, params);

const tamakoshiPoly = sandbox.NEPAL_BASIN_REGIONS.koshi_tamakoshi.polygon;
let s = Infinity, n = -Infinity, w = Infinity, e = -Infinity;
tamakoshiPoly.forEach(([lat, lon]) => {
  if (lat < s) s = lat;
  if (lat > n) n = lat;
  if (lon < w) w = lon;
  if (lon > e) e = lon;
});
const customGeom = {
  type: 'custom',
  label: 'Custom Polygon (Tamakoshi)',
  crs: 'EPSG:4326',
  bounds: { south: s, west: w, north: n, east: e },
  polygons: [tamakoshiPoly],
  isPolygon: true
};
const customRes = sandbox.detectSites(customGeom, params);

assert.ok(preloadedRes.sites.length > 0, 'Preloaded Tamakoshi must return candidate sites');
assert.strictEqual(customRes.sites.length, preloadedRes.sites.length, 'Custom Tamakoshi polygon must match preloaded site count');

for (let idx = 0; idx < preloadedRes.sites.length; idx++) {
  const p = preloadedRes.sites[idx];
  const c = customRes.sites[idx];
  assert.strictEqual(c.id, p.id, `Site ${idx} ID match`);
  assert.strictEqual(c.river, p.river, `Site ${idx} river match`);
  assert.strictEqual(c.grossHead, p.grossHead, `Site ${idx} grossHead match`);
  assert.strictEqual(c.capacityMw, p.capacityMw, `Site ${idx} capacityMw match`);
  assert.strictEqual(c.score, p.score, `Site ${idx} MCDA score match`);
  assert.strictEqual(c.intake.lat, p.intake.lat, `Site ${idx} intake lat match`);
  assert.strictEqual(c.powerhouse.lat, p.powerhouse.lat, `Site ${idx} powerhouse lat match`);
}
console.log(`PASS | Tamakoshi regression test: preloaded (${preloadedRes.sites.length} sites) === custom polygon (${customRes.sites.length} sites)`);

// Also verify non-silent empty reason for an area with no stream network
const emptyRes = sandbox.detectSites({
  type: 'custom',
  crs: 'EPSG:4326',
  bounds: { south: 26.60, west: 85.00, north: 26.65, east: 85.05 },
  polygons: [],
  isPolygon: false
}, params);
assert.strictEqual(emptyRes.sites.length, 0);
assert.strictEqual(emptyRes.status, 'empty');
assert.ok(emptyRes.reason.includes('No stream network'), 'Empty area returns explicit diagnostic reason');
console.log(`PASS | Empty AOI returns explicit reason: "${emptyRes.reason}"`);

console.log('\nALL HIMAFLOW TESTS PASSED!');
