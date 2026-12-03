/**
 * ====================================================================
 * HimaFlow — Hydrological Estimation & Hydropower Site Reconnaissance Tool for Nepal
 * Methods: WECS/DHM (1990) HYDEST, Sharma & Adhikari / DHM (2004) Modified HYDEST,
 * and Modified Dickens (IRI Roorkee).
 * Developed by Avishek Acharya, Institute of Engineering (IOE),
 * Purwanchal Campus, Tribhuvan University, Nepal.
 * ====================================================================
 */

'use strict';

/* ====================================================================
   CONSTANTS & EMPIRICAL DATA
   ==================================================================== */

const APP_NAME       = 'HimaFlow';
const APP_VERSION    = '1.3';
const APP_SUBTITLE   = 'Hydrological Estimation & Hydropower Site Reconnaissance Tool for Nepal';
const APP_CREDITS    = 'Developed by Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal.';
const APP_DISCLAIMER = 'Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.';
const FLOOD_SOURCE_LINE = 'WECS/DHM (1990); Sharma & Adhikari / DHM (2004). Validated against Subedi et al. (2022), The Geographic Base 9, doi:10.3126/tgb.v9i1.55425.';

const MONTH_NAMES  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTH_SHORT  = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS_PER_MON = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * WECS/DHM 1990 HYDEST Monthly Regression Coefficients (DO NOT ALTER)
 * Formula: Q = C × A^A1 × (A5000 + 1)^A2 × MMP^A3
 * Source: WECS/DHM (1990); Subedi et al. (2022), Table 4.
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
 * Flood Frequency Factors S for log-normal interpolation (WECS/DHM 1990 & Modified HYDEST DHM 2004)
 * Uses exact 2.326 standard normal variate for T = 100 yr.
 */
const FLOOD_RETURN_PERIODS = [2, 5, 10, 20, 50, 100, 200, 500];
const FLOOD_S_VALUES = {
  2:   0,
  5:   0.842,
  10:  1.282,
  20:  1.645,
  50:  2.054,
  100: 2.326,
  200: 2.576,
  500: 2.787,
};

/**
 * Nepal River Basin Presets (approximate values; verify against DHM station data)
 */
