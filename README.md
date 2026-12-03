# HimaFlow 🌊⚡

**Hydrological Estimation & Hydropower Site Reconnaissance Tool for Nepal (v1.3)**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Version-1.3.0-cyan.svg)](CITATION.cff)
[![Zero Build](https://img.shields.io/badge/Stack-Pure%20HTML5%20%2B%20ES6%20JS-purple.svg)]()

> Developed by **Avishek Acharya**, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal.  
> **Disclaimer:** Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.

---

## 📸 Screenshots

### 1. Monthly Flow Analysis
![Monthly Flow Analysis](docs/screenshots/1.jpg)

### 2. Flood Comparison
![Flood Comparison](docs/screenshots/2.jpg)

### 3. Hydrological Site Map
![Hydrological Site Map](docs/screenshots/3.jpg)

## 🔬 Hydrological & Reconnaissance Methods

1. **Monthly Mean Flow — HYDEST (WECS/DHM 1990):** Empirical regression using $A$, $A_{5000}$, and Mean Monsoon Precipitation ($\text{MMP}$) across 12 months (`Subedi et al., 2022, Table 4`).
2. **Flood Frequency Analysis (3 Selectable Methods + Side-by-Side Comparison):**
   - **HYDEST (WECS/DHM 1990)** *(default)*
   - **Modified HYDEST (DHM 2004)** *(Sharma & Adhikari / DHM 2004 — updated, generally higher than 1990)*
   - **Modified Dickens (IRI Roorkee)** *(Indian Himalayan cross-check)*
   - Return periods $T \in \{2, 5, 10, 20, 50, 100, 200, 500\}$ years, median-deviation flagging ($>50\%$), multi-series Q vs T chart, CSV & Excel export.
3. **Indicative Flow Duration (from Monthly Means):** Weibull plotting position percentiles ($Q_{50}$–$Q_{95}$) with separate arithmetic annual mean $Q_{\text{mean}}$ and preliminary power estimate.
4. **HydroSite GIS Reconnaissance (`detectSites`):** Unified screening pipeline for preloaded Nepal river basins and custom drawn/uploaded AOI polygons/rectangles (`EPSG:4326`), with stream-channel snapping, longitudinal bed profile, DHM gauge scaling, grid/highway proximity, protected-area & geohazard audits, and MCDA ranking.

See [METHODS.md](METHODS.md) for every formula, constant, and citation.

---

## 🚀 Installation & Quick Start

No build step or bundler is required. All external browser libraries are pinned to exact versions in `index.html`.

### Option 1 — Open Directly
Open `index.html` in a modern browser (Chrome, Edge, Firefox).

### Option 2 — Local Static Server
```bash
git clone https://github.com/<username>/himaflow.git
cd himaflow
npx serve . -l 3000
# Windows PowerShell (if script policy blocks npx.ps1):
npx.cmd serve . -l 3000
```
Then open `http://localhost:3000`.

### Run Automated Tests (Node.js ≥ 18)
```bash
node tests/himaflow.test.js
# or on Windows PowerShell:
npm.cmd test
```

---

## 📁 Project Structure

- `index.html` — Application shell, UI tabs, pinned CDN dependencies (Leaflet 1.9.4, Leaflet.draw 1.0.4, Chart.js 4.4.0, jsPDF 2.5.1, AutoTable 3.8.3, SheetJS 0.18.5).
- `style.css` — Dark/light theme design system, responsive grids, map/inspector styles.
- `app.js` — HYDEST monthly flow, 3-method flood frequency engine, indicative FDC, unit converter, and PDF/Excel/CSV/PNG exports.
- `hydrosite-data.js`, `hydrosite-engine.js`, `hydrosite.js` — Nepal basin geometries, DHM gauge/infrastructure datasets, spatial/MCDA engine, and unified `detectSites(areaGeometry, params)` GIS controller.
- `tests/himaflow.test.js` — Automated benchmark validation (Khokana, $A_{3000}=100$) and custom-polygon regression test.

---

## 📚 Credits, Citation & Disclaimer

- **Developer:** Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal.
- **Methods Credited:** WECS/DHM (1990); Sharma & Adhikari / DHM (2004); Modified Dickens (Irrigation Research Institute, Roorkee).
- **Validation Reference:** Subedi et al. (2022), *The Geographic Base* 9, `doi:10.3126/tgb.v9i1.55425`.
- **How to Cite:**
  > Acharya, A. (2026). HimaFlow: Hydrological estimation and hydropower site reconnaissance tool for Nepal (v1.3) [Software].

Licensed under the [MIT License](LICENSE).  
**Disclaimer:** Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.
