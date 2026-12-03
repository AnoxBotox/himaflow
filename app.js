/**
 * ====================================================================
 * WECS Nepal HYDEST Tool — Application Logic
 * Based on: WECS/DHM (1990) "Methodologies for Estimating Hydrological
 * Characteristics of Ungauged Locations in Nepal"
 * DHM (2004) Modified HYDEST for flood estimation.
 * ====================================================================
 */

'use strict';

/* ====================================================================
   CONSTANTS & EMPIRICAL DATA
   ==================================================================== */

const MONTH_NAMES  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTH_SHORT  = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS_PER_MON = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * WECS/DHM 1990 HYDEST Monthly Regression Coefficients
 * Formula: Q = C × A^A1 × (A5000 + 1)^A2 × MMP^A3
 * Source: WECS/DHM (1990)
 */
const HYDEST_COEFF = [
  { month: 'January',   C: 0.0142, A1: 0.0000, A2: 0.9777, A3: 0.0000 },
  { month: 'February',  C: 0.0122, A1: 0.0000, A2: 0.9766, A3: 0.0000 },
  { month: 'March',     C: 0.0100, A1: 0.0000, A2: 0.9948, A3: 0.0000 },
  { month: 'April',     C: 0.0080, A1: 0.0000, A2: 1.0435, A3: 0.0000 },
  { month: 'May',       C: 0.0084, A1: 0.0000, A2: 1.0898, A3: 0.0000 },
  { month: 'June',      C: 0.0069, A1: 0.9968, A2: 0.0000, A3: 0.2610 },
  { month: 'July',      C: 0.0212, A1: 0.0000, A2: 1.0093, A3: 0.2523 },
  { month: 'August',    C: 0.0255, A1: 0.0000, A2: 0.9963, A3: 0.2620 },
  { month: 'September', C: 0.0168, A1: 0.0000, A2: 0.9894, A3: 0.2878 },
  { month: 'October',   C: 0.0097, A1: 0.0000, A2: 0.9880, A3: 0.2508 },
  { month: 'November',  C: 0.0018, A1: 0.9605, A2: 0.0000, A3: 0.3910 },
  { month: 'December',  C: 0.0015, A1: 0.9605, A2: 0.0000, A3: 0.3607 },
];

/**
 * DHM 2004 Flood Estimation Coefficients
 * Formula: Q_T = k × A3000^b
 * Source: DHM (2004)
 */
const DHM2004_COEFF = [
  { period: 2,   k: 1.877, b: 0.878, use: 'Diversion weirs, low-risk structures' },
  { period: 5,   k: 2.997, b: 0.891, use: 'Minor bridges, check dams' },
  { period: 10,  k: 3.950, b: 0.899, use: 'Major culverts, small dams' },
  { period: 25,  k: 5.381, b: 0.907, use: 'Spillway design (small dams)' },
  { period: 50,  k: 6.848, b: 0.912, use: 'Major bridges, medium dams' },
  { period: 100, k: 8.550, b: 0.916, use: 'Large dams, critical infrastructure' },
];

/**
 * Nepal River Basin Presets (approximate values for demonstration)
 */
const PRESETS = {
  marsyangdi: { name: 'Marsyangdi River (Bimalnagar/Damauli)', area: 4100,  a5000: 3800, mmp: 1750, a3000: 3000 },
  seti:       { name: 'Seti Gandaki (Pokhara)',             area: 1350,  a5000:  950, mmp: 2650, a3000:  850 },
  kaligandaki:{ name: 'Kali Gandaki (Ramdi)',               area: 12120, a5000: 7200, mmp: 1200, a3000: 6000 },
  budhi:      { name: 'Budhi Gandaki River (Benighat)',     area: 5005,  a5000: 2800, mmp: 1500, a3000: 2200 },
  tamakoshi:  { name: 'Tamakoshi River (Busti/Charikot)',   area: 1650,  a5000: 1200, mmp: 1700, a3000: 1000 },
  sunkoshi:   { name: 'Sun Koshi (Khurkot)',                area: 18400, a5000:14500, mmp: 1400, a3000:12000 },
  arun:       { name: 'Arun River (Simle)',                 area: 25700, a5000: 4200, mmp: 1400, a3000: 3500 },
  dudh:       { name: 'Dudh Koshi (Rabuwa Bazar)',          area: 3712,  a5000: 2400, mmp: 1850, a3000: 2100 },
  trishuli:   { name: 'Trishuli River (Betrawati)',         area: 3211,  a5000: 2450, mmp: 1650, a3000: 2100 },
  bheri:      { name: 'Bheri River (Samaijibagar)',         area: 12290, a5000: 4500, mmp: 1400, a3000: 3800 },
  chameliya:  { name: 'Chameliya Khola (Gokuleshwor)',      area: 1150,  a5000:  850, mmp: 1350, a3000:  750 },
};

/** Season classification by month index (0=Jan) */
const SEASON_MAP = {
  0: 'Winter', 1: 'Winter', 2: 'Pre-monsoon',
  3: 'Pre-monsoon', 4: 'Pre-monsoon', 5: 'Monsoon',
  6: 'Monsoon', 7: 'Monsoon', 8: 'Monsoon',
  9: 'Post-monsoon', 10: 'Post-monsoon', 11: 'Winter',
};

const SEASON_CSS = {
  'Monsoon':      { pill: 'sp-monsoon',  bar: 'flow-bar-monsoon',     hex: '#ef4444' },
  'Post-monsoon': { pill: 'sp-post',     bar: 'flow-bar-postmonsoon', hex: '#f59e0b' },
  'Pre-monsoon':  { pill: 'sp-pre',      bar: 'flow-bar-premonsoon',  hex: '#10b981' },
  'Winter':       { pill: 'sp-winter',   bar: 'flow-bar-winter',      hex: '#0ea5e9' },
};

/* ====================================================================
   APPLICATION STATE
   ==================================================================== */

let state = {
  hydestResults:  null,  // { results[], flows[], stats{}, inputs{} }
  floodResults:   null,  // { results[] }
  charts: {},            // { hydest, flood, fdc }
};

/* ====================================================================
   CORE CALCULATION FUNCTIONS
   ==================================================================== */

/**
 * Calculate HYDEST monthly mean flows.
 * Q = C × A^A1 × (A5000 + 1)^A2 × MMP^A3
 * When an exponent is 0, that term equals 1 (A^0 = 1).
 */
function calcHYDEST(totalArea, area5000, mmp) {
  return HYDEST_COEFF.map(({ C, A1, A2, A3, month }) => {
    const tA    = A1 === 0 ? 1 : Math.pow(totalArea, A1);
    const tA5k  = A2 === 0 ? 1 : Math.pow(area5000 + 1, A2);
    const tMMP  = A3 === 0 ? 1 : Math.pow(mmp, A3);
    return { month, Q: C * tA * tA5k * tMMP };
  });
}

