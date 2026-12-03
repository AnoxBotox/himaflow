# HimaFlow — Hydrological & Hydropower Methods Reference

**Version:** 3.0 (2026)  
**Author:** Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal  
**Disclaimer:** Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.

---

## 1. Monthly Mean Flow — HYDEST (WECS/DHM 1990)

For ungauged catchments in Nepal, mean monthly discharge $Q_m$ ($\text{m}^3/\text{s}$) for month $m$ is estimated by:

$$Q_m = C \times A^{A_1} \times (A_{5000} + 1)^{A_2} \times \text{MMP}^{A_3}$$

Where:
- $A$ = Total catchment drainage area ($\text{km}^2$)
- $A_{5000}$ = Catchment area below $5000\text{ m}$ elevation ($\text{km}^2$), $0 < A_{5000} \le A$
- $\text{MMP}$ = Mean Monsoon Precipitation ($\text{mm}$)
- Zero exponents ($A_i = 0$) omit the corresponding factor ($x^0 = 1$).

### Monthly Regression Coefficients

| Month | $C$ | $A_1$ | $A_2$ | $A_3$ | Active Terms |
| :--- | :---: | :---: | :---: | :---: | :--- |
| January | 0.0142 | 0.0000 | 0.9777 | 0.0000 | $(A_{5000}+1)^{A_2}$ |
| February | 0.0122 | 0.0000 | 0.9766 | 0.0000 | $(A_{5000}+1)^{A_2}$ |
| March | 0.0100 | 0.0000 | 0.9948 | 0.0000 | $(A_{5000}+1)^{A_2}$ |
| April | 0.0080 | 0.0000 | 1.0435 | 0.0000 | $(A_{5000}+1)^{A_2}$ |
| May | 0.0084 | 0.0000 | 1.0898 | 0.0000 | $(A_{5000}+1)^{A_2}$ |
| June | 0.0069 | 0.9968 | 0.0000 | 0.2610 | $A^{A_1} \times \text{MMP}^{A_3}$ |
| July | 0.0212 | 0.0000 | 1.0093 | 0.2523 | $(A_{5000}+1)^{A_2} \times \text{MMP}^{A_3}$ |
| August | 0.0255 | 0.0000 | 0.9963 | 0.2620 | $(A_{5000}+1)^{A_2} \times \text{MMP}^{A_3}$ |
| September | 0.0168 | 0.0000 | 0.9894 | 0.2878 | $(A_{5000}+1)^{A_2} \times \text{MMP}^{A_3}$ |
| October | 0.0097 | 0.0000 | 0.9880 | 0.2508 | $(A_{5000}+1)^{A_2} \times \text{MMP}^{A_3}$ |
| November | 0.0018 | 0.9605 | 0.0000 | 0.3910 | $A^{A_1} \times \text{MMP}^{A_3}$ |
| December | 0.0015 | 0.9605 | 0.0000 | 0.3607 | $A^{A_1} \times \text{MMP}^{A_3}$ |

> Note: January–May do not change in MMP sensitivity analysis because $A_3 = 0$ for those months.

**Source:** WECS/DHM (1990); coefficients as tabulated in Subedi et al. (2022), *The Geographic Base* 9, Table 4 (`doi:10.3126/tgb.v9i1.55425`).

---

## 2. Indicative Flow Duration (from Monthly Means)

Monthly mean discharges are sorted descending ($m = 1 \dots 12$) using the Weibull plotting position:

$$P = \frac{m}{n + 1} \times 100\%, \quad n = 12$$

Exceedance percentiles $Q_{50}, Q_{75}, Q_{85}, Q_{90}, Q_{95}$ are linearly interpolated from the sorted monthly curve. These values are **indicative only** (derived from 12 monthly means rather than daily hydrographs). $Q_{\text{mean}}$ is reported separately as an arithmetic mean and is not an exceedance percentile.

---

## 3. Peak Flood Frequency Estimation ($\text{m}^3/\text{s}$)

> Regional applicability warning: HYDEST (1990) and Modified HYDEST (2004) are empirical methods for **ungauged Nepal basins** and are **not valid for snow-dominated or gauged basins**.

