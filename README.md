# HYDEST & Nepal HydroSite 🌊⚡

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Desktop%20GIS-brightgreen.svg)]()
[![Standard](https://img.shields.io/badge/Methodology-WECS%201990%20%7C%20DHM%202004-orange.svg)]()
[![Mapping](https://img.shields.io/badge/Mapping-Leaflet%201.9.4%20%7C%20OpenTopoMap-cyan.svg)]()
[![Zero Build](https://img.shields.io/badge/Zero--Dependency-Pure%20Vanilla%20ES6%20%2B%20HTML5-purple.svg)]()

> **A Professional Hydrological Design & Automated Preliminary Hydropower Site Reconnaissance Web GIS System for Nepal.**  
> Built for water resources engineers, hydrologists, energy planners, and academic researchers evaluating river basins across the Himalayas.

---

## 📑 Table of Contents

- [Overview](#-overview)
- [System Architecture & Modules](#-system-architecture--modules)
  - [1. HYDEST Monthly Flow Estimation (WECS 1990)](#1-hydest-monthly-flow-estimation-wecs-1990)
  - [2. DHM 2004 Flood Flow Estimation](#2-dhm-2004-flood-flow-estimation)
  - [3. Flow Duration Curve (FDC) Analysis](#3-flow-duration-curve-fdc-analysis)
  - [4. HYDEST Nepal HydroSite Web GIS Reconnaissance](#4-hydest-nepal-hydrosite-web-gis-reconnaissance)
- [Theoretical & Mathematical Formulations](#-theoretical--mathematical-formulations)
- [Spatial Datasets & Coverage](#-spatial-datasets--coverage)
- [Key Features](#-key-features)
- [Project Directory Structure](#-project-directory-structure)
- [Quick Start & Deployment](#-quick-start--deployment)
- [Export Formats](#-export-formats)
- [Authoritative Data Sources](#-authoritative-data-sources)
- [Engineering & Regulatory Disclaimer](#-engineering--regulatory-disclaimer)
- [License & Citation](#-license--citation)

---

## 🌍 Overview

The **HYDEST & Nepal HydroSite** suite combines two essential engineering dimensions into a unified, zero-build, responsive desktop/web application:

1. **Hydrological Analysis Engine**: Direct implementation of the authoritative **WECS/DHM 1990** regionalized hydrological methodology and **DHM 2004** ungauged catchment flood equations used across Nepal for pre-feasibility hydropower studies.
2. **HydroSite GIS Reconnaissance Engine**: An automated spatial multicriteria engine that analyzes Himalayan terrain, river network profiles, gauging stations, national grid substations, highway access, environmental protected areas, cryosphere glaciology, and landslide hazard indices to detect, delineate, and rank preliminary Run-of-River (RoR) and Peaking Run-of-River (PRoR) hydropower schemes.

---

## 🏛️ System Architecture & Modules

`
                    ┌──────────────────────────────────────────────┐
                    │      WECS Nepal HYDEST & HydroSite Core      │
                    └──────────────────────┬───────────────────────┘
                                           │
         ┌──────────────────┬──────────────┴─────┬──────────────────┐
         │                  │                    │                  │
         ▼                  ▼                    ▼                  ▼
┌─────────────────┐ ┌───────────────┐ ┌────────────────────┐ ┌────────────────────┐
│ 1. Monthly Flow │ │ 2. Flood Flow │ │ 3. Flow Duration   │ │ 4. HydroSite GIS   │
│   (WECS 1990)   │ │  (DHM 2004)   │ │    Curve (FDC)     │ │   Reconnaissance   │
└─────────────────┘ └───────────────┘ └────────────────────┘ └────────────────────┘
`

### 1. HYDEST Monthly Flow Estimation (WECS 1990)
- Computes long-term average monthly discharges ({\text{Jan}} \dots Q_{\text{Dec}}$), annual average flow, and low-flow indices for ungauged catchments throughout Nepal.
- Supports all 7 major river basin regions (Koshi, Gandaki, Karnali, Mahakali, Southern, etc.).
- Includes pre-calibrated preset catchments based on authoritative DHM/WECS station records.

### 2. DHM 2004 Flood Flow Estimation
- Instantaneous peak flood estimation for return periods: **2-year, 10-year, 20-year, 50-year, and 100-year recurrence intervals**.
- Evaluates both regional regression and empirical flood index relationships based on basin area below 3,000 meters.

### 3. Flow Duration Curve (FDC) Analysis
- Full 10-point Flow Duration Curve from {95}$ (dry-season baseflow) to {10}$ (peak monsoon discharge).
- Automated extraction of key design flows: {50}$ (median), {75}$ (peaking), {85}$ (standard Nepal RoR license design threshold), {90}$, and {95}$.
- High-resolution interactive Chart.js visualization with one-click PNG, CSV, and formatted Excel spreadsheet exports.

### 4. HYDEST Nepal HydroSite Web GIS Reconnaissance
- **Terrain & River Analysis**: Incorporates Copernicus 30m Global DEM (GLO-30) and SRTM 30m vertical reference datums with stream initiation area thresholds (–100\text{ km}^2$).
- **River Centerline Snapping**: Draggable **Intake (🔴)** and **Powerhouse (🔵)** pins that dynamically snap to the physical river channel, recalculating gross head, reach length, tunnel shortcut ratio, river slope, and specific head drop in real-time.
- **Longitudinal Bed Profile**: Renders high-resolution riverbed cross-sections along the active reach.
- **Spatial Infrastructure Audit**: Real-time Haversine proximity calculations to Nepal's high-voltage transmission substations (/220/132\text{ kV}$) and national highway corridors.
- **Tailrace Conflict Verification**: Automatically checks for backwater or tailrace interference against 15 commissioned and under-construction hydropower plants.
- **Environmental & Cryosphere Screening**: Audits overlap with Nepal National Parks (hard exclusion constraint) and Conservation Areas (soft constraint). Screens glacier presence % in the catchment from RGI 6.0/GLIMS and evaluates potential GLOF vulnerabilities.
- **MCDA Scoring**: Normalizes 8 technical, economic, and environmental criteria into a 0–100 feasibility score across 4 configurable scenarios (*Balanced*, *Maximum Power*, *Low Environmental Impact*, *Low Development Difficulty*).

---

## 📐 Theoretical & Mathematical Formulations

### 1. WECS/DHM 1990 Regional Flow Model
\bar{Q}_m = a_1 \cdot A_{\text{total}} + a_2 \cdot A_{<5000} + a_3 \cdot \text{MMP}
Where:
- {\text{total}}$ = Total catchment drainage area ($\text{km}^2$)
- {<5000}$ = Basin drainage area below 5,000 meters elevation ($\text{km}^2$)
- $\text{MMP}$ = Mean Monsoon Precipitation ($\text{mm}$)
- , a_2, a_3$ = Regionally calibrated monthly regression coefficients

### 2. DHM Hydrological Regionalization Flow Transfer
Q_{\text{site}} = Q_{\text{gauge}} \times \left( \frac{A_{\text{site}}}{A_{\text{gauge}}} \right)^{0.95}
Where:
- {\text{gauge}}$ = Observed long-term discharge from the nearest authoritative DHM gauging station
- {\text{site}}, A_{\text{gauge}}$ = Upstream drainage areas of the candidate intake and DHM gauge station
- Exponent .95$ = Hydrological scaling coefficient for Himalayan orographic drainage basins

### 3. Hydropower Potential & Energy Yield
P (\text{kW}) = \rho \cdot g \cdot Q_d \cdot H_{\text{net}} \cdot \eta = 9.81 \cdot Q_d (\text{m}^3/\text{s}) \cdot H_{\text{net}} (\text{m}) \cdot \eta
H_{\text{net}} \approx H_{\text{gross}} \times 0.92 \quad (\text{accounting for } 8\% \text{ hydraulic head loss})
E (\text{GWh/year}) = \frac{P (\text{MW}) \times 8760 \text{ hrs} \times CF}{1000}
Where:
- $ = Design discharge (default: {85}$)
- {\text{gross}} = Z_{\text{intake}} - Z_{\text{powerhouse}}$
- $\eta$ = Combined electromechanical efficiency (default: .85$)
- $ = Plant Capacity Factor (standard Nepal RoR average: .65$ or \%$)

### 4. Multi-Criteria Decision Analysis (MCDA) Scoring Model
\text{Score}_{\text{MCDA}} = \sum_{k=1}^{8} w_k \cdot S_k
Weighted criteria:
1. **Power Capacity & Energy** (\%$)
2. **Hydrological Flow Reliability** (\%$)
3. **Gross Head Concentration** (\%$)
4. **Road / Highway Accessibility** (\%$)
5. **Transmission Grid Proximity** (\%$)
6. **Environmental Constraints** (\%$)
7. **Geohazard & Terrain Stability** (\%$)
8. **Settlement Footprint** (\%$)

---

## 🗺️ Spatial Datasets & Coverage

The repository includes curated geographic coordinate chains and metadata for 14 major river sub-basins across Nepal:

| River Basin | Sub-Basin | Area ($\text{km}^2$) | Nearest DHM Station | Major Rivers / Tributaries |
|---|---|:---:|:---:|---|
| **Gandaki** | Marsyangdi | 4,100 | #430 (Bimalnagar) | Marsyangdi, Dordi Khola, Nyadi Khola |
| **Gandaki** | Trishuli | 3,211 | #447 (Betrawati) | Trishuli, Chilime Khola, Tadi Khola |
| **Gandaki** | Seti Gandaki | 1,350 | #438 (Phulbari) | Seti Gandaki, Madi Khola |
| **Gandaki** | Kali Gandaki | 12,120 | #410 (Ramdi) | Kali Gandaki Gorge, Modi Khola, Myagdi |
| **Gandaki** | Budhi Gandaki | 5,005 | #445 (Arughat) | Budhi Gandaki, Ankhu Khola |
| **Koshi** | Tamakoshi | 1,650 | #620 (Busti) | Tamakoshi, Rolwaling Khola, Khimti |
| **Koshi** | Arun River | 25,700 | #600.1 (Simle) | Arun River, Barun Khola, Sabha Khola |
| **Koshi** | Dudh Koshi | 3,712 | #670 (Rabuwa Bazar) | Dudh Koshi, Imja Khola, Inkhu Khola |
| **Koshi** | Sun Koshi | 18,400 | #640 (Khurkot) | Sun Koshi, Likhu Khola |
| **Karnali** | Bheri River | 12,290 | #280 (Samaijibagar) | Bheri River, Sani Bheri |
| **Karnali** | West Seti | 4,100 | #260 (Gopghat) | West Seti, Budhiganga |
| **Karnali** | Humla Karnali | 6,400 | #240 (Asraghat) | Humla Karnali |
| **Mahakali** | Chameliya | 1,150 | #120 (Gokuleshwor) | Chameliya River |
| **Mahakali** | Main Border Stem | 14,900 | #120 (Gokuleshwor) | Mahakali River |

---

## 🚀 Key Features

- **Automated Site Identification**: Scans the river reaches, terrain elevation differentials, and drainage accumulation to detect viable intake-powerhouse configurations.
- **Dynamic Snapping & Profiling**: Drag the Intake or Powerhouse pins on the map; coordinates, elevations, head drop, and energy estimates automatically snap to the riverbed and update immediately.
- **Interactive Multi-Site Comparison**: Select up to 5 sites to review side-by-side technical parameters, infrastructure proximity, environmental scores, and export comparison tables to CSV.
- **Basin Summary Dashboard**: Visualizes aggregate hydro potential, total candidate count, and conservation footprint for the entire basin.
- **Hydrological Sensitivity Matrix**: Evaluates plant capacity variations when switching between {95}$, {85}$, {75}$, and {50}$.
- **Custom AOI & Boundary Upload**: Draw custom polygons or rectangles, or upload .geojson / .kml boundary files.
- **Custom DHM Hydrology Ingestion**: Upload custom gauge time-series CSV data to replace regional empirical formulas with site-specific gauge records.
- **16-Point PDF Feasibility Factsheet**: Generates official, publication-ready PDF feasibility screening reports including full technical parameters, environmental constraints, and provenance statements.

---

## 📁 Project Directory Structure

`
wecs-hydrology-tool/
├── index.html           # Main UI: HYDEST Monthly Flow, Flood Flow, FDC & HydroSite GIS
├── style.css            # Responsive styles, dark/light themes, split-pane GIS & modal layouts
├── app.js               # HYDEST WECS 1990 / DHM 2004 calculator, Chart.js FDC & export utilities
├── hydrosite-data.js    # Spatial datasets: Basins, 14 sub-basin rivers, DHM gauges, infrastructure
├── hydrosite-engine.js  # GIS engine: DEM classification, hydrology scaling, geohazards, cryosphere, MCDA
├── hydrosite.js         # HydroSite master controller: Leaflet mapping, snapping, ranking & PDF export
├── package.json         # Project metadata and quick local server run script
├── LICENSE              # MIT License
├── .gitignore           # Git ignore file for OS, editor, and build artifacts
└── .github/
    └── workflows/
        └── deploy.yml   # GitHub Actions automated deployment to GitHub Pages
`

---

## 💻 Quick Start & Deployment

### Run Locally (No build step required)

This is a **pure vanilla web application** with zero compilation or packaging steps.

#### Option 1: Direct File Opening
Double-click index.html in your file manager to open it in any modern web browser (Chrome, Edge, Firefox, Safari).

#### Option 2: Local HTTP Server (Recommended)
Using Node.js:
`ash
npx serve .
# or
npm start
`

Using Python 3:
`ash
python -m http.server 8000
`

Open your browser at http://localhost:8000.

### Deploy to GitHub Pages

1. Push this repository to GitHub:
   `ash
   git init
   git add .
   git commit -m Initial release of HYDEST & Nepal HydroSite
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git branch -M main
   git push -u origin main
   `
2. Navigate to **Settings** > **Pages** in your GitHub repository.
3. Under **Build and deployment** > **Source**, choose **GitHub Actions** (or deploy directly from the main branch root /).
4. Your application will be live immediately at https://<your-username>.github.io/<your-repo-name>/.

---

## 📊 Export Formats

| Data Product | Format | Target Consumer |
|---|---|---|
| **Preliminary Feasibility Screening Report** | .pdf | Investors, DoED, NEA, Project Developers |
| **Candidate Sites Geospatial Vector** | .geojson | QGIS, ArcGIS Pro, Google Earth |
| **Site Ranking & Evaluation Table** | .csv | Excel, Python / Pandas, R |
| **Multi-Site Comparison Matrix** | .csv | Technical & Financial Review Committees |
| **Flow Duration Curve (FDC)** | .csv, .xlsx, .png | Hydrology Reports, Power Purchase Agreement (PPA) filings |
| **Reproducible Study Configuration** | .json | Academic Researchers & Modelers |

---

## 📚 Authoritative Data Sources

- **WECS (1990)**: *Methodologies for Estimating Hydrological Characteristics of Ungauged Catchments in Nepal*, Water and Energy Commission Secretariat, Government of Nepal.
- **DHM (2004)**: *Hydrological Studies of Ungauged River Basins in Nepal*, Department of Hydrology and Meteorology, Kathmandu.
- **Copernicus GLO-30 DEM**: European Space Agency (ESA) Copernicus 30-meter Global Digital Elevation Model.
- **SRTM / NASADEM**: NASA / USGS Shuttle Radar Topography Mission 1 Arc-Second Global Elevation.
- **RGI 6.0 / GLIMS**: Randolph Glacier Inventory & Global Land Ice Measurements from Space (ICIMOD Regional Database).
- **NEA / DoED**: Nepal Electricity Authority High-Voltage Transmission Network & Department of Electricity Development Project Registry.

---

## ⚠️ Engineering & Regulatory Disclaimer

> **IMPORTANT NOTICE:**  
> This software is an **automated preliminary reconnaissance screening and prioritization tool**. It is intended strictly for rapid regional scoping, pre-feasibility ranking, and educational analysis.
>
> It does **NOT** substitute for:
> 1. Detailed field topographic surveys (total station / LiDAR).
> 2. On-site river discharge gauging, sediment sampling, and low-flow stage-discharge ratings.
> 3. Geotechnical, seismic, and tunnel rock mechanics investigations.
> 4. Comprehensive Environmental Impact Assessments (EIA/IEE) approved by the Ministry of Forests and Environment (MoFE).
> 5. Formal Power Purchase Agreement (PPA) hydrological compliance studies approved by the Department of Electricity Development (DoED) or Nepal Electricity Authority (NEA).

---

## 📜 License & Citation

Distributed under the **MIT License**. See [LICENSE](LICENSE) for details.

If you utilize this tool or its methodologies in academic research or industrial feasibility reports, please cite:
`ibtex
@software{hydest_nepal_hydrosite_2026,
  title = {HYDEST & Nepal HydroSite: Preliminary Hydropower Site Identification, Assessment and Ranking System for Nepal},
  author = {WECS / HYDEST Nepal Contributors},
  year = {2026},
  url = {https://github.com/username/hydest-nepal-hydrosite}
}
`