/**
 * Calculate DHM 2004 flood flows for given area below 3000m.
 * Q_T = k × A3000^b
 */
function calcFloodDHM2004(area3000) {
  return DHM2004_COEFF.map(({ period, k, b, use }) => ({
    period,
    Q: k * Math.pow(area3000, b),
    exceedance: (1 / period * 100).toFixed(1) + '%',
    use,
  }));
}

/**
 * Build a Flow Duration Curve from an array of monthly flows.
 * Uses Weibull plotting position: P = m / (n+1)
 */
function buildFDC(flows) {
  const sorted = [...flows].sort((a, b) => b - a);
  return sorted.map((Q, i) => ({ Q, P: (i + 1) / (sorted.length + 1) * 100 }));
}

/** Linearly interpolate Q at a given exceedance probability P from an FDC. */
function fdcInterp(fdc, targetP) {
  if (targetP <= fdc[0].P) return fdc[0].Q;
  if (targetP >= fdc[fdc.length - 1].P) return fdc[fdc.length - 1].Q;
  for (let i = 0; i < fdc.length - 1; i++) {
    if (fdc[i].P <= targetP && fdc[i + 1].P >= targetP) {
      const t = (targetP - fdc[i].P) / (fdc[i + 1].P - fdc[i].P);
      return fdc[i].Q + t * (fdc[i + 1].Q - fdc[i].Q);
    }
  }
  return fdc[fdc.length - 1].Q;
}

/** Annual flow volume in Mm³ */
function annualVolume(flows) {
  return flows.reduce((sum, Q, i) => sum + Q * DAYS_PER_MON[i] * 86400 / 1e6, 0);
}

/* ====================================================================
   UI HELPERS
   ==================================================================== */

function el(id) { return document.getElementById(id); }
function fmt(n, d = 3) { return (n === null || n === undefined) ? '—' : n.toFixed(d); }