### 3.1 HYDEST (WECS/DHM 1990) — Default

Input: $A_{3000}$ = catchment area below $3000\text{ m}$ elevation ($\text{km}^2$), $0 < A_{3000} \le A$.

$$Q_2 = 1.8767 \times (A_{3000} + 1)^{0.8783}$$
$$Q_{100} = 14.63 \times (A_{3000} + 1)^{0.7342}$$

### 3.2 Modified HYDEST (DHM 2004)

Updated regional method (generally predicts higher flood peaks than WECS/DHM 1990; **no $+1$ offset**):

$$Q_2 = 2.29 \times A_{3000}^{0.86}$$
$$Q_{100} = 20.7 \times A_{3000}^{0.72}$$

### 3.3 Return Period Interpolation (WECS 1990 & Modified DHM 2004)

For any return period $T \in \{2, 5, 10, 20, 50, 100, 200, 500\}$ years:

$$\sigma = \frac{\ln(Q_{100} / Q_2)}{2.326}$$
$$Q_T = \exp\!\big(\ln(Q_2) + S_T \cdot \sigma\big)$$

| Return Period $T$ (yr) | 2 | 5 | 10 | 20 | 50 | 100 | 200 | 500 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Standard Variate $S_T$ | 0 | 0.842 | 1.282 | 1.645 | 2.054 | 2.326 | 2.576 | 2.787 |

### 3.4 Modified Dickens (Irrigation Research Institute, Roorkee)

Cross-check method calibrated on Indian Himalayan catchments (not Nepal-specific; can over-predict):

$$p = \frac{100 \cdot (a + 6)}{a + A}$$
$$C_T = 2.342 \cdot \log_{10}(0.6 \cdot T) \cdot \log_{10}\!\left(\frac{1185}{p}\right) + 4$$
$$Q_T = C_T \times A^{0.75}$$

Where $A$ = total catchment area ($\text{km}^2$) and $a$ = permanent snow area above $5000\text{ m}$ ($\text{km}^2$, default $0$, $0 \le a \le A$).

**Sources:**
- WECS/DHM (1990), *Methodologies for Estimating Hydrological Characteristics of Ungauged Locations in Nepal*.
- Sharma, K. P. & Adhikari, N. R. / DHM (2004), *Hydrological Estimations in Nepal* (Modified HYDEST).
- Irrigation Research Institute (IRI), Roorkee — Modified Dickens Formula.
- Validation benchmarks: Subedi et al. (2022), *The Geographic Base* 9, `doi:10.3126/tgb.v9i1.55425`.

---

## 4. HydroSite Reconnaissance & Hydropower Screening

- **Unified Spatial Detection (`detectSites(areaGeometry, params)`):** Both preloaded Nepal basins and custom drawn/uploaded polygons/rectangles (`EPSG:4326`) use the same pipeline: river intersection + Liang-Barsky segment clipping, reach head & length screening ($H_{\text{gross}} \ge 35\text{ m}$, $L \ge 0.35\text{ km}$), and optional online OSM Overpass + Open-Meteo Copernicus DEM enrichment for custom areas.
- **Hydrology Transfer:** $Q_{\text{site}} = Q_{\text{gauge}} \times (A_{\text{site}} / A_{\text{gauge}})^{0.95}$ from the nearest DHM station record (fallback $0.042\text{ m}^3/\text{s}/\text{km}^2$).
- **Hydropower Capacity & Energy:**
  $$P_{\text{kW}} = 9.81 \cdot Q_d \cdot H_{\text{net}} \cdot \eta, \quad H_{\text{net}} = 0.92 \cdot H_{\text{gross}}, \quad \eta = 0.85$$
  $$E_{\text{GWh/yr}} = \frac{P_{\text{MW}} \times 8760 \times 0.65}{1000}$$
- **MCDA Score:** Weighted 0–100 score across power (25%), hydrology (20%), head (15%), road proximity (10%), grid proximity (10%), protected-area constraints (10%), geohazard stability (5%), and settlement footprint (5%).