const PRESETS = {
  marsyangdi:         { name: 'Marsyangdi River (Bimalnagar)',             area: 4100,  a5000: 3800, mmp: 1750, a3000: 3000 },
  marsyangdi_damauli: { name: 'Marsyangdi / Madi Confluence (Damauli)',    area: 4100,  a5000: 3800, mmp: 1750, a3000: 3000 },
  seti:               { name: 'Seti Gandaki (Pokhara)',                    area: 1350,  a5000:  950, mmp: 2650, a3000:  850 },
  kaligandaki:        { name: 'Kali Gandaki (Ramdi)',                      area: 12120, a5000: 7200, mmp: 1200, a3000: 6000 },
  budhi:              { name: 'Budhi Gandaki River (Benighat)',            area: 5005,  a5000: 2800, mmp: 1500, a3000: 2200 },
  tamakoshi:          { name: 'Tamakoshi River (Busti/Charikot)',          area: 1650,  a5000: 1200, mmp: 1700, a3000: 1000 },
  sunkoshi:           { name: 'Sun Koshi (Khurkot)',                       area: 18400, a5000:14500, mmp: 1400, a3000:12000 },
  arun:               { name: 'Arun River (Simle)',                        area: 25700, a5000: 4200, mmp: 1400, a3000: 3500 },
  dudh:               { name: 'Dudh Koshi (Rabuwa Bazar)',                 area: 3712,  a5000: 2400, mmp: 1850, a3000: 2100 },
  trishuli:           { name: 'Trishuli River (Betrawati)',                area: 3211,  a5000: 2450, mmp: 1650, a3000: 2100 },
  bheri:              { name: 'Bheri River (Samaijibagar)',                area: 12290, a5000: 4500, mmp: 1400, a3000: 3800 },
  chameliya:          { name: 'Chameliya Khola (Gokuleshwor)',             area: 1150,  a5000:  850, mmp: 1350, a3000:  750 },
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
  floodResults:   null,  // { mode, periods, inputs, series }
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
 * Method 1: HYDEST (WECS/DHM 1990) Flood Estimation
 * Q2 = 1.8767 * (A3000 + 1)^0.8783
 * Q100 = 14.63 * (A3000 + 1)^0.7342
 * sigma = ln(Q100 / Q2) / 2.326
 * QT = exp(ln(Q2) + S * sigma)
 */
function calcFloodHYDEST1990(area3000, periods = FLOOD_RETURN_PERIODS) {
  const q2   = 1.8767 * Math.pow(area3000 + 1, 0.8783);
  const q100 = 14.63  * Math.pow(area3000 + 1, 0.7342);
  const sigma = Math.log(q100 / q2) / 2.326;
  return periods.map(T => {
    const S = FLOOD_S_VALUES[T];
    const Q = Math.exp(Math.log(q2) + S * sigma);
    return { period: T, Q, q2, q100, sigma, S, exceedance: (100 / T).toFixed(2) + '%' };
  });
}

/**
 * Method 2: Modified HYDEST (DHM 2004) Flood Estimation (no "+1")
 * Q2 = 2.29 * A3000^0.86
 * Q100 = 20.7 * A3000^0.72
 * sigma = ln(Q100 / Q2) / 2.326
 * QT = exp(ln(Q2) + S * sigma)
 */
function calcFloodModified2004(area3000, periods = FLOOD_RETURN_PERIODS) {
  const q2   = 2.29 * Math.pow(area3000, 0.86);
  const q100 = 20.7 * Math.pow(area3000, 0.72);
  const sigma = Math.log(q100 / q2) / 2.326;
  return periods.map(T => {
    const S = FLOOD_S_VALUES[T];
    const Q = Math.exp(Math.log(q2) + S * sigma);
    return { period: T, Q, q2, q100, sigma, S, exceedance: (100 / T).toFixed(2) + '%' };
  });
}

/**
 * Method 3: Modified Dickens (Irrigation Research Institute, Roorkee)
 * p = 100 * (a + 6) / (a + A)
 * CT = 2.342 * log10(0.6 * T) * log10(1185 / p) + 4
 * QT = CT * A^0.75
 */
function calcFloodDickens(area, snowArea = 0, periods = FLOOD_RETURN_PERIODS) {
  const p = 100 * (snowArea + 6) / (snowArea + area);
  return periods.map(T => {
    const CT = 2.342 * Math.log10(0.6 * T) * Math.log10(1185 / p) + 4;
    const Q  = CT * Math.pow(area, 0.75);
    return { period: T, Q, p, CT, exceedance: (100 / T).toFixed(2) + '%' };
  });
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
    const activateMap = () => {
      if (typeof initHydroSite === 'function' && (!window.HS || !window.HS.map)) {
        initHydroSite(true);
      }
      const m = (window.HS && window.HS.map) || (typeof hsState !== 'undefined' && hsState.map);
      if (m) {
        m.invalidateSize(true);
        if (typeof fitCurrentViewBounds === 'function' && (!window.HS._hasRenderedVisible)) {
          window.HS._hasRenderedVisible = true;
          fitCurrentViewBounds();
        }
      }
    };
    setTimeout(activateMap, 60);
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
  if (isNaN(area)   || area   <= 0) errs.push('Total basin area (A) is required and must be > 0.');
  if (isNaN(area5k) || area5k <= 0) errs.push('Area below 5000m (A₅₀₀₀) is required and must be > 0.');
  if (isNaN(mmp)    || mmp    <= 0) errs.push('Mean Monsoon Precipitation (MMP) is required and must be > 0.');
  if (!errs.length) {
    if (area5k > area) errs.push('Area below 5000m (A₅₀₀₀) cannot exceed total basin area (A).');
    if (area < 100) warns.push('⚠️ Basin area < 100 km² — HYDEST accuracy may be reduced. Consider the MIP method for small catchments.');
    if (mmp < 100 || mmp > 3500) {
      warns.push('⚠️ MMP is outside typical Nepal zone ranges (100–3500 mm: Trans-Himalayan 100–400 mm up to Pokhara 2500–3500 mm). Please verify.');
    }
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

  // Scroll to results only if Monthly Flow tab is currently active
  setTimeout(() => {
    if (el('tab-hydest')?.classList.contains('active')) {
      el('hydest-results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 120);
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
  const percentiles = [
    { label: 'Q₅₀',   sub: 'Median flow (50% exceedance)', val: q50,   color: '#0ea5e9', use: '50% exceedance' },
    { label: 'Q₇₅',   sub: 'Low flow (75% exceedance)',    val: q75,   color: '#06b6d4', use: '75% exceedance' },
    { label: 'Q₈₅',   sub: '85% exceedance threshold',     val: q85,   color: '#10b981', use: '85% exceedance' },
    { label: 'Q₉₀',   sub: 'Env. flow (90% exceedance)',   val: q90,   color: '#f59e0b', use: '90% exceedance' },
    { label: 'Q₉₅',   sub: 'Drought flow (95% exceedance)',val: q95,   color: '#ef4444', use: '95% exceedance' },
  ];
  grid.innerHTML = percentiles.map(f => `
    <div class="df-tile">
      <div class="df-label" style="color:${f.color}">${f.label}</div>
      <div class="df-sublabel">${f.use}</div>
      <div class="df-value" style="color:${f.color}">${fmt(f.val, 3)}</div>
      <div class="df-unit">m³/s &nbsp;|&nbsp; ${f.sub}</div>
    </div>`).join('') + `
    <div class="df-tile" style="border-color:rgba(139,92,246,0.35);">
      <div class="df-label" style="color:#8b5cf6">Qₘₑₐₙ</div>
      <div class="df-sublabel">Annual mean (non-percentile)</div>
      <div class="df-value" style="color:#8b5cf6">${fmt(meanQ, 3)}</div>
      <div class="df-unit">m³/s &nbsp;|&nbsp; Arithmetic mean of 12 months</div>
    </div>`;
}

/* ====================================================================
   FLOOD FLOW — 3 SELECTABLE METHODS & COMPARE VIEW
   ==================================================================== */

const FLOOD_METHOD_META = {
  hydest1990: {
    name: 'HYDEST (WECS/DHM 1990)',
    tag: 'WECS/DHM 1990',
    formula: 'Q₂ = 1.8767 × (A₃₀₀₀ + 1)^0.8783; Q₁₀₀ = 14.63 × (A₃₀₀₀ + 1)^0.7342; σ = ln(Q₁₀₀/Q₂)/2.326; Q_T = exp(ln(Q₂) + S·σ)',
    note: 'Ungauged Nepal regional method (WECS/DHM 1990).'
  },
  modified2004: {
    name: 'Modified HYDEST (DHM 2004)',
    tag: 'DHM 2004 — updated, generally higher than 1990',
    formula: 'Q₂ = 2.29 × A₃₀₀₀^0.86; Q₁₀₀ = 20.7 × A₃₀₀₀^0.72 (no "+1"); σ = ln(Q₁₀₀/Q₂)/2.326; Q_T = exp(ln(Q₂) + S·σ)',
    note: 'Updated, generally higher than 1990 (Sharma & Adhikari / DHM 2004).'
  },
  dickens: {
    name: 'Modified Dickens (Roorkee)',
    tag: 'Cross-check — IRI Roorkee',
    formula: 'p = 100×(a+6)/(a+A); C_T = 2.342×log₁₀(0.6·T)×log₁₀(1185/p)+4; Q_T = C_T × A^0.75',
    note: 'Cross-check. Indian Himalayan data, not Nepal-specific. Can over-predict.'
  }
};

function toggleFloodMethodUI() {
  const method = el('flood-method')?.value || 'hydest1990';
  const noteEl = el('flood-method-note');
  if (noteEl) {
    if (method === 'hydest1990') noteEl.textContent = 'Default Nepal regional method for ungauged catchments below 3000 m.';
    else if (method === 'modified2004') noteEl.textContent = 'Updated, generally higher than 1990 (Sharma & Adhikari / DHM 2004).';
    else if (method === 'dickens') noteEl.textContent = 'Cross-check. Indian Himalayan data, not Nepal-specific. Can over-predict.';
    else noteEl.textContent = 'Side-by-side comparison of HYDEST (1990), Modified HYDEST (2004), and Modified Dickens (Roorkee).';
  }
}

function validateFloodInputs({ area, area3000, snowArea, method }) {
  const errs = [], warns = [];
  if (isNaN(area) || area <= 0) errs.push('Total basin area (A) is required and must be > 0.');
  if (isNaN(area3000) || area3000 <= 0) errs.push('Area below 3000m (A₃₀₀₀) is required and must be > 0.');
  if (isNaN(snowArea) || snowArea < 0) errs.push('Permanent snow area above 5000m (a) must be ≥ 0.');
  if (!errs.length) {
    if (area3000 > area) errs.push('Area below 3000m (A₃₀₀₀) cannot exceed total basin area (A).');
    if (snowArea > area) errs.push('Permanent snow area (a) cannot exceed total basin area (A).');
    if (method !== 'dickens') {
      warns.push('⚠️ Regional HYDEST (1990) and Modified HYDEST (2004) methods are for ungauged Nepal basins and are not valid for snow-dominated or gauged basins.');
    }
    if ((method === 'dickens' || method === 'compare') && snowArea === 0) {
      warns.push('ℹ️ Snow area assumed 0 for Modified Dickens (a = 0 km²).');
    }
  }
  return { errs, warns };
}

function showFloodValidity(errs, warns) {
  const box = el('flood-validity-box');
  if (!box) return;
  if (errs.length) {
    box.className = 'validity-box validity-err';
    box.innerHTML = errs.map(e => `❌ ${e}`).join('<br>');
    box.style.display = 'block';
  } else if (warns.length) {
    box.className = 'validity-box validity-warn';
    box.innerHTML = warns.map(w => w).join('<br>');
    box.style.display = 'block';
  } else {
    box.style.display = 'none';
  }
}

function runFlood() {
  const area     = parseFloat(el('flood-total-area')?.value);
  const area3000 = parseFloat(el('area-3000')?.value);
  const rawSnow  = el('flood-snow-area')?.value;
  const snowArea = (rawSnow === '' || rawSnow === undefined || rawSnow === null) ? 0 : parseFloat(rawSnow);
  const method   = el('flood-method')?.value || 'hydest1990';

  const { errs, warns } = validateFloodInputs({ area, area3000, snowArea, method });
  showFloodValidity(errs, warns);

  if (errs.length) {
    if (el('flood-results')) el('flood-results').style.display = 'none';
    state.floodResults = null;
    if (state.charts.flood) { state.charts.flood.destroy(); state.charts.flood = null; }
    showToast('❌ ' + errs[0], 'error');
    return;
  }

  const periods = [...document.querySelectorAll('input[name="rp"]:checked')]
    .map(cb => parseInt(cb.value, 10))
    .filter(p => FLOOD_S_VALUES[p] !== undefined)
    .sort((a, b) => a - b);

  if (!periods.length) {
    showToast('⚠️ Select at least one return period.', 'error');
    return;
  }

  const res1990    = calcFloodHYDEST1990(area3000, periods);
  const res2004    = calcFloodModified2004(area3000, periods);
  const resDickens = calcFloodDickens(area, snowArea, periods);

  const inputs = { area, area3000, snowArea };
  if (method === 'compare') {
    const compareRows = periods.map((T, idx) => {
      const q1 = res1990[idx].Q;
      const q2 = res2004[idx].Q;
      const q3 = resDickens[idx].Q;
      const sorted = [q1, q2, q3].slice().sort((x, y) => x - y);
      const median = sorted[1];
      const minQ = sorted[0];
      const maxQ = sorted[2];
      const flags = {
        hydest1990:   Math.abs(q1 - median) / median > 0.5,
        modified2004: Math.abs(q2 - median) / median > 0.5,
        dickens:      Math.abs(q3 - median) / median > 0.5,
      };
      return {
        period: T,
        exceedance: (100 / T).toFixed(2) + '%',
        hydest1990: q1,
        modified2004: q2,
        dickens: q3,
        median,
        minQ,
        maxQ,
        flags
      };
    });
    state.floodResults = { mode: 'compare', method, periods, inputs, compareRows, series: { hydest1990: res1990, modified2004: res2004, dickens: resDickens } };
    renderFloodCompareTable(compareRows);
    renderFloodChart(state.floodResults);
    renderFloodRatios(res1990);
  } else {
    const active = method === 'hydest1990' ? res1990 : method === 'modified2004' ? res2004 : resDickens;
    state.floodResults = { mode: 'single', method, periods, inputs, results: active };
    renderFloodSingleTable(active, method);
    renderFloodChart(state.floodResults);
    renderFloodRatios(active);
  }

  renderFloodMetaBox(state.floodResults);
  el('flood-results').style.display = 'block';
  showToast('✅ Flood flows calculated!', 'success');
  setTimeout(() => el('flood-results').scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
}

function clearFlood() {
  ['flood-total-area', 'area-3000'].forEach(id => { const e = el(id); if (e) e.value = ''; });
  if (el('flood-snow-area')) el('flood-snow-area').value = '0';
  if (el('flood-validity-box')) el('flood-validity-box').style.display = 'none';
  if (el('flood-results')) el('flood-results').style.display = 'none';
  state.floodResults = null;
  if (state.charts.flood) { state.charts.flood.destroy(); state.charts.flood = null; }
}

function renderFloodSingleTable(results, methodKey) {
  const meta = FLOOD_METHOD_META[methodKey];
  el('flood-thead').innerHTML = `<tr>
    <th>Return Period (T)</th>
    <th>Exceedance</th>
    <th>${meta.name} (m³/s)</th>
  </tr>`;
  el('flood-tbody').innerHTML = results.map(r => `<tr>
    <td class="text-cell" style="font-weight:700; color:var(--coral)">Q<sub>${r.period}</sub> &nbsp;—&nbsp; ${r.period}-year</td>
    <td>${r.exceedance}</td>
    <td style="font-size:1.05em; font-weight:800; color:var(--sky)">${r.Q.toFixed(1)}</td>
  </tr>`).join('');
}

function renderFloodCompareTable(compareRows) {
  el('flood-thead').innerHTML = `<tr>
    <th>Return Period</th>
    <th>HYDEST 1990 (m³/s)</th>
    <th>Modified HYDEST 2004 (m³/s)</th>
    <th>Modified Dickens (m³/s)</th>
    <th>Min–Max Range (m³/s)</th>
  </tr>`;
  const fmtCell = (val, flagged) => flagged
    ? `<span style="font-weight:800; color:#fbbf24;">${val.toFixed(1)}</span> <span class="badge badge-warn" title="Differs >50% from median of the 3 methods" style="font-size:0.62rem;">⚠️ &gt;50%</span>`
    : `<span style="font-weight:700;">${val.toFixed(1)}</span>`;

  el('flood-tbody').innerHTML = compareRows.map(r => `<tr>
    <td class="text-cell" style="font-weight:700; color:var(--coral)">Q<sub>${r.period}</sub> (${r.period} yr)</td>
    <td>${fmtCell(r.hydest1990, r.flags.hydest1990)}</td>
    <td>${fmtCell(r.modified2004, r.flags.modified2004)}</td>
    <td>${fmtCell(r.dickens, r.flags.dickens)}</td>
    <td style="color:var(--sky-light); font-weight:600;">${r.minQ.toFixed(1)} – ${r.maxQ.toFixed(1)}</td>
  </tr>`).join('');
}

function renderFloodMetaBox(floodState) {
  const box = el('flood-meta-box');
  if (!box || !floodState) return;
  const { area, area3000, snowArea } = floodState.inputs;
  const snowText = snowArea === 0 ? 'a = 0 km² (snow area assumed 0)' : `a = ${snowArea} km²`;

  if (floodState.mode === 'compare') {
    box.innerHTML = `
      <div><strong>Methods Compared:</strong> HYDEST (WECS/DHM 1990), Modified HYDEST (DHM 2004 — updated, generally higher than 1990), and Modified Dickens (IRI Roorkee — Indian Himalayan cross-check)</div>
      <div style="margin-top:4px;"><strong>Inputs Used:</strong> A = ${area} km², A₃₀₀₀ = ${area3000} km², ${snowText} &nbsp;|&nbsp; <strong>Units:</strong> m³/s</div>
      <div style="margin-top:4px;"><strong>Formulas:</strong> HYDEST 1990: Q₂=1.8767(A₃₀₀₀+1)^0.8783, Q₁₀₀=14.63(A₃₀₀₀+1)^0.7342 · Modified 2004: Q₂=2.29·A₃₀₀₀^0.86, Q₁₀₀=20.7·A₃₀₀₀^0.72 · Dickens: Q_T = [2.342·log₁₀(0.6T)·log₁₀(1185/p)+4]·A^0.75</div>
      <div style="margin-top:4px; color:var(--txt-sky);"><strong>Source:</strong> ${FLOOD_SOURCE_LINE}</div>
      <div style="margin-top:4px; color:var(--amber);"><strong>Disclaimer:</strong> ${APP_DISCLAIMER}</div>
    `;
  } else {
    const meta = FLOOD_METHOD_META[floodState.method];
    const inputsStr = floodState.method === 'dickens'
      ? `A = ${area} km², ${snowText}`
      : `A = ${area} km², A₃₀₀₀ = ${area3000} km²`;
    box.innerHTML = `
      <div><strong>Method:</strong> ${meta.name} <span style="color:var(--txt-dim);">(${meta.note})</span></div>
      <div style="margin-top:4px;"><strong>Formula:</strong> <code>${meta.formula}</code></div>
      <div style="margin-top:4px;"><strong>Inputs Used:</strong> ${inputsStr} &nbsp;|&nbsp; <strong>Units:</strong> m³/s</div>
      <div style="margin-top:4px; color:var(--txt-sky);"><strong>Source:</strong> ${FLOOD_SOURCE_LINE}</div>
      <div style="margin-top:4px; color:var(--amber);"><strong>Disclaimer:</strong> ${APP_DISCLAIMER}</div>
    `;
  }
}

function renderFloodChart(floodState) {
  const ctx = el('chart-flood').getContext('2d');
  if (state.charts.flood) state.charts.flood.destroy();
  const C = chartDefaults();

  const labels = floodState.periods.map(T => `Q${T} (${T}y)`);
  let datasets;
  let chartType = 'line';

  if (floodState.mode === 'compare') {
    datasets = [
      {
        label: 'HYDEST (WECS/DHM 1990)',
        data: floodState.compareRows.map(r => r.hydest1990),
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14,165,233,0.15)',
        borderWidth: 2.5,
        pointRadius: 5,
        tension: 0.25,
      },
      {
        label: 'Modified HYDEST (DHM 2004)',
        data: floodState.compareRows.map(r => r.modified2004),
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239,68,68,0.15)',
        borderWidth: 2.5,
        pointRadius: 5,
        tension: 0.25,
      },
      {
        label: 'Modified Dickens (Roorkee)',
        data: floodState.compareRows.map(r => r.dickens),
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245,158,11,0.15)',
        borderWidth: 2.5,
        borderDash: [6, 4],
        pointRadius: 5,
        tension: 0.25,
      }
    ];
  } else {
    chartType = 'bar';
    const grad = ctx.createLinearGradient(0, 0, 0, 280);
    grad.addColorStop(0, 'rgba(239,68,68,0.55)');
    grad.addColorStop(1, 'rgba(239,68,68,0.05)');
    const meta = FLOOD_METHOD_META[floodState.method];
    datasets = [{
      label: `${meta.name} — Peak Discharge (m³/s)`,
      data: floodState.results.map(r => r.Q),
      backgroundColor: grad,
      borderColor: '#ef4444',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
    }];
  }

  state.charts.flood = new Chart(ctx, {
    type: chartType,
    data: { labels, datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 750, easing: 'easeOutQuart' },
      plugins: {
        legend: { labels: { color: C.label, font: { family: 'Inter', size: 12 } } },
        tooltip: {
          backgroundColor: C.bg, titleColor: '#fca5a5', bodyColor: C.body,
          borderColor: 'rgba(239,68,68,0.3)', borderWidth: 1, padding: 12,
          callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)} m³/s` },
        },
      },
      scales: {
        x: { grid: { color: C.grid }, ticks: { color: C.label, font: { family: 'Inter', size: 11, weight: 600 } } },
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

function exportFloodCsv() {
  if (!state.floodResults) { showToast('⚠️ No flood results to export.', 'error'); return; }
  const { area, area3000, snowArea } = state.floodResults.inputs;
  const lines = [
    `# ${APP_NAME} (v${APP_VERSION}) — Flood Frequency Analysis CSV`,
    `# A (km2): ${area} | A3000 (km2): ${area3000} | snow_area_a (km2): ${snowArea}`,
    `# Source: ${FLOOD_SOURCE_LINE}`,
  ];
  if (state.floodResults.mode === 'compare') {
    lines.push('Return Period (yr),Method,A (km2),A3000 (km2),Snow Area a (km2),Q (m3/s)');
    state.floodResults.compareRows.forEach(r => {
      lines.push(`${r.period},"HYDEST (WECS/DHM 1990)",${area},${area3000},${snowArea},${r.hydest1990.toFixed(2)}`);
      lines.push(`${r.period},"Modified HYDEST (DHM 2004)",${area},${area3000},${snowArea},${r.modified2004.toFixed(2)}`);
      lines.push(`${r.period},"Modified Dickens (Roorkee)",${area},${area3000},${snowArea},${r.dickens.toFixed(2)}`);
    });
  } else {
    const mName = FLOOD_METHOD_META[state.floodResults.method].name;
    lines.push('Return Period (yr),Method,A (km2),A3000 (km2),Snow Area a (km2),Q (m3/s)');
    state.floodResults.results.forEach(r => {
      lines.push(`${r.period},"${mName}",${area},${area3000},${snowArea},${r.Q.toFixed(2)}`);
    });
  }
  lines.push(`# ${APP_CREDITS}`);
  lines.push(`# Disclaimer: ${APP_DISCLAIMER}`);

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HimaFlow_Flood_Flows_${getProjectSlug('Nepal')}.csv`;
  a.click();
  showToast('✅ Flood CSV downloaded!', 'success');
}

function exportFloodExcel() {
  if (!state.floodResults) { showToast('⚠️ No flood results to export.', 'error'); return; }
  const { area, area3000, snowArea } = state.floodResults.inputs;
  const wb = XLSX.utils.book_new();
  let wsData;
  if (state.floodResults.mode === 'compare') {
    wsData = [
      [`${APP_NAME} (v${APP_VERSION}) — Flood Frequency Comparison Report`],
      [`Total Area A: ${area} km²`, `A3000: ${area3000} km²`, `Snow Area a: ${snowArea} km²`],
      [`Generated: ${new Date().toLocaleString()}`],
      [],
      ['Return Period (yr)', 'HYDEST 1990 (m³/s)', 'Modified HYDEST 2004 (m³/s)', 'Modified Dickens (m³/s)', 'Min (m³/s)', 'Max (m³/s)'],
      ...state.floodResults.compareRows.map(r => [
        r.period,
        parseFloat(r.hydest1990.toFixed(2)),
        parseFloat(r.modified2004.toFixed(2)),
        parseFloat(r.dickens.toFixed(2)),
        parseFloat(r.minQ.toFixed(2)),
        parseFloat(r.maxQ.toFixed(2))
      ]),
      [],
      [`Source: ${FLOOD_SOURCE_LINE}`],
      [APP_CREDITS],
      [APP_DISCLAIMER]
    ];
  } else {
    const mName = FLOOD_METHOD_META[state.floodResults.method].name;
    wsData = [
      [`${APP_NAME} (v${APP_VERSION}) — ${mName} Flood Flow Report`],
      [`Total Area A: ${area} km²`, `A3000: ${area3000} km²`, `Snow Area a: ${snowArea} km²`],
      [`Generated: ${new Date().toLocaleString()}`],
      [],
      ['Return Period (yr)', 'Exceedance Probability', 'Peak Q (m³/s)'],
      ...state.floodResults.results.map(r => [r.period, r.exceedance, parseFloat(r.Q.toFixed(2))]),
      [],
      [`Source: ${FLOOD_SOURCE_LINE}`],
      [APP_CREDITS],
      [APP_DISCLAIMER]
    ];
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsData), 'Flood Flows');
  XLSX.writeFile(wb, `HimaFlow_Flood_Flows_${getProjectSlug('Nepal')}.xlsx`);
  showToast('✅ Excel downloaded!', 'success');
}

/* ====================================================================
   FLOW DURATION CURVE
   ==================================================================== */

function updateFDCTab(flows, fdc, { q50, q75, q85, q90, q95 }) {
  el('fdc-empty').style.display = 'none';
  el('fdc-content').style.display = 'block';

  const meanQ = flows.reduce((a, b) => a + b, 0) / 12;

  // Indicative FDC exceedance percentiles (Qmean shown separately as a non-percentile mean)
  const items = [
    { key: 'Q₅₀', desc: 'Median monthly mean (50% exceedance)', val: q50, color: '#0ea5e9' },
    { key: 'Q₇₅', desc: '75% exceedance threshold',             val: q75, color: '#06b6d4' },
    { key: 'Q₈₅', desc: '85% exceedance threshold',             val: q85, color: '#10b981' },
    { key: 'Q₉₀', desc: '90% exceedance threshold',             val: q90, color: '#f59e0b' },
    { key: 'Q₉₅', desc: '95% exceedance threshold',             val: q95, color: '#ef4444' },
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
    </div>`).join('') + `
    <div class="fdc-stat-row" style="border-color:rgba(139,92,246,0.35); margin-top:4px;">
      <div class="fdc-stat-info">
        <span class="fdc-stat-key" style="color:#8b5cf6">Qₘₑₐₙ</span>
        <span class="fdc-stat-desc">Annual mean flow (not a percentile)</span>
      </div>
      <div>
        <div class="fdc-stat-val" style="color:#8b5cf6">${fmt(meanQ, 3)}</div>
        <div class="fdc-stat-u">m³/s</div>
      </div>
    </div>`;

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
  downloadCanvasAsPng(canvas, `HimaFlow_Monthly_Hydrograph_${getProjectSlug('Nepal')}.png`);
  showToast('✅ Monthly Flow Hydrograph downloaded as PNG image!', 'success');
}

function downloadFloodChart() {
  const canvas = el('chart-flood');
  if (!canvas || !state.floodResults) { showToast('⚠️ Run Flood Flow calculation first to generate the chart.', 'error'); return; }
  downloadCanvasAsPng(canvas, `HimaFlow_Flood_Frequency_Curve_${getProjectSlug('Nepal')}.png`);
  showToast('✅ Flood Frequency Curve downloaded as PNG image!', 'success');
}

function downloadFDCChart() {
  const canvas = el('chart-fdc');
  if (!canvas || !state.hydestResults) { showToast('⚠️ Run HYDEST calculation first to generate the FDC.', 'error'); return; }
  downloadCanvasAsPng(canvas, `HimaFlow_Flow_Duration_${getProjectSlug('Project')}.png`);
  showToast('✅ FDC Chart downloaded as PNG image!', 'success');
}

function exportFDCCsv() {
  if (!state.hydestResults) { showToast('⚠️ Run HYDEST calculation first.', 'error'); return; }
  const fdc = state.hydestResults.fdc;
  const area = state.hydestResults.inputs.area;
  const projectName = el('project-name')?.value?.trim() || state.projectName || 'HimaFlow Project';
  const header = ['Exceedance Probability (%)', 'Flow Q (m³/s)', 'Specific Discharge (L/s/km²)', 'Estimated Power at 100m Net Head (kW)'];
  const rows = fdc.map(p => {
    const spQ = (p.Q / area) * 1000;
    const pwr = 9.81 * p.Q * 100 * 0.85;
    return [p.P.toFixed(2), p.Q.toFixed(3), spQ.toFixed(2), pwr.toFixed(1)];
  });
  const csvContent = [
    `# ${APP_NAME} (v${APP_VERSION}) — Indicative Flow Duration Data (from Monthly Means)`,
    `# Project: ${projectName}`,
    `# Total Catchment Area: ${area} km²`,
    `# Date: ${new Date().toLocaleDateString()}`,
    header.join(','),
    ...rows.map(r => r.join(',')),
    `# ${APP_CREDITS}`,
    `# Disclaimer: ${APP_DISCLAIMER}`
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HimaFlow_FDC_${getProjectSlug('Project')}.csv`;
  a.click();
  showToast('✅ FDC CSV exported!', 'success');
}

function exportFDCExcel() {
  if (!state.hydestResults) { showToast('⚠️ Run HYDEST calculation first.', 'error'); return; }
  const fdc = state.hydestResults.fdc;
  const { area } = state.hydestResults.inputs;
  const { meanQ, q50, q75, q85, q90, q95 } = state.hydestResults.stats;
  const projectName = el('project-name')?.value?.trim() || state.projectName || 'HimaFlow Project';
  const wb = XLSX.utils.book_new();
  const wsData = [
    [`${APP_NAME} (v${APP_VERSION}) — Indicative Flow Duration Analysis`],
    [`Project: ${projectName}`],
    [`Total Catchment Area: ${area} km²`],
    [`Mean Annual Flow (non-percentile): ${meanQ.toFixed(3)} m³/s`],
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
    ['Indicative Exceedance Percentiles'],
    ['Q50 (Median)', parseFloat(q50.toFixed(3)), 'm³/s'],
    ['Q75 (75% exceedance)', parseFloat(q75.toFixed(3)), 'm³/s'],
    ['Q85 (85% exceedance)', parseFloat(q85.toFixed(3)), 'm³/s'],
    ['Q90 (90% exceedance)', parseFloat(q90.toFixed(3)), 'm³/s'],
    ['Q95 (95% exceedance)', parseFloat(q95.toFixed(3)), 'm³/s'],
    [],
    [APP_CREDITS],
    [APP_DISCLAIMER]
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsData), 'Flow Duration Curve');
  XLSX.writeFile(wb, `HimaFlow_FDC_${getProjectSlug('Project')}.xlsx`);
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
  doc.text('HimaFlow', 14, 18);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(10.5); doc.setFont('helvetica', 'normal');
  doc.text(`${APP_SUBTITLE}  |  HYDEST Monthly Report`, 14, 27);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8.5);
  doc.text(`Generated: ${new Date().toLocaleString()} · Method: HYDEST (WECS/DHM 1990)`, 14, 35);
  doc.text(APP_CREDITS, 14, 41);

  // ── Project Info ──
  let y = 56;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15); doc.setFont('helvetica', 'bold');
  doc.text(projectName, 14, y); y += 10;

  doc.setFontSize(9); doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const info = [
    ['Method', 'HYDEST (WECS/DHM 1990)'],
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
    ['Peak monthly mean flow', `${maxQ.toFixed(3)} m³/s`],
    ['Lowest monthly mean flow', `${minQ.toFixed(3)} m³/s`],
    ['Annual Volume', `${volMm3.toFixed(1)} Mm³/yr`],
    ['Specific Discharge', `${specQ.toFixed(1)} L/s/km²`],
    ['Annual Runoff Depth', `${runoff.toFixed(0)} mm/yr`],
    ['Q₈₅ (85% exceedance)', `${q85.toFixed(3)} m³/s`],
    ['Q₉₅ (95% exceedance)', `${q95.toFixed(3)} m³/s`],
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
    doc.setFontSize(7.2); doc.setFont('helvetica', 'normal'); doc.setTextColor(100, 116, 139);
    doc.text(`${APP_NAME} v${APP_VERSION} | ${APP_CREDITS}`, 14, 284);
    doc.text(APP_DISCLAIMER, 14, 289);
    doc.text(`Page ${p} of ${pages}`, 196, 289, { align: 'right' });
  }

  doc.save(`${projectName.replace(/\s+/g,'_')}_HimaFlow_HYDEST_Report.pdf`);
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
    [`${APP_NAME} (v${APP_VERSION}) — HYDEST Monthly Flow Report`],
    [`Project: ${projectName}`],
    [`Method: HYDEST (WECS/DHM 1990)`],
    [`Total Area (A): ${area} km²`, `A₅₀₀₀: ${area5k} km²`, `MMP: ${mmp} mm`],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    ['Annual Statistics'],
    ['Mean Annual Flow', `${meanQ.toFixed(3)} m³/s`],
    ['Peak monthly mean flow', `${maxQ.toFixed(3)} m³/s`],
    ['Lowest monthly mean flow', `${minQ.toFixed(3)} m³/s`],
    ['Annual Volume', `${volMm3.toFixed(1)} Mm³/yr`],
    ['Specific Discharge', `${specQ.toFixed(1)} L/s/km²`],
    ['Annual Runoff Depth', `${runoff.toFixed(0)} mm/yr`],
    ['Q₅₀ (50% exceedance)', `${q50.toFixed(3)} m³/s`],
    ['Q₈₅ (85% exceedance)', `${q85.toFixed(3)} m³/s`],
    ['Q₉₀ (90% exceedance)', `${q90.toFixed(3)} m³/s`],
    ['Q₉₅ (95% exceedance)', `${q95.toFixed(3)} m³/s`],
    [],
    ['Month', 'Season', 'Q (m³/s)', 'Specific Q (L/s/km²)', 'Monthly Volume (Mm³)', '% of Annual'],
    ...results.map((r, i) => {
      const season = SEASON_MAP[i];
      const vol = r.Q * DAYS_PER_MON[i] * 86400 / 1e6;
      const pct = r.Q / (meanQ * 12) * 100;
      return [r.month, season, +r.Q.toFixed(5), +(r.Q*1000/area).toFixed(3), +vol.toFixed(4), +pct.toFixed(2)];
    }),
    ['Annual Mean / Total', '—', +meanQ.toFixed(5), +(meanQ*1000/area).toFixed(3), +volMm3.toFixed(2), 100],
    [],
    [APP_CREDITS],
    [APP_DISCLAIMER]
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws1Data), 'Monthly Flows');

  // Coefficients sheet
  const ws2Data = [
    ['HYDEST Coefficients — WECS/DHM 1990 (Subedi et al. 2022, Table 4)'],
    ['Month', 'C', 'A1', 'A2', 'A3'],
    ...HYDEST_COEFF.map(c => [c.month, c.C, c.A1, c.A2, c.A3]),
    [],
    [APP_CREDITS],
    [APP_DISCLAIMER]
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws2Data), 'Coefficients');

  XLSX.writeFile(wb, `${projectName.replace(/\s+/g,'_')}_HimaFlow_HYDEST.xlsx`);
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
  if (el('flood-total-area')) el('flood-total-area').value = p.area;
  if (p.a3000) el('area-3000').value = p.a3000;
  showToast(`✅ Loaded: "${p.name}"`, 'success');
  runHYDEST();
}

/* ====================================================================
   PRESETS
   ==================================================================== */

const PRESET_TO_HS = {
  marsyangdi:         { basin: 'gandaki', sub: 'marsyangdi', selectVal: 'gandaki_marsyangdi' },
  marsyangdi_damauli: { basin: 'gandaki', sub: 'marsyangdi', selectVal: 'gandaki_marsyangdi' },
  seti:               { basin: 'gandaki', sub: 'seti',       selectVal: 'gandaki_seti' },
  kaligandaki:        { basin: 'gandaki', sub: 'kali',       selectVal: 'gandaki_kali' },
  budhi:              { basin: 'gandaki', sub: 'budhi',      selectVal: 'gandaki_budhi' },
  tamakoshi:          { basin: 'koshi',   sub: 'tamakoshi',  selectVal: 'koshi_tamakoshi' },
  sunkoshi:           { basin: 'koshi',   sub: 'sunkoshi',   selectVal: 'koshi_sunkoshi' },
  arun:               { basin: 'koshi',   sub: 'arun',       selectVal: 'koshi_arun' },
  dudh:               { basin: 'koshi',   sub: 'dudh',       selectVal: 'koshi_dudh' },
  trishuli:           { basin: 'gandaki', sub: 'trishuli',   selectVal: 'gandaki_trishuli' },
  bheri:              { basin: 'karnali', sub: 'bheri',      selectVal: 'karnali_bheri' },
  chameliya:          { basin: 'mahakali',sub: 'chameliya',  selectVal: 'mahakali_chameliya' },
};

function loadPreset(key) {
  if (!key) return;
  const p = PRESETS[key];
  if (!p) return;
  el('project-name').value = p.name;
  el('total-area').value   = p.area;
  el('area-5000').value    = p.a5000;
  el('mmp').value          = p.mmp;
  el('area-3000').value    = p.a3000;
  if (el('flood-total-area')) el('flood-total-area').value = p.area;

  const hsMap = PRESET_TO_HS[key];
  if (hsMap) {
    const hsSel = el('hs-basin-select');
    if (hsSel) hsSel.value = hsMap.selectVal;
    if (window.HS) {
      if (window.HS.layerGroups?.drawItems) window.HS.layerGroups.drawItems.clearLayers();
      window.HS.currentBasinKey = hsMap.basin;
      window.HS.currentSubBasinId = hsMap.sub;
      if (window.HS.map && typeof loadBasin === 'function') {
        loadBasin(hsMap.basin, hsMap.sub);
      }
    }
  }

  showToast(`📍 Loaded: ${p.name} (A, A₅₀₀₀, A₃₀₀₀, MMP filled — verify against DHM data)`, 'success');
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
  if (state.floodResults) renderFloodChart(state.floodResults);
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
  // HYDEST coefficients (WECS/DHM 1990 — unchanged)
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

  // Flood method selector
  el('flood-method')?.addEventListener('change', toggleFloodMethodUI);
  toggleFloodMethodUI();

  // Enter key to calculate
  ['total-area','area-5000','mmp'].forEach(id =>
    el(id)?.addEventListener('keydown', e => { if (e.key === 'Enter') runHYDEST(); })
  );
  ['flood-total-area','area-3000','flood-snow-area'].forEach(id =>
    el(id)?.addEventListener('keydown', e => { if (e.key === 'Enter') runFlood(); })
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

  console.log(`🌊 ${APP_NAME} v${APP_VERSION} initialized — ${APP_SUBTITLE}`);
}

if (typeof window !== 'undefined') {
  window.downloadMonthlyChart  = downloadMonthlyChart;
  window.downloadFloodChart    = downloadFloodChart;
  window.downloadFDCChart      = downloadFDCChart;
  window.exportFDCCsv          = exportFDCCsv;
  window.exportFDCExcel        = exportFDCExcel;
  window.exportFloodCsv        = exportFloodCsv;
  window.exportFloodExcel      = exportFloodExcel;
  window.toggleFloodMethodUI   = toggleFloodMethodUI;
  window.showToast             = showToast;
  window.getHydestResults      = () => state.hydestResults;
  window.calcHYDEST            = calcHYDEST;
  window.calcFloodHYDEST1990   = calcFloodHYDEST1990;
  window.calcFloodModified2004 = calcFloodModified2004;
  window.calcFloodDickens      = calcFloodDickens;
  window.FLOOD_S_VALUES        = FLOOD_S_VALUES;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}