function showToast(msg, type = 'info') {
  const wrap = el('toast');
  const t = document.createElement('div');
  t.className = `toast${type === 'success' ? ' t-success' : type === 'error' ? ' t-error' : ''}`;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

function animateStat(id, value, decimals = 2) {
  const el2 = el(id);
  if (!el2) return;
  el2.classList.remove('pop');
  void el2.offsetWidth;
  el2.classList.add('pop');
  const start = Date.now(), dur = 550, from = 0;
  const tick = () => {
    const prog = Math.min(1, (Date.now() - start) / dur);
    const eased = 1 - Math.pow(1 - prog, 3);
    el2.textContent = (from + (value - from) * eased).toFixed(decimals);
    if (prog < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function switchTab(name) {
  document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-selected', 'false');
  });
  const sec = el(`tab-${name}`);
  const btn = el(`nav-${name}`);
  if (sec) sec.classList.add('active');
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-selected', 'true'); }
  if (name === 'hydrosite') {
    if (typeof initHydroSite === 'function' && (!window.HS || !window.HS.map)) {
      initHydroSite();
    }
    const m = (window.HS && window.HS.map) || (typeof hsState !== 'undefined' && hsState.map);
    if (m) {
      setTimeout(() => m.invalidateSize(), 150);
    }
  }
}

function isDark() { return document.documentElement.getAttribute('data-theme') !== 'light'; }

function chartDefaults() {
  const dark = isDark();
  return {
    grid:  dark ? 'rgba(14,165,233,0.07)' : 'rgba(0,0,0,0.07)',
    label: dark ? '#475569' : '#94a3b8',
    bg:    dark ? 'rgba(10,20,45,0.95)' : 'rgba(255,255,255,0.95)',
    title: dark ? '#7dd3fc' : '#1e40af',
    body:  dark ? '#cbd5e1' : '#334155',
  };
}

/* ====================================================================
   VALIDATION
   ==================================================================== */

function validateHYDEST(area, area5k, mmp) {
  const errs = [], warns = [];
  if (isNaN(area)  || area  <= 0) errs.push('Total basin area is required and must be > 0.');
  if (isNaN(area5k) || area5k < 0) errs.push('Area below 5000m is required and must be ≥ 0.');
  if (isNaN(mmp)  || mmp   <= 0) errs.push('Mean Monsoon Precipitation is required and must be > 0.');
  if (!errs.length) {
    if (area5k > area) errs.push('Area below 5000m cannot exceed total basin area.');
    if (area < 100) warns.push('⚠️ Basin area < 100 km² — HYDEST accuracy may be reduced. Consider the MIP method for small catchments.');
    if (mmp < 300)  warns.push('⚠️ Very low MMP value. Typical Nepal range: 300–3500 mm. Please verify.');
    if (mmp > 4000) warns.push('⚠️ Unusually high MMP. Verify against DHM isohyetal maps.');
  }
  return { errs, warns };
}

function showValidity(errs, warns) {
  const box = el('validity-box');
  if (errs.length) {
    box.className = 'validity-box validity-err';
    box.innerHTML = errs.map(e => `❌ ${e}`).join('<br>');
  } else if (warns.length) {
    box.className = 'validity-box validity-warn';
    box.innerHTML = warns.map(w => w).join('<br>');
  } else {
    box.className = 'validity-box validity-ok';
    box.textContent = '✅ Inputs are within the typical HYDEST applicability range.';
  }
  box.style.display = 'block';
}

/* ====================================================================
   HYDEST CALCULATOR — MAIN FUNCTION
   ==================================================================== */

function runHYDEST() {
  const area  = parseFloat(el('total-area').value);
  const area5k = parseFloat(el('area-5000').value);
  const mmp   = parseFloat(el('mmp').value);

  const { errs, warns } = validateHYDEST(area, area5k, mmp);
  showValidity(errs, warns);
  if (errs.length) return;

  // ── Core calculation ──
  const results = calcHYDEST(area, area5k, mmp);
  const flows   = results.map(r => r.Q);
  const meanQ   = flows.reduce((a, b) => a + b, 0) / 12;
  const maxQ    = Math.max(...flows);
  const minQ    = Math.min(...flows);
  const volMm3  = annualVolume(flows);
  const specQ   = meanQ * 1000 / area;         // L/s/km²
  const runoff  = volMm3 * 1e6 / (area * 1e6) * 1000; // mm/yr

  // FDC analysis
  const fdc  = buildFDC(flows);
  const q50  = fdcInterp(fdc, 50);
  const q75  = fdcInterp(fdc, 75);
  const q85  = fdcInterp(fdc, 85);
  const q90  = fdcInterp(fdc, 90);
  const q95  = fdcInterp(fdc, 95);

  state.hydestResults = {
    results, flows, fdc,
    inputs: { area, area5k, mmp },
    stats: { meanQ, maxQ, minQ, volMm3, specQ, runoff, q50, q75, q85, q90, q95 },
  };

  // ── Populate UI ──
  renderStats({ meanQ, maxQ, minQ, volMm3, specQ, runoff });
  renderHydestTable(results, flows, meanQ, volMm3, area);
  renderHydestChart(flows);
  renderSensitivity(area, area5k, mmp, flows);
  renderDesignFlows({ q50, q75, q85, q90, q95, meanQ });
  updateFDCTab(flows, fdc, { q50, q75, q85, q90, q95 });

  el('hydest-results').style.display = 'block';
  el('hydest-results').style.animation = 'slideUp 0.4s ease';

  showToast('✅ Monthly flows calculated successfully!', 'success');

  // Scroll to results after a short delay
  setTimeout(() => el('hydest-results').scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
}

function clearHYDEST() {
  ['total-area','area-5000','mmp','project-name'].forEach(id => { const e = el(id); if (e) e.value = ''; });
  el('validity-box').style.display = 'none';
  el('hydest-results').style.display = 'none';
  el('preset-select').value = '';
  state.hydestResults = null;
  el('fdc-empty').style.display = 'block';
  el('fdc-content').style.display = 'none';
  if (state.charts.hydest) { state.charts.hydest.destroy(); state.charts.hydest = null; }
  if (state.charts.fdc)    { state.charts.fdc.destroy();    state.charts.fdc = null; }
}

/* ====================================================================
   RENDER FUNCTIONS — HYDEST
   ==================================================================== */

function renderStats({ meanQ, maxQ, minQ, volMm3, specQ, runoff }) {
  animateStat('st-mean', meanQ, 3);
  animateStat('st-max',  maxQ,  3);
  animateStat('st-min',  minQ,  3);
  animateStat('st-vol',  volMm3, 1);
  animateStat('st-spq',  specQ,  1);
  animateStat('st-rof',  runoff, 0);
}

function renderHydestTable(results, flows, meanQ, volMm3, totalArea) {
  const maxQ = Math.max(...flows);
  const minQ = Math.min(...flows);
  const totalVol = annualVolume(flows);

  el('hydest-tbody').innerHTML = results.map((r, i) => {
    const season  = SEASON_MAP[i];
    const sc      = SEASON_CSS[season];
    const vol     = r.Q * DAYS_PER_MON[i] * 86400 / 1e6;
    const pct     = (r.Q / (meanQ * 12)) * 100;
    const specQ   = r.Q * 1000 / totalArea;
    const barW    = (r.Q / maxQ * 90).toFixed(1);
    const rowCls  = r.Q === maxQ ? 'row-peak' : r.Q === minQ ? 'row-min' : '';

    return `<tr class="${rowCls}">
      <td class="text-cell" style="font-weight:600">${r.month}</td>
      <td class="text-cell"><span class="season-pill ${sc.pill}">${season}</span></td>
      <td>${fmt(r.Q, 3)}</td>
      <td>${fmt(specQ, 2)}</td>
      <td>${fmt(vol, 2)}</td>
      <td>${pct.toFixed(1)}%</td>
      <td>
        <div class="flow-cell">
          <div class="flow-bar ${sc.bar}" style="width:${barW}px"></div>
        </div>
      </td>
    </tr>`;
  }).join('');

  el('hydest-tfoot').innerHTML = `<tr>
    <td class="text-cell" colspan="2">Annual Mean / Total</td>
    <td>${fmt(meanQ, 3)}</td>
    <td>${fmt(meanQ * 1000 / totalArea, 2)}</td>
    <td>${fmt(totalVol, 1)}</td>
    <td>100%</td>
    <td>—</td>
  </tr>`;
}

function renderHydestChart(flows) {
  const ctx = el('chart-hydest').getContext('2d');
  if (state.charts.hydest) state.charts.hydest.destroy();

  const C = chartDefaults();
  const barColors   = flows.map((_, i) => SEASON_CSS[SEASON_MAP[i]].hex + 'bb');
  const borderColors = flows.map((_, i) => SEASON_CSS[SEASON_MAP[i]].hex);
  const mean = flows.reduce((a, b) => a + b, 0) / 12;

  state.charts.hydest = new Chart(ctx, {
    data: {
      labels: MONTH_SHORT,
      datasets: [
        {
          type: 'bar',
          label: 'Monthly Mean Flow (m³/s)',
          data: flows,
          backgroundColor: barColors,
          borderColor: borderColors,
          borderWidth: 2,
          borderRadius: 6,
          borderSkipped: false,
          order: 2,
        },
        {
          type: 'line',
          label: `Annual Mean (${mean.toFixed(2)} m³/s)`,
          data: new Array(12).fill(mean),
          borderColor: 'rgba(255,255,255,0.35)',
          borderDash: [7, 4],
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
          tension: 0,
          order: 1,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 900, easing: 'easeOutQuart' },
      plugins: {
        legend: {
          labels: { color: C.label, font: { family: 'Inter', size: 12 }, usePointStyle: true, padding: 16 },
        },
        tooltip: {
          backgroundColor: C.bg, titleColor: C.title, bodyColor: C.body,
          borderColor: 'rgba(14,165,233,0.3)', borderWidth: 1, padding: 12,
          callbacks: {
            label: ctx => ctx.dataset.type === 'line'
              ? ` ${ctx.parsed.y.toFixed(2)} m³/s (mean)`
              : ` ${ctx.parsed.y.toFixed(3)} m³/s`,
          },
        },
      },
      scales: {
        x: { grid: { color: C.grid }, ticks: { color: C.label, font: { family: 'Inter', size: 11 } } },
        y: {
          grid: { color: C.grid },
          ticks: { color: C.label, font: { family: 'JetBrains Mono', size: 11 } },
          title: { display: true, text: 'Mean Flow (m³/s)', color: C.label, font: { family: 'Inter', size: 11 } },
        },
      },
    },
  });
}

function renderSensitivity(area, area5k, mmp, baseFlows) {
  const grid = el('sens-grid');
  if (!grid) return;
  const mmpLow  = mmp * 0.9;
  const mmpHigh = mmp * 1.1;
  const low  = calcHYDEST(area, area5k, mmpLow).map(r => r.Q);
  const high = calcHYDEST(area, area5k, mmpHigh).map(r => r.Q);

  el('sens-grid').innerHTML = MONTH_NAMES.map((m, i) => `
    <div class="sens-tile">
      <div class="sens-month">${m.slice(0,3)}</div>
      <div class="sens-up">▲ ${fmt(high[i], 3)}</div>
      <div class="sens-base">${fmt(baseFlows[i], 3)}</div>
      <div class="sens-dn">▼ ${fmt(low[i], 3)}</div>
    </div>`).join('');
}

function renderDesignFlows({ q50, q75, q85, q90, q95, meanQ }) {
  const grid = el('design-flow-grid');
  if (!grid) return;
  const flows = [
    { label: 'Qₘₑₐₙ', sub: 'Mean annual flow',    val: meanQ, color: '#8b5cf6', use: 'Resource assessment' },
    { label: 'Q₅₀',   sub: 'Median flow (50% exc)', val: q50,   color: '#0ea5e9', use: 'Water availability' },
    { label: 'Q₇₅',   sub: 'Low flow (75% exc)',    val: q75,   color: '#06b6d4', use: 'Dry season planning' },
    { label: 'Q₈₅',   sub: 'Design flow (85% exc)', val: q85,   color: '#10b981', use: 'Run-of-river hydro' },
    { label: 'Q₉₀',   sub: 'Env. flow (90% exc)',   val: q90,   color: '#f59e0b', use: 'Environmental flow' },
    { label: 'Q₉₅',   sub: 'Drought flow (95% exc)',val: q95,   color: '#ef4444', use: 'Water supply min.' },
  ];
  grid.innerHTML = flows.map(f => `
    <div class="df-tile">
      <div class="df-label" style="color:${f.color}">${f.label}</div>
      <div class="df-sublabel">${f.use}</div>
      <div class="df-value" style="color:${f.color}">${fmt(f.val, 3)}</div>
      <div class="df-unit">m³/s &nbsp;|&nbsp; ${f.sub}</div>
    </div>`).join('');
}

/* ====================================================================
   FLOOD FLOW (DHM 2004)
   ==================================================================== */

function runFlood() {
  const area3000 = parseFloat(el('area-3000').value);
  if (isNaN(area3000) || area3000 <= 0) {
    showToast('❌ Enter a valid basin area below 3000m.', 'error');
    return;
  }

  const selected = [...document.querySelectorAll('input[name="rp"]:checked')]
    .map(cb => parseInt(cb.value));
  if (!selected.length) { showToast('⚠️ Select at least one return period.', 'error'); return; }

  const allResults = calcFloodDHM2004(area3000);
  const results = allResults.filter(r => selected.includes(r.period));
  state.floodResults = { results, area3000 };

  renderFloodTable(results);
  renderFloodChart(results);
  renderFloodRatios(results);

  el('flood-results').style.display = 'block';
  showToast('✅ Flood flows calculated!', 'success');
  setTimeout(() => el('flood-results').scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
}

function clearFlood() {
  el('area-3000').value = '';
  el('flood-results').style.display = 'none';
  state.floodResults = null;
  if (state.charts.flood) { state.charts.flood.destroy(); state.charts.flood = null; }
}

function renderFloodTable(results) {
  el('flood-tbody').innerHTML = results.map(r => `<tr>
    <td class="text-cell" style="font-weight:700; color:var(--coral)">Q<sub>${r.period}</sub> &nbsp;—&nbsp; ${r.period}-year</td>
    <td>${r.exceedance}</td>
    <td style="font-size:1.05em; font-weight:800; color:var(--sky)">${r.Q.toFixed(1)}</td>
    <td class="text-cell" style="font-size:0.77em; color:var(--txt-dim)">${r.use}</td>
  </tr>`).join('');
}

function renderFloodChart(results) {
  const ctx = el('chart-flood').getContext('2d');
  if (state.charts.flood) state.charts.flood.destroy();
  const C = chartDefaults();

  const grad = ctx.createLinearGradient(0, 0, 0, 280);
  grad.addColorStop(0, 'rgba(239,68,68,0.55)');
  grad.addColorStop(1, 'rgba(239,68,68,0.05)');

  state.charts.flood = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: results.map(r => `Q${r.period}`),
      datasets: [{
        label: 'Peak Flood Discharge (m³/s)',
        data: results.map(r => r.Q),
        backgroundColor: grad,
        borderColor: '#ef4444',
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 800, easing: 'easeOutQuart' },
      plugins: {
        legend: { labels: { color: C.label, font: { family: 'Inter', size: 12 } } },
        tooltip: {
          backgroundColor: C.bg, titleColor: '#fca5a5', bodyColor: C.body,
          borderColor: 'rgba(239,68,68,0.3)', borderWidth: 1, padding: 12,
          callbacks: { label: ctx => ` ${ctx.parsed.y.toFixed(1)} m³/s` },
        },
      },
      scales: {
        x: { grid: { color: C.grid }, ticks: { color: C.label, font: { family: 'Inter', size: 12, weight: 600 } } },
        y: {
          grid: { color: C.grid },
          ticks: { color: C.label, font: { family: 'JetBrains Mono', size: 11 } },
          title: { display: true, text: 'Peak Discharge (m³/s)', color: C.label, font: { family: 'Inter', size: 11 } },
        },
      },
    },
  });
}

function renderFloodRatios(results) {
  const q10 = results.find(r => r.period === 10);
  if (!q10) { el('flood-ratio-card').style.display = 'none'; return; }
  el('flood-ratio-card').style.display = 'block';
  el('flood-ratio-grid').innerHTML = results.map(r => `
    <div class="ratio-tile">
      <div class="ratio-label">Q${r.period} / Q₁₀</div>
      <div class="ratio-value">${(r.Q / q10.Q).toFixed(3)}</div>
    </div>`).join('');
}

function exportFloodExcel() {
  if (!state.floodResults) { showToast('⚠️ No flood results to export.', 'error'); return; }
  const wb = XLSX.utils.book_new();
  const wsData = [
    ['WECS Nepal HYDEST — DHM 2004 Flood Flow Report'],
    [`Area below 3000m: ${state.floodResults.area3000} km²`],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    ['Return Period (yr)', 'Exceedance Probability', 'Peak Q (m³/s)', 'Typical Use'],
    ...state.floodResults.results.map(r => [r.period, r.exceedance, parseFloat(r.Q.toFixed(2)), r.use]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsData), 'Flood Flows');
  XLSX.writeFile(wb, 'DHM2004_Flood_Flows.xlsx');
  showToast('✅ Excel downloaded!', 'success');
}

/* ====================================================================
   FLOW DURATION CURVE
   ==================================================================== */

function updateFDCTab(flows, fdc, { q50, q75, q85, q90, q95 }) {
  el('fdc-empty').style.display = 'none';
  el('fdc-content').style.display = 'block';

  const meanQ = flows.reduce((a, b) => a + b, 0) / 12;

  // FDC stats list
  const items = [
    { key: 'Q₅₀',  desc: 'Median flow — 50% exceedance',        val: q50,  color: '#0ea5e9' },
    { key: 'Q₇₅',  desc: 'Low flow threshold — 75% exceedance', val: q75,  color: '#06b6d4' },
    { key: 'Q₈₅',  desc: 'Run-of-river design flow',            val: q85,  color: '#10b981' },
    { key: 'Q₉₀',  desc: 'Environmental / minimum flow',        val: q90,  color: '#f59e0b' },
    { key: 'Q₉₅',  desc: 'Drought flow — 95% exceedance',      val: q95,  color: '#ef4444' },
    { key: 'Qₘₑₐₙ',desc: 'Annual mean flow',                    val: meanQ,color: '#8b5cf6' },
  ];
  el('fdc-stat-list').innerHTML = items.map(s => `
    <div class="fdc-stat-row">
      <div class="fdc-stat-info">
        <span class="fdc-stat-key" style="color:${s.color}">${s.key}</span>
        <span class="fdc-stat-desc">${s.desc}</span>
      </div>
      <div>
        <div class="fdc-stat-val" style="color:${s.color}">${fmt(s.val, 3)}</div>
        <div class="fdc-stat-u">m³/s</div>
      </div>
    </div>`).join('');

  window._q85 = q85;
  renderFDCChart(fdc);
  updateHydropower();
}

function renderFDCChart(fdc) {
  const ctx = el('chart-fdc').getContext('2d');
  if (state.charts.fdc) state.charts.fdc.destroy();
  const C = chartDefaults();

  const grad = ctx.createLinearGradient(0, 0, ctx.canvas.width, 0);
  grad.addColorStop(0,    'rgba(239,68,68,0.35)');
  grad.addColorStop(0.42, 'rgba(14,165,233,0.35)');
  grad.addColorStop(1,    'rgba(16,185,129,0.25)');

  state.charts.fdc = new Chart(ctx, {
    type: 'line',
    data: {
      labels: fdc.map(p => p.P.toFixed(1) + '%'),
      datasets: [{
        label: 'Flow Duration Curve',
        data: fdc.map(p => p.Q),
        borderColor: '#0ea5e9',
        backgroundColor: grad,
        borderWidth: 3,
        pointBackgroundColor: fdc.map((p, i) => {
          if (i === 0) return '#ef4444';
          if (i === fdc.length - 1) return '#10b981';
          return '#0ea5e9';
        }),
        pointRadius: 7, pointHoverRadius: 10,
        fill: true, tension: 0.35,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      plugins: {
        legend: { labels: { color: C.label, font: { family: 'Inter', size: 12 } } },
        tooltip: {
          backgroundColor: C.bg, titleColor: C.title, bodyColor: C.body,
          borderColor: 'rgba(14,165,233,0.3)', borderWidth: 1, padding: 12,
          callbacks: {
            title: items => `Exceedance: ${items[0].label}`,
            label: ctx => ` Flow: ${ctx.parsed.y.toFixed(3)} m³/s`,
          },
        },
      },
      scales: {
        x: {
          grid: { color: C.grid },
          ticks: { color: C.label, font: { family: 'Inter', size: 11 } },
          title: { display: true, text: 'Exceedance Probability (%)', color: C.label, font: { family: 'Inter', size: 12 } },
        },
        y: {
          grid: { color: C.grid },
          ticks: { color: C.label, font: { family: 'JetBrains Mono', size: 11 } },
          title: { display: true, text: 'Flow (m³/s)', color: C.label, font: { family: 'Inter', size: 11 } },
        },
      },
    },
  });
}

function getProjectSlug(fallback = 'Nepal') {
  const raw = el('project-name')?.value?.trim() || state.projectName || fallback;
  return raw.replace(/[^\w\-]+/g, '_');
}

function downloadCanvasAsPng(canvas, filename) {
  const dark = isDark();
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const ctx = off.getContext('2d');
  ctx.fillStyle = dark ? '#0a142d' : '#ffffff';
  ctx.fillRect(0, 0, off.width, off.height);
  ctx.drawImage(canvas, 0, 0);

  const a = document.createElement('a');
  a.href = off.toDataURL('image/png', 1.0);
  a.download = filename;
  a.click();
}

function downloadMonthlyChart() {
  const canvas = el('chart-hydest');
  if (!canvas || !state.hydestResults) { showToast('⚠️ Run HYDEST calculation first to generate the chart.', 'error'); return; }
  downloadCanvasAsPng(canvas, `HYDEST_Monthly_Hydrograph_${getProjectSlug('Nepal')}.png`);
  showToast('✅ Monthly Flow Hydrograph downloaded as PNG image!', 'success');
}

function downloadFloodChart() {
  const canvas = el('chart-flood');
  if (!canvas || !state.floodResults) { showToast('⚠️ Run Flood Flow calculation first to generate the chart.', 'error'); return; }
  downloadCanvasAsPng(canvas, `HYDEST_Flood_Frequency_Curve_${getProjectSlug('Nepal')}.png`);
  showToast('✅ Flood Frequency Curve downloaded as PNG image!', 'success');
}

function downloadFDCChart() {
  const canvas = el('chart-fdc');
  if (!canvas || !state.hydestResults) { showToast('⚠️ Run HYDEST calculation first to generate the FDC.', 'error'); return; }
  downloadCanvasAsPng(canvas, `HYDEST_Flow_Duration_Curve_${getProjectSlug('Project')}.png`);
  showToast('✅ FDC Chart downloaded as PNG image!', 'success');
}

function exportFDCCsv() {
  if (!state.hydestResults) { showToast('⚠️ Run HYDEST calculation first.', 'error'); return; }
  const fdc = state.hydestResults.fdc;
  const area = state.hydestResults.inputs.area;
  const projectName = el('project-name')?.value?.trim() || state.projectName || 'HYDEST Project';
  const header = ['Exceedance Probability (%)', 'Flow Q (m³/s)', 'Specific Discharge (L/s/km²)', 'Estimated Power at 100m Net Head (kW)'];
  const rows = fdc.map(p => {
    const spQ = (p.Q / area) * 1000;
    const pwr = 9.81 * p.Q * 100 * 0.85;
    return [p.P.toFixed(2), p.Q.toFixed(3), spQ.toFixed(2), pwr.toFixed(1)];
  });
  const csvContent = [
    `# WECS Nepal HYDEST — Flow Duration Curve Data`,
    `# Project: ${projectName}`,
    `# Total Catchment Area: ${area} km²`,
    `# Date: ${new Date().toLocaleDateString()}`,
    header.join(','),
    ...rows.map(r => r.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HYDEST_FDC_${getProjectSlug('Project')}.csv`;
  a.click();
  showToast('✅ FDC CSV exported!', 'success');
}

function exportFDCExcel() {
  if (!state.hydestResults) { showToast('⚠️ Run HYDEST calculation first.', 'error'); return; }
  const fdc = state.hydestResults.fdc;
  const { area } = state.hydestResults.inputs;
  const { meanQ, q50, q75, q85, q90, q95 } = state.hydestResults.stats;
  const projectName = el('project-name')?.value?.trim() || state.projectName || 'HYDEST Project';
  const wb = XLSX.utils.book_new();
  const wsData = [
    ['WECS Nepal HYDEST — Flow Duration Curve & Hydropower Analysis'],
    [`Project: ${projectName}`],
    [`Total Catchment Area: ${area} km²`],
    [`Mean Annual Flow: ${meanQ.toFixed(3)} m³/s`],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    ['Exceedance Probability (%)', 'Flow Q (m³/s)', 'Specific Discharge (L/s/km²)', 'Power Potential at 100m Head (kW)'],
    ...fdc.map(p => [
      parseFloat(p.P.toFixed(2)),
      parseFloat(p.Q.toFixed(3)),
      parseFloat(((p.Q / area) * 1000).toFixed(2)),
      parseFloat((9.81 * p.Q * 100 * 0.85).toFixed(1))
    ]),
    [],
    ['Key Design Discharge Benchmarks'],
    ['Q50 (Median Flow)', parseFloat(q50.toFixed(3)), 'm³/s'],
    ['Q75 (Low Flow)', parseFloat(q75.toFixed(3)), 'm³/s'],
    ['Q85 (Run-of-River Design Flow)', parseFloat(q85.toFixed(3)), 'm³/s'],
    ['Q90 (Environmental Flow)', parseFloat(q90.toFixed(3)), 'm³/s'],
    ['Q95 (Drought Minimum)', parseFloat(q95.toFixed(3)), 'm³/s'],
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsData), 'Flow Duration Curve');
  XLSX.writeFile(wb, `HYDEST_FDC_${projectName.replace(/\s+/g, '_')}.xlsx`);
  showToast('✅ FDC Excel spreadsheet downloaded!', 'success');
}

window.downloadFDCChart = downloadFDCChart;
window.exportFDCCsv = exportFDCCsv;
window.exportFDCExcel = exportFDCExcel;

function updateHydropower() {
  const head = parseFloat(el('net-head').value);
  const eta  = parseFloat(el('efficiency').value) || 0.85;
  const q85  = window._q85;
  const pwrEl = el('hydro-power');
  const brkEl = el('hydro-breakdown');

  if (!q85 || isNaN(head) || head <= 0) {
    if (pwrEl) pwrEl.textContent = '— kW';
    if (brkEl) brkEl.textContent = 'Enter net head to estimate generating capacity.';
    return;
  }

  const kw = eta * 1000 * 9.81 * q85 * head / 1000;
  const mw = kw / 1000;

  if (pwrEl) pwrEl.textContent = mw >= 1 ? `${mw.toFixed(3)} MW` : `${kw.toFixed(0)} kW`;
  if (brkEl) brkEl.innerHTML =
    `η = ${eta} &nbsp;|&nbsp; Q₈₅ = ${fmt(q85,3)} m³/s &nbsp;|&nbsp; H = ${head} m<br>` +
    `P = ${eta} × 9.81 × ${fmt(q85,3)} × ${head} ÷ 1000 = <strong>${kw.toFixed(0)} kW</strong>`;
}

/* ====================================================================
   UNIT CONVERTER
   ==================================================================== */

function convertUnits(from) {
  switch (from) {
    case 'cms': {
      const v = parseFloat(el('conv-cms').value);
      el('conv-cusec').value = isNaN(v) ? '' : (v * 35.3147).toFixed(3);
      break;
    }
    case 'cusec': {
      const v = parseFloat(el('conv-cusec').value);
      el('conv-cms').value = isNaN(v) ? '' : (v / 35.3147).toFixed(4);
      break;
    }
    case 'km2': {
      const v = parseFloat(el('conv-km2').value);
      el('conv-ha').value = isNaN(v) ? '' : (v * 100).toFixed(1);
      break;
    }
    case 'ha': {
      const v = parseFloat(el('conv-ha').value);
      el('conv-km2').value = isNaN(v) ? '' : (v / 100).toFixed(4);
      break;
    }
    case 'mm3': {
      const v = parseFloat(el('conv-mm3').value);
      el('conv-gl').value = isNaN(v) ? '' : (v * 1000).toFixed(2);
      break;
    }
    case 'gl': {
      const v = parseFloat(el('conv-gl').value);
      el('conv-mm3').value = isNaN(v) ? '' : (v / 1000).toFixed(5);
      break;
    }
  }
}

/* ====================================================================
   EXPORT FUNCTIONS
   ==================================================================== */

function exportPDF() {
  if (!state.hydestResults) { showToast('⚠️ No results to export.', 'error'); return; }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  const { results, stats, inputs } = state.hydestResults;
  const { area, area5k, mmp } = inputs;
  const { meanQ, maxQ, minQ, volMm3, specQ, runoff, q85, q95 } = stats;
  const projectName = el('project-name').value || 'Untitled Project';

  // ── Header band ──
  doc.setFillColor(5, 14, 31);
  doc.rect(0, 0, 210, 45, 'F');

  doc.setFillColor(14, 165, 233);
  doc.rect(0, 0, 5, 45, 'F');

  doc.setTextColor(56, 189, 248); // sky-light
  doc.setFontSize(22); doc.setFont('helvetica', 'bold');
  doc.text('WECS Nepal', 14, 18);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(11); doc.setFont('helvetica', 'normal');
  doc.text('Hydrological Design Study Tool  |  HYDEST Report', 14, 27);

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 36);
  doc.text('WECS/DHM (1990) Methodology', 14, 42);

  // ── Project Info ──
  let y = 56;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15); doc.setFont('helvetica', 'bold');
  doc.text(projectName, 14, y); y += 10;

  doc.setFontSize(9); doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const info = [
    ['Method', 'WECS/DHM (1990) HYDEST'],
    ['Total Basin Area (A)', `${area} km²`],
    ['Area below 5000m (A₅₀₀₀)', `${area5k} km²`],
    ['Mean Monsoon Precipitation (MMP)', `${mmp} mm`],
  ];
  info.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold'); doc.text(label + ':', 14, y);
    doc.setFont('helvetica', 'normal'); doc.text(value, 90, y);
    y += 6;
  });

  // ── Statistics ──
  y += 4;
  doc.setFontSize(12); doc.setFont('helvetica', 'bold'); doc.setTextColor(14, 100, 185);
  doc.text('Annual Statistics', 14, y); y += 7;

  const statsArr = [
    ['Mean Annual Flow', `${meanQ.toFixed(3)} m³/s`],
    ['Peak Monthly Flow', `${maxQ.toFixed(3)} m³/s`],
    ['Minimum Monthly Flow', `${minQ.toFixed(3)} m³/s`],
    ['Annual Volume', `${volMm3.toFixed(1)} Mm³/yr`],
    ['Specific Discharge', `${specQ.toFixed(1)} L/s/km²`],
    ['Annual Runoff Depth', `${runoff.toFixed(0)} mm/yr`],
    ['Q₈₅ (Design Flow)', `${q85.toFixed(3)} m³/s`],
    ['Q₉₅ (Min. Water Supply)', `${q95.toFixed(3)} m³/s`],
  ];
  doc.setFontSize(9);
  statsArr.forEach(([lbl, val]) => {
    doc.setTextColor(51, 65, 85); doc.setFont('helvetica', 'bold'); doc.text(lbl + ':', 14, y);
    doc.setFont('helvetica', 'normal'); doc.text(val, 90, y); y += 6;
  });

  // ── Monthly Table ──
  y += 4;
  doc.autoTable({
    startY: y,
    head: [['Month', 'Season', 'Q (m³/s)', 'Specific Q (L/s/km²)', 'Volume (Mm³)', '% Annual']],
    body: results.map((r, i) => {
      const season = SEASON_MAP[i];
      const vol  = r.Q * DAYS_PER_MON[i] * 86400 / 1e6;
      const pct  = (r.Q / (meanQ * 12) * 100).toFixed(1);
      const spq  = (r.Q * 1000 / area).toFixed(2);
      return [r.month, season, r.Q.toFixed(4), spq, vol.toFixed(3), pct + '%'];
    }),
    foot: [['Annual Mean / Total', '—', meanQ.toFixed(4), (meanQ*1000/area).toFixed(2), volMm3.toFixed(2), '100%']],
    styles: { fontSize: 8, font: 'helvetica', cellPadding: 3 },
    headStyles: { fillColor: [14, 100, 185], textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [230, 242, 255], textColor: [15,23,42], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 251, 255] },
  });

  // ── HYDEST Coefficients Reference ──
  doc.addPage();
  doc.setFontSize(12); doc.setFont('helvetica', 'bold'); doc.setTextColor(14, 100, 185);
  doc.text('HYDEST Coefficient Reference (WECS/DHM 1990)', 14, 20);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(51,65,85);
  doc.text('Formula: Q = C × A^A₁ × (A₅₀₀₀ + 1)^A₂ × MMP^A₃', 14, 28);

  doc.autoTable({
    startY: 32,
    head: [['Month', 'C', 'A₁', 'A₂', 'A₃']],
    body: HYDEST_COEFF.map(c => [c.month, c.C, c.A1, c.A2, c.A3]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [14, 100, 185], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 251, 255] },
  });

  // ── Footer on all pages ──
  const pages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(148, 163, 184);
    doc.text('WECS Nepal HYDEST Tool | Based on WECS/DHM (1990) | For pre-feasibility purposes only — verify with site-specific data.', 14, 289);
    doc.text(`Page ${p} of ${pages}`, 196, 289, { align: 'right' });
  }

  doc.save(`${projectName.replace(/\s+/g,'_')}_HYDEST_Report.pdf`);
  showToast('✅ PDF report downloaded!', 'success');
}

function exportExcel() {
  if (!state.hydestResults) { showToast('⚠️ No results to export.', 'error'); return; }

  const { results, stats, inputs } = state.hydestResults;
  const { area, area5k, mmp } = inputs;
  const { meanQ, maxQ, minQ, volMm3, specQ, runoff, q50, q85, q90, q95 } = stats;
  const projectName = el('project-name').value || 'Untitled';

  const wb = XLSX.utils.book_new();

  // Monthly flows sheet
  const ws1Data = [
    [`WECS Nepal — HYDEST Monthly Flow Report`],
    [`Project: ${projectName}`],
    [`Method: WECS/DHM (1990) HYDEST`],
    [`Total Area (A): ${area} km²`, `A₅₀₀₀: ${area5k} km²`, `MMP: ${mmp} mm`],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    ['Annual Statistics'],
    ['Mean Annual Flow', `${meanQ.toFixed(3)} m³/s`],
    ['Peak Monthly Flow', `${maxQ.toFixed(3)} m³/s`],
    ['Minimum Monthly Flow', `${minQ.toFixed(3)} m³/s`],
    ['Annual Volume', `${volMm3.toFixed(1)} Mm³/yr`],
    ['Specific Discharge', `${specQ.toFixed(1)} L/s/km²`],
    ['Annual Runoff Depth', `${runoff.toFixed(0)} mm/yr`],
    ['Q₅₀ (Median Flow)', `${q50.toFixed(3)} m³/s`],
    ['Q₈₅ (Design Flow)', `${q85.toFixed(3)} m³/s`],
    ['Q₉₀ (Environmental Flow)', `${q90.toFixed(3)} m³/s`],
    ['Q₉₅ (Drought Flow)', `${q95.toFixed(3)} m³/s`],
    [],
    ['Month', 'Season', 'Q (m³/s)', 'Specific Q (L/s/km²)', 'Monthly Volume (Mm³)', '% of Annual'],
    ...results.map((r, i) => {
      const season = SEASON_MAP[i];
      const vol = r.Q * DAYS_PER_MON[i] * 86400 / 1e6;
      const pct = r.Q / (meanQ * 12) * 100;
      return [r.month, season, +r.Q.toFixed(5), +(r.Q*1000/area).toFixed(3), +vol.toFixed(4), +pct.toFixed(2)];
    }),
    ['Annual Mean / Total', '—', +meanQ.toFixed(5), +(meanQ*1000/area).toFixed(3), +volMm3.toFixed(2), 100],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws1Data), 'Monthly Flows');

  // Coefficients sheet
  const ws2Data = [
    ['HYDEST Coefficients — WECS/DHM 1990'],
    ['Month', 'C', 'A1', 'A2', 'A3'],
    ...HYDEST_COEFF.map(c => [c.month, c.C, c.A1, c.A2, c.A3]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws2Data), 'Coefficients');

  XLSX.writeFile(wb, `${projectName.replace(/\s+/g,'_')}_HYDEST.xlsx`);
  showToast('✅ Excel file downloaded!', 'success');
}

function copyResults() {
  if (!state.hydestResults) { showToast('⚠️ No results to copy.', 'error'); return; }
  const { results, stats } = state.hydestResults;
  const text = 'Month\tQ (m³/s)\n' +
    results.map(r => `${r.month}\t${r.Q.toFixed(4)}`).join('\n') +
    `\nAnnual Mean\t${stats.meanQ.toFixed(4)}`;
  navigator.clipboard.writeText(text)
    .then(() => showToast('✅ Copied to clipboard!', 'success'))
    .catch(() => showToast('⚠️ Clipboard not available.', 'error'));
}

/* ====================================================================
   SAVE / LOAD (localStorage)
   ==================================================================== */

function saveProject() {
  if (!state.hydestResults) { showToast('⚠️ Nothing to save yet.', 'error'); return; }
  const { inputs } = state.hydestResults;
  const data = {
    name: el('project-name').value || 'Untitled',
    ...inputs,
    a3000: parseFloat(el('area-3000').value) || null,
    ts: Date.now(),
  };
  const key = 'wecs_projects';
  const list = JSON.parse(localStorage.getItem(key) || '[]');
  list.unshift(data);
  localStorage.setItem(key, JSON.stringify(list.slice(0, 15)));
  showToast(`✅ Project "${data.name}" saved!`, 'success');
}

function loadProject() {
  const list = JSON.parse(localStorage.getItem('wecs_projects') || '[]');
  if (!list.length) { showToast('ℹ️ No saved projects found.', 'info'); return; }
  const p = list[0];
  el('project-name').value  = p.name;
  el('total-area').value    = p.area;
  el('area-5000').value     = p.area5k;
  el('mmp').value           = p.mmp;
  if (p.a3000) el('area-3000').value = p.a3000;
  showToast(`✅ Loaded: "${p.name}"`, 'success');
  runHYDEST();
}

/* ====================================================================
   PRESETS
   ==================================================================== */

function loadPreset(key) {
  if (!key) return;
  const p = PRESETS[key];
  if (!p) return;
  el('project-name').value = p.name;
  el('total-area').value   = p.area;
  el('area-5000').value    = p.a5000;
  el('mmp').value          = p.mmp;
  el('area-3000').value    = p.a3000;
  showToast(`📍 Loaded: ${p.name}`, 'success');
  runHYDEST();
}

/* ====================================================================
   THEME
   ==================================================================== */

function toggleTheme() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'dark' : 'light');
  el('btn-theme').querySelector('.icon-moon').style.display = isLight ? 'block' : 'none';
  el('btn-theme').querySelector('.icon-sun').style.display  = isLight ? 'none'  : 'block';
  localStorage.setItem('wecs_theme', isLight ? 'dark' : 'light');

  // Re-render charts with new theme colors
  if (state.hydestResults) {
    renderHydestChart(state.hydestResults.flows);
    if (state.charts.fdc && state.hydestResults.fdc) renderFDCChart(state.hydestResults.fdc);
  }
  if (state.floodResults) renderFloodChart(state.floodResults.results);
}

/* ====================================================================
   TOOLTIP SYSTEM
   ==================================================================== */

function initTooltips() {
  const bubble = el('tip-bubble');
  document.querySelectorAll('.tip-btn').forEach(btn => {
    btn.addEventListener('mouseenter', e => {
      bubble.textContent = btn.dataset.tip || '';
      bubble.classList.add('visible');
      positionBubble(e);
    });
    btn.addEventListener('mousemove', positionBubble);
    btn.addEventListener('mouseleave', () => bubble.classList.remove('visible'));
  });

  function positionBubble(e) {
    const r = bubble.getBoundingClientRect();
    let x = e.clientX - r.width / 2;
    let y = e.clientY - r.height - 12;
    x = Math.max(8, Math.min(x, window.innerWidth - r.width - 8));
    if (y < 8) y = e.clientY + 20;
    bubble.style.left = x + 'px';
    bubble.style.top  = y + 'px';
  }
}

/* ====================================================================
   VALIDATION HINTS (live)
   ==================================================================== */

function initValidationHints() {
  el('total-area').addEventListener('input', () => {
    const v = parseFloat(el('total-area').value);
    const h = el('area-hint');
    const a5 = el('area-5000');
    if (isNaN(v) || !el('total-area').value) { h.textContent = ''; return; }
    if (v < 100)   { h.textContent = '⚠️ < 100 km² — accuracy reduced; consider MIP method'; h.className = 'field-hint hint-warn'; }
    else if (v > 60000) { h.textContent = '⚠️ Unusually large basin — verify total area'; h.className = 'field-hint hint-warn'; }
    else           { h.textContent = '✓ Within HYDEST range'; h.className = 'field-hint hint-ok'; }
    // Suggest A5000 placeholder
    if (!a5.value) a5.placeholder = `e.g., ${(v * 0.9).toFixed(0)} (≈90% of total)`;
  });

  el('area-5000').addEventListener('input', () => {
    const a  = parseFloat(el('total-area').value);
    const a5 = parseFloat(el('area-5000').value);
    const h  = el('area5000-hint');
    if (isNaN(a5) || !el('area-5000').value) { h.textContent = ''; return; }
    if (!isNaN(a) && a5 > a) { h.textContent = '❌ Cannot exceed total basin area'; h.className = 'field-hint hint-err'; }
    else if (!isNaN(a)) { h.textContent = `✓ ${(a5/a*100).toFixed(1)}% of total area`; h.className = 'field-hint hint-ok'; }
    else { h.textContent = ''; }
  });
}

/* ====================================================================
   REFERENCE TABLES (static population)
   ==================================================================== */

function populateReferenceTables() {
  // HYDEST coefficients
  const coeffTbody = el('coeff-tbody');
  if (coeffTbody) {
    coeffTbody.innerHTML = HYDEST_COEFF.map(c => {
      const terms = [];
      if (c.A1) terms.push('A<sup>A₁</sup>');
      if (c.A2) terms.push('(A₅₀₀₀+1)<sup>A₂</sup>');
      if (c.A3) terms.push('MMP<sup>A₃</sup>');
      return `<tr>
        <td class="text-cell" style="font-weight:600">${c.month}</td>
        <td>${c.C}</td><td>${c.A1}</td><td>${c.A2}</td><td>${c.A3}</td>
        <td class="text-cell" style="font-size:0.78em;color:var(--txt-dim)">${terms.join(' × ') || '<em>C only</em>'}</td>
      </tr>`;
    }).join('');
  }

  // DHM 2004 coefficients
  const dhmTbody = el('dhm-tbody');
  if (dhmTbody) {
    dhmTbody.innerHTML = DHM2004_COEFF.map(c => `<tr>
      <td class="text-cell" style="font-weight:700;color:var(--coral)">${c.period}-year</td>
      <td>${c.k}</td><td>${c.b}</td>
      <td>${(1/c.period*100).toFixed(1)}%</td>
    </tr>`).join('');
  }
}

/* ====================================================================
   INITIALIZATION
   ==================================================================== */

function init() {
  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach(btn =>
    btn.addEventListener('click', () => switchTab(btn.dataset.tab))
  );

  // Header controls
  el('btn-theme').addEventListener('click', toggleTheme);
  el('btn-save').addEventListener('click', saveProject);
  el('btn-load').addEventListener('click', loadProject);

  // Preset select
  el('preset-select').addEventListener('change', e => loadPreset(e.target.value));

  // Enter key to calculate
  ['total-area','area-5000','mmp'].forEach(id =>
    el(id)?.addEventListener('keydown', e => { if (e.key === 'Enter') runHYDEST(); })
  );

  // Init subsystems
  initTooltips();
  initValidationHints();
  populateReferenceTables();

  // Restore theme
  const saved = localStorage.getItem('wecs_theme');
  if (saved === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    el('btn-theme').querySelector('.icon-moon').style.display = 'none';
    el('btn-theme').querySelector('.icon-sun').style.display  = 'block';
  }

  console.log('🌊 WECS Nepal HYDEST Tool initialized — WECS/DHM (1990) method loaded.');
}

if (typeof window !== 'undefined') {
  window.downloadMonthlyChart = downloadMonthlyChart;
  window.downloadFloodChart   = downloadFloodChart;
  window.downloadFDCChart     = downloadFDCChart;
  window.exportFDCCsv         = exportFDCCsv;
  window.exportFDCExcel       = exportFDCExcel;
  window.showToast            = showToast;
  window.getHydestResults     = () => state.hydestResults;
}

document.addEventListener('DOMContentLoaded', init);
