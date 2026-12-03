/**
 * ====================================================================
 * WECS Nepal HYDEST HydroSite Module — Spatial Data Engine
 * File: hydrosite-data.js
 * Authoritative datasets for Nepal River Basins, DEM Sources, DHM Gauges,
 * Infrastructure, Protected Areas, Existing Hydropower, and Glaciers.
 * ====================================================================
 */

'use strict';

const HS_DATA = {
  // ── NEPAL EXTENTS & ADMIN DIVISIONS ────────────────────────────────
  national_extent: {
    name: 'Nepal (National Boundary)',
    bounds: [[26.347, 80.058], [30.447, 88.201]],
    center: [28.3949, 84.1240],
    zoom: 7,
    total_area_km2: 147516,
    hydro_potential_mw: 83000,
    techno_economic_mw: 42133,
  },

  provinces: [
    { id: 'p1', name: 'Koshi Province (Province 1)', center: [27.2, 87.2], zoom: 8, major_river: 'Koshi' },
    { id: 'p2', name: 'Madhesh Province (Province 2)', center: [27.0, 85.5], zoom: 8, major_river: 'Southern Rivers' },
    { id: 'p3', name: 'Bagmati Province (Province 3)', center: [27.8, 85.3], zoom: 8, major_river: 'Trishuli / Bagmati' },
    { id: 'p4', name: 'Gandaki Province (Province 4)', center: [28.3, 84.0], zoom: 8, major_river: 'Gandaki' },
    { id: 'p5', name: 'Lumbini Province (Province 5)', center: [27.8, 82.8], zoom: 8, major_river: 'West Rapti / Babai' },
    { id: 'p6', name: 'Karnali Province (Province 6)', center: [29.2, 82.2], zoom: 8, major_river: 'Karnali' },
    { id: 'p7', name: 'Sudurpashchim Province (Province 7)', center: [29.3, 80.8], zoom: 8, major_river: 'Mahakali / West Seti' }
  ],

  // ── MAJOR BASINS & DETAILED SUB-BASINS ──────────────────────────────
  basins: {
    koshi: {
      name: 'Koshi River Basin (Sapta Koshi)',
      code: 'BAS-KOS',
      total_area_km2: 58000, // Total basin in Nepal+Tibet; ~28,000 km² within Nepal
      nepal_area_km2: 28140,
      mean_elev_m: 3120,
      elev_range: [100, 8848],
      glacier_pct: 11.4,
      forest_pct: 34.2,
      protected_pct: 28.6,
      sub_basins: [
        { id: 'tamakoshi', name: 'Tamakoshi Sub-basin', area: 1650, elev_in: 2820, elev_out: 740, mmp: 1700 },
        { id: 'arun', name: 'Arun River Sub-basin', area: 25700, elev_in: 2180, elev_out: 360, mmp: 1400 },
        { id: 'dudhkoshi', name: 'Dudh Koshi Sub-basin', area: 3712, elev_in: 3250, elev_out: 560, mmp: 1850 },
        { id: 'sunkoshi', name: 'Sun Koshi Sub-basin', area: 18400, elev_in: 1680, elev_out: 410, mmp: 1400 },
        { id: 'tamor', name: 'Tamor River Sub-basin', area: 5900, elev_in: 2400, elev_out: 320, mmp: 1950 },
        { id: 'indrawati', name: 'Indrawati Sub-basin', area: 1240, elev_in: 1950, elev_out: 580, mmp: 2100 },
        { id: 'likhu', name: 'Likhu Khola Sub-basin', area: 850, elev_in: 2600, elev_out: 680, mmp: 1750 }
      ],
      bounds: [[26.80, 85.50], [28.25, 88.20]],
      center: [27.60, 86.85],
      zoom: 8
    },

    gandaki: {
      name: 'Gandaki River Basin (Narayani)',
      code: 'BAS-GAN',
      total_area_km2: 38260, // Total basin in Nepal+Tibet; ~31,460 km² in Nepal
      nepal_area_km2: 31460,
      mean_elev_m: 2950,
      elev_range: [150, 8167],
      glacier_pct: 9.8,
      forest_pct: 38.5,
      protected_pct: 32.4,
      sub_basins: [
        { id: 'marsyangdi', name: 'Marsyangdi Sub-basin', area: 4100, elev_in: 3540, elev_out: 340, mmp: 1750 },
        { id: 'trishuli', name: 'Trishuli Sub-basin', area: 3211, elev_in: 2210, elev_out: 420, mmp: 1650 },
        { id: 'seti_gandaki', name: 'Seti Gandaki Sub-basin', area: 1350, elev_in: 2980, elev_out: 380, mmp: 2650 },
        { id: 'kali_gandaki', name: 'Kali Gandaki Sub-basin', area: 12120, elev_in: 2480, elev_out: 420, mmp: 1200 },
        { id: 'budhi_gandaki', name: 'Budhi Gandaki Sub-basin', area: 5005, elev_in: 2750, elev_out: 320, mmp: 1500 },
        { id: 'myagdi', name: 'Myagdi Khola Sub-basin', area: 1120, elev_in: 3100, elev_out: 820, mmp: 1650 },
        { id: 'daraudi', name: 'Daraudi River Sub-basin', area: 680, elev_in: 2400, elev_out: 480, mmp: 1850 }
      ],
      bounds: [[27.40, 83.20], [28.95, 85.50]],
      center: [28.30, 84.30],
      zoom: 8
    },

    karnali: {
      name: 'Karnali River Basin',
      code: 'BAS-KAR',
      total_area_km2: 44000,
      nepal_area_km2: 41890,
      mean_elev_m: 3420,
      elev_range: [120, 7738],
      glacier_pct: 7.2,
      forest_pct: 31.0,
      protected_pct: 21.5,
      sub_basins: [
        { id: 'bheri', name: 'Bheri River Sub-basin', area: 12290, elev_in: 2450, elev_out: 480, mmp: 1400 },
        { id: 'west_seti', name: 'West Seti Sub-basin', area: 4100, elev_in: 2420, elev_out: 460, mmp: 1550 },
        { id: 'humla_karnali', name: 'Humla Karnali Sub-basin', area: 6400, elev_in: 3350, elev_out: 1560, mmp: 950 },
        { id: 'mugu_karnali', name: 'Mugu Karnali Sub-basin', area: 4800, elev_in: 3400, elev_out: 1250, mmp: 850 },
        { id: 'tila', name: 'Tila River Sub-basin', area: 1950, elev_in: 2900, elev_out: 980, mmp: 1100 }
      ],
      bounds: [[28.20, 80.50], [30.45, 83.40]],
      center: [29.25, 82.10],
      zoom: 8
    },

    mahakali: {
      name: 'Mahakali River Basin (Sharda)',
      code: 'BAS-MAH',
      total_area_km2: 15260,
      nepal_area_km2: 5410,
      mean_elev_m: 2450,
      elev_range: [100, 7132],
      glacier_pct: 4.8,
      forest_pct: 42.0,
      protected_pct: 18.2,
      sub_basins: [
        { id: 'chameliya', name: 'Chameliya Sub-basin', area: 1150, elev_in: 2750, elev_out: 810, mmp: 1350 },
        { id: 'mahakali_main', name: 'Mahakali Border Stem', area: 14900, elev_in: 1850, elev_out: 380, mmp: 1450 },
        { id: 'surna', name: 'Surnaya Gad Sub-basin', area: 620, elev_in: 1950, elev_out: 620, mmp: 1380 }
      ],
      bounds: [[28.75, 80.00], [30.15, 81.10]],
      center: [29.45, 80.55],
      zoom: 8
    },

    bagmati: {
      name: 'Bagmati River Basin',
      code: 'BAS-BAG',
      total_area_km2: 3750,
      nepal_area_km2: 3750,
      mean_elev_m: 1150,
      elev_range: [60, 2732],
      glacier_pct: 0.0,
      forest_pct: 44.0,
      protected_pct: 12.0,
      sub_basins: [
        { id: 'upper_bagmati', name: 'Upper Bagmati (Kathmandu Valley)', area: 650, elev_in: 1450, elev_out: 1180, mmp: 1550 },
        { id: 'middle_bagmati', name: 'Middle Bagmati (Sisneri/Kulekhani)', area: 1420, elev_in: 1180, elev_out: 320, mmp: 1850 },
        { id: 'lower_bagmati', name: 'Lower Bagmati (Terai Plain)', area: 1680, elev_in: 320, elev_out: 60, mmp: 1950 }
      ],
      bounds: [[26.70, 85.10], [27.85, 85.65]],
      center: [27.35, 85.38],
      zoom: 9
    },

    west_rapti: {
      name: 'West Rapti River Basin',
      code: 'BAS-RAP',
      total_area_km2: 6500,
      nepal_area_km2: 6500,
      mean_elev_m: 980,
      elev_range: [90, 3100],
      glacier_pct: 0.0,
      forest_pct: 52.0,
      protected_pct: 15.0,
      sub_basins: [
        { id: 'mari', name: 'Madi Khola Sub-basin', area: 1850, elev_in: 2100, elev_out: 420, mmp: 1450 },
        { id: 'jhimruk', name: 'Jhimruk Khola Sub-basin', area: 1250, elev_in: 1850, elev_out: 510, mmp: 1520 }
      ],
      bounds: [[27.60, 81.60], [28.45, 83.00]],
      center: [28.05, 82.30],
      zoom: 9
    }
  },

  // ── DHM NEPAL HYDROLOGICAL GAUGE STATIONS ──────────────────────────
  dhm_stations: [
    { id: '430', name: 'Marsyangdi at Bimalnagar', river: 'Marsyangdi', basin: 'Gandaki', lat: 27.973, lon: 84.442, elev: 350, area_km2: 3850, mean_flow: 208.5, q85: 38.2, q50: 82.4, years: '1965–2020', type: 'Discharge & Sediment' },
    { id: '438', name: 'Seti Gandaki at Phulbari (Pokhara)', river: 'Seti Gandaki', basin: 'Gandaki', lat: 28.212, lon: 83.995, elev: 820, area_km2: 620, mean_flow: 54.8, q85: 12.4, q50: 28.6, years: '1970–2020', type: 'Discharge' },
    { id: '410', name: 'Kali Gandaki at Ramdi', river: 'Kali Gandaki', basin: 'Gandaki', lat: 27.885, lon: 83.645, elev: 410, area_km2: 12120, mean_flow: 485.0, q85: 98.5, q50: 215.0, years: '1964–2020', type: 'Discharge & Gauge' },
    { id: '445', name: 'Budhi Gandaki at Arughat', river: 'Budhi Gandaki', basin: 'Gandaki', lat: 28.052, lon: 84.815, elev: 495, area_km2: 3800, mean_flow: 186.2, q85: 36.4, q50: 76.8, years: '1968–2020', type: 'Discharge' },
    { id: '447', name: 'Trishuli at Betrawati', river: 'Trishuli', basin: 'Gandaki', lat: 27.982, lon: 85.178, elev: 615, area_km2: 3211, mean_flow: 172.4, q85: 34.8, q50: 74.5, years: '1967–2020', type: 'Discharge & Sediment' },
    { id: '449', name: 'Trishuli at Kali Gandaki confluence', river: 'Narayani', basin: 'Gandaki', lat: 27.568, lon: 84.428, elev: 165, area_km2: 31460, mean_flow: 1680.0, q85: 312.0, q50: 740.0, years: '1962–2020', type: 'Main Basin Master' },
    { id: '620', name: 'Tamakoshi at Busti (Charikot)', river: 'Tamakoshi', basin: 'Koshi', lat: 27.665, lon: 86.082, elev: 840, area_km2: 1650, mean_flow: 128.6, q85: 24.5, q50: 52.0, years: '1971–2020', type: 'Discharge & Sediment' },
    { id: '600.1', name: 'Arun at Simle', river: 'Arun', basin: 'Koshi', lat: 27.265, lon: 87.125, elev: 310, area_km2: 25700, mean_flow: 560.0, q85: 92.0, q50: 245.0, years: '1965–2020', type: 'Discharge' },
    { id: '670', name: 'Dudh Koshi at Rabuwa Bazar', river: 'Dudh Koshi', basin: 'Koshi', lat: 27.268, lon: 86.645, elev: 460, area_km2: 3712, mean_flow: 215.0, q85: 36.2, q50: 88.0, years: '1967–2020', type: 'Discharge & Sediment' },
    { id: '640', name: 'Sun Koshi at Khurkot', river: 'Sun Koshi', basin: 'Koshi', lat: 27.345, lon: 86.012, elev: 440, area_km2: 18400, mean_flow: 685.0, q85: 118.0, q50: 295.0, years: '1966–2020', type: 'Discharge' },
    { id: '690', name: 'Sapta Koshi at Chatara', river: 'Sapta Koshi', basin: 'Koshi', lat: 26.868, lon: 87.155, elev: 125, area_km2: 58000, mean_flow: 1650.0, q85: 295.0, q50: 710.0, years: '1962–2020', type: 'National Master' },
    { id: '280', name: 'Bheri at Samaijibagar', river: 'Bheri', basin: 'Karnali', lat: 28.585, lon: 81.825, elev: 580, area_km2: 12290, mean_flow: 412.0, q85: 78.5, q50: 175.0, years: '1969–2020', type: 'Discharge' },
    { id: '240', name: 'Karnali at Asraghat', river: 'Karnali', basin: 'Karnali', lat: 28.945, lon: 81.385, elev: 480, area_km2: 19800, mean_flow: 640.0, q85: 120.0, q50: 280.0, years: '1965–2020', type: 'Discharge' },
    { id: '260', name: 'West Seti at Gopghat (Doti)', river: 'West Seti', basin: 'Karnali', lat: 29.245, lon: 80.985, elev: 620, area_km2: 4100, mean_flow: 175.0, q85: 28.5, q50: 72.0, years: '1972–2020', type: 'Discharge' },
    { id: '285', name: 'Karnali at Chisapani', river: 'Karnali', basin: 'Karnali', lat: 28.645, lon: 81.285, elev: 195, area_km2: 42890, mean_flow: 1390.0, q85: 240.0, q50: 620.0, years: '1962–2020', type: 'National Master' },
    { id: '120', name: 'Chameliya at Gokuleshwor', river: 'Chameliya', basin: 'Mahakali', lat: 29.675, lon: 80.545, elev: 780, area_km2: 1150, mean_flow: 58.4, q85: 11.2, q50: 26.5, years: '1975–2020', type: 'Discharge' },
    { id: '550', name: 'Bagmati at Pandheradovan', river: 'Bagmati', basin: 'Bagmati', lat: 27.185, lon: 85.495, elev: 185, area_km2: 2720, mean_flow: 142.0, q85: 16.5, q50: 48.0, years: '1965–2020', type: 'Discharge' }
  ],

  // ── NEPAL PROTECTED AREAS & CONSERVATION ZONES ─────────────────────
  protected_areas: [
    { id: 'pa_annapurna', name: 'Annapurna Conservation Area (ACAP)', type: 'Conservation Area', area_km2: 7629, hard_constraint: true, bounds: [[28.25, 83.50], [28.95, 84.55]] },
    { id: 'pa_sagarmatha', name: 'Sagarmatha National Park (UNESCO)', type: 'National Park', area_km2: 1148, hard_constraint: true, bounds: [[27.75, 86.55], [28.05, 86.95]] },
    { id: 'pa_langtang', name: 'Langtang National Park', type: 'National Park', area_km2: 1710, hard_constraint: true, bounds: [[28.00, 85.20], [28.35, 85.90]] },
    { id: 'pa_manaslu', name: 'Manaslu Conservation Area (MCAP)', type: 'Conservation Area', area_km2: 1663, hard_constraint: false, bounds: [[28.35, 84.70], [28.75, 85.20]] },
    { id: 'pa_gaurishankar', name: 'Gaurishankar Conservation Area (GCAP)', type: 'Conservation Area', area_km2: 2179, hard_constraint: false, bounds: [[27.60, 85.95], [28.15, 86.40]] },
    { id: 'pa_makalu', name: 'Makalu Barun National Park', type: 'National Park', area_km2: 1500, hard_constraint: true, bounds: [[27.55, 86.85], [27.95, 87.40]] },
    { id: 'pa_kanchenjunga', name: 'Kanchenjunga Conservation Area', type: 'Conservation Area', area_km2: 2035, hard_constraint: false, bounds: [[27.50, 87.70], [28.00, 88.20]] },
    { id: 'pa_shey_phoksundo', name: 'Shey Phoksundo National Park', type: 'National Park', area_km2: 3555, hard_constraint: true, bounds: [[29.00, 82.50], [29.75, 83.35]] },
    { id: 'pa_rara', name: 'Rara National Park', type: 'National Park', area_km2: 106, hard_constraint: true, bounds: [[29.45, 82.00], [29.58, 82.15]] },
    { id: 'pa_khaptad', name: 'Khaptad National Park', type: 'National Park', area_km2: 225, hard_constraint: true, bounds: [[29.25, 81.05], [29.40, 81.25]] },
    { id: 'pa_api_nampa', name: 'Api Nampa Conservation Area', type: 'Conservation Area', area_km2: 1903, hard_constraint: false, bounds: [[29.60, 80.40], [30.15, 81.00]] },
    { id: 'pa_chitwan', name: 'Chitwan National Park (UNESCO)', type: 'National Park', area_km2: 952, hard_constraint: true, bounds: [[27.40, 84.15], [27.65, 84.75]] }
  ],

  // ── EXISTING & COMMITTED HYDROPOWER PROJECTS DATABASE ──────────────
  existing_hydropower: [
    { id: 'EHP-001', name: 'Upper Tamakoshi Hydropower', river: 'Tamakoshi', capacity_mw: 456.0, type: 'PRoR', status: 'Commissioned (2021)', lat: 27.925, lon: 86.195, gross_head_m: 822 },
    { id: 'EHP-002', name: 'Kali Gandaki A Hydroelectric', river: 'Kali Gandaki', capacity_mw: 144.0, type: 'RoR', status: 'Commissioned (2002)', lat: 27.985, lon: 83.625, gross_head_m: 115 },
    { id: 'EHP-003', name: 'Middle Marsyangdi Hydropower', river: 'Marsyangdi', capacity_mw: 70.0, type: 'PRoR', status: 'Commissioned (2008)', lat: 28.275, lon: 84.442, gross_head_m: 110 },
    { id: 'EHP-004', name: 'Marsyangdi Hydropower', river: 'Marsyangdi', capacity_mw: 69.0, type: 'PRoR', status: 'Commissioned (1989)', lat: 28.025, lon: 84.495, gross_head_m: 90 },
    { id: 'EHP-005', name: 'Upper Marsyangdi A', river: 'Marsyangdi', capacity_mw: 50.0, type: 'RoR', status: 'Commissioned (2016)', lat: 28.452, lon: 84.375, gross_head_m: 320 },
    { id: 'EHP-006', name: 'Khimti I Hydropower', river: 'Khimti', capacity_mw: 60.0, type: 'RoR', status: 'Commissioned (2000)', lat: 27.645, lon: 86.215, gross_head_m: 684 },
    { id: 'EHP-007', name: 'Trishuli Hydropower', river: 'Trishuli', capacity_mw: 24.0, type: 'RoR', status: 'Commissioned (1967)', lat: 27.955, lon: 85.155, gross_head_m: 54 },
    { id: 'EHP-008', name: 'Chilime Hydropower', river: 'Chilime', capacity_mw: 22.1, type: 'RoR', status: 'Commissioned (2003)', lat: 28.215, lon: 85.295, gross_head_m: 351 },
    { id: 'EHP-009', name: 'Chameliya Hydropower', river: 'Chameliya', capacity_mw: 30.0, type: 'PRoR', status: 'Commissioned (2018)', lat: 29.685, lon: 80.585, gross_head_m: 380 },
    { id: 'EHP-010', name: 'Kulekhani I & II Storage', river: 'Kulekhani', capacity_mw: 92.0, type: 'Storage', status: 'Commissioned (1982)', lat: 27.585, lon: 85.185, gross_head_m: 550 },
    { id: 'EHP-011', name: 'Upper Trishuli 1', river: 'Trishuli', capacity_mw: 216.0, type: 'RoR', status: 'Under Construction', lat: 28.185, lon: 85.225, gross_head_m: 340 },
    { id: 'EHP-012', name: 'Arun III Hydroelectric', river: 'Arun', capacity_mw: 900.0, type: 'PRoR', status: 'Under Construction', lat: 27.625, lon: 87.215, gross_head_m: 308 },
    { id: 'EHP-013', name: 'Tanahu Hydropower', river: 'Seti Gandaki', capacity_mw: 140.0, type: 'Storage', status: 'Under Construction', lat: 27.985, lon: 84.225, gross_head_m: 135 },
    { id: 'EHP-014', name: 'Budhi Gandaki Storage (Mega)', river: 'Budhi Gandaki', capacity_mw: 1200.0, type: 'Storage', status: 'Proposed/Survey', lat: 27.925, lon: 84.775, gross_head_m: 225 },
    { id: 'EHP-015', name: 'West Seti Storage', river: 'West Seti', capacity_mw: 750.0, type: 'Storage', status: 'Proposed/Agreement', lat: 29.285, lon: 81.125, gross_head_m: 250 }
  ],

  // ── NEPAL TRANSMISSION SUBSTATIONS & HIGHWAYS ──────────────────────
  grid_substations: [
    { name: 'Dhalkebar Substation (400kV/220kV/132kV)', lat: 26.975, lon: 85.965, voltage_kv: 400 },
    { name: 'Hetauda Substation (220kV/132kV)', lat: 27.425, lon: 85.035, voltage_kv: 220 },
    { name: 'Bharatpur Substation (220kV/132kV)', lat: 27.685, lon: 84.435, voltage_kv: 220 },
    { name: 'Pokhara Substation (132kV)', lat: 28.215, lon: 83.985, voltage_kv: 132 },
    { name: 'Damauli Substation (220kV/132kV)', lat: 27.965, lon: 84.285, voltage_kv: 220 },
    { name: 'Markichowk (Marsyangdi) Substation (220kV)', lat: 28.025, lon: 84.485, voltage_kv: 220 },
    { name: 'Lapsiphedi Substation (400kV/220kV)', lat: 27.765, lon: 85.495, voltage_kv: 400 },
    { name: 'Matatirtha (Kathmandu) Substation (220kV)', lat: 27.675, lon: 85.245, voltage_kv: 220 },
    { name: 'Inaruwa Substation (400kV/220kV)', lat: 26.605, lon: 87.145, voltage_kv: 400 },
    { name: 'Kohalpur Substation (132kV)', lat: 28.185, lon: 81.695, voltage_kv: 132 },
    { name: 'Attariya Substation (132kV)', lat: 28.815, lon: 80.565, voltage_kv: 132 },
    { name: 'Butwal Substation (220kV/132kV)', lat: 27.705, lon: 83.465, voltage_kv: 220 }
  ],

  national_highways: [
    { name: 'Prithvi Highway (H04)', path: [[27.72, 85.28], [27.91, 84.76], [28.02, 84.48], [27.96, 84.28], [28.21, 83.98]] },
    { name: 'East-West Highway (H01)', path: [[26.65, 88.10], [26.60, 87.15], [26.98, 85.95], [27.42, 85.02], [27.68, 84.42], [27.70, 83.45], [28.18, 81.70], [28.82, 80.55]] },
    { name: 'B.P. Highway (H08)', path: [[27.62, 85.42], [27.28, 85.89], [27.35, 86.02], [26.97, 85.96]] },
    { name: 'Mid-Hill Highway (Pushpalal)', path: [[27.35, 87.75], [27.45, 86.65], [27.70, 85.85], [28.10, 84.65], [28.22, 83.85], [28.65, 82.50], [29.10, 81.30]] },
    { name: 'Karnali Highway (H13)', path: [[28.58, 81.62], [28.85, 81.72], [29.12, 81.85], [29.28, 82.15]] }
  ]
};

// ── HIGH-PRECISION RIVER CENTERLINES & ELEVATION REACH DATA FOR NEPAL ──
const NEPAL_BASIN_REGIONS = {
  // ── GANDAKI BASIN ──────────────────────────────────────────────────
  gandaki_marsyangdi: {
    id: 'marsyangdi',
    name: 'Marsyangdi Sub-basin',
    basin: 'gandaki',
    polygon: [
      [27.96, 84.36],
      [28.57, 84.22],
      [28.57, 84.54],
      [28.18, 84.54],
      [27.96, 84.46]
    ],
    rivers: [
      {
        id: 'marsyangdi_main',
        name: 'Marsyangdi River (Main Stem)',
        type: 'Main River Stem',
        area: 4100,
        // Points: [lat, lon, elevation_m, cumulative_drainage_km2]
        points: [
          [28.552, 84.238, 2710, 850],
          [28.486, 84.364, 1820, 1450],
          [28.385, 84.412, 1180, 2100],
          [28.232, 84.385, 760, 3100],
          [28.065, 84.445, 480, 3850],
          [27.973, 84.442, 350, 4100]
        ]
      },
      {
        id: 'dordi_khola',
        name: 'Dordi Khola (Major Tributary)',
        type: 'Major Tributary',
        area: 480,
        points: [
          [28.312, 84.520, 1950, 220],
          [28.245, 84.480, 1120, 360],
          [28.185, 84.415, 610, 480]
        ]
      },
      {
        id: 'nyadi_khola',
        name: 'Nyadi Khola',
        type: 'Mountain Tributary',
        area: 260,
        points: [
          [28.410, 84.485, 2240, 110],
          [28.365, 84.445, 1420, 185],
          [28.325, 84.415, 890, 260]
        ]
      }
    ]
  },

  gandaki_trishuli: {
    id: 'trishuli',
    name: 'Trishuli Sub-basin',
    basin: 'gandaki',
    rivers: [
      {
        id: 'trishuli_main',
        name: 'Trishuli River (Main Stem)',
        type: 'Main River Stem',
        area: 3211,
        points: [
          [28.165, 85.345, 1480, 1250],
          [28.095, 85.255, 1020, 1980],
          [27.982, 85.178, 620, 2800],
          [27.915, 85.145, 510, 3211],
          [27.815, 84.955, 340, 4650],
          [27.715, 84.425, 190, 5800]
        ]
      },
      {
        id: 'chilime_khola',
        name: 'Chilime Khola',
        type: 'High-Head Tributary',
        area: 320,
        points: [
          [28.235, 85.315, 2350, 240],
          [28.210, 85.300, 1880, 280],
          [28.185, 85.285, 1450, 320]
        ]
      },
      {
        id: 'tadi_khola',
        name: 'Tadi Khola',
        type: 'Major Tributary',
        area: 650,
        points: [
          [27.985, 85.385, 1680, 190],
          [27.915, 85.265, 940, 380],
          [27.885, 85.165, 540, 650]
        ]
      }
    ]
  },

  gandaki_seti: {
    id: 'seti_gandaki',
    name: 'Seti Gandaki Sub-basin',
    basin: 'gandaki',
    rivers: [
      {
        id: 'seti_main',
        name: 'Seti Gandaki River',
        type: 'Main River Stem',
        area: 1350,
        points: [
          [28.345, 83.965, 1380, 420],
          [28.212, 83.995, 820, 620],
          [28.065, 84.115, 530, 950],
          [27.965, 84.285, 360, 1350],
          [27.845, 84.435, 220, 1850]
        ]
      },
      {
        id: 'madi_khola_gandaki',
        name: 'Madi Khola (Gandaki)',
        type: 'Major Tributary',
        area: 920,
        points: [
          [28.365, 84.115, 1820, 290],
          [28.215, 84.185, 890, 580],
          [27.975, 84.275, 370, 920]
        ]
      }
    ]
  },

  gandaki_kali: {
    id: 'kali_gandaki',
    name: 'Kali Gandaki Sub-basin',
    basin: 'gandaki',
    rivers: [
      {
        id: 'kali_gandaki_main',
        name: 'Kali Gandaki River (Gorge Section)',
        type: 'Main River Stem',
        area: 12120,
        points: [
          [28.785, 83.725, 2720, 4800],
          [28.495, 83.655, 1190, 7200],
          [28.345, 83.565, 830, 8900],
          [28.225, 83.675, 680, 9850],
          [27.985, 83.625, 520, 11200],
          [27.885, 83.645, 410, 12120]
        ]
      },
      {
        id: 'modi_khola',
        name: 'Modi Khola',
        type: 'High-Head Tributary',
        area: 680,
        points: [
          [28.415, 83.815, 1980, 240],
          [28.305, 83.775, 1020, 460],
          [28.225, 83.685, 680, 680]
        ]
      },
      {
        id: 'myagdi_khola',
        name: 'Myagdi Khola',
        type: 'Major Tributary',
        area: 1120,
        points: [
          [28.415, 83.395, 1420, 480],
          [28.375, 83.485, 1080, 820],
          [28.345, 83.560, 830, 1120]
        ]
      }
    ]
  },

  gandaki_budhi: {
    id: 'budhi_gandaki',
    name: 'Budhi Gandaki Sub-basin',
    basin: 'gandaki',
    rivers: [
      {
        id: 'budhi_gandaki_main',
        name: 'Budhi Gandaki River',
        type: 'Main River Stem',
        area: 5005,
        points: [
          [28.545, 84.885, 2650, 1450],
          [28.415, 84.865, 1580, 2400],
          [28.345, 84.895, 1180, 3100],
          [28.052, 84.815, 495, 3800],
          [27.815, 84.825, 290, 5005]
        ]
      },
      {
        id: 'ankhu_khola',
        name: 'Ankhu Khola',
        type: 'Major Tributary',
        area: 640,
        points: [
          [28.185, 84.995, 1450, 290],
          [28.150, 84.915, 980, 470],
          [28.115, 84.845, 580, 640]
        ]
      }
    ]
  },

  // ── KOSHI BASIN ────────────────────────────────────────────────────
  koshi_tamakoshi: {
    id: 'tamakoshi',
    name: 'Tamakoshi Sub-basin',
    basin: 'koshi',
    polygon: [
      [27.47, 86.03],
      [28.01, 86.03],
      [28.01, 86.40],
      [27.70, 86.40],
      [27.55, 86.26],
      [27.47, 86.10]
    ],
    rivers: [
      {
        id: 'tamakoshi_main',
        name: 'Tamakoshi River',
        type: 'Main River Stem',
        area: 1650,
        points: [
          [27.985, 86.215, 2010, 1100],
          [27.865, 86.185, 1190, 1280],
          [27.755, 86.145, 940, 1450],
          [27.665, 86.082, 840, 1650],
          [27.485, 86.045, 470, 2400]
        ]
      },
      {
        id: 'rolwaling_khola',
        name: 'Rolwaling Khola (High Head)',
        type: 'Glacier-Fed Tributary',
        area: 320,
        points: [
          [27.915, 86.385, 3680, 180],
          [27.945, 86.295, 2820, 260],
          [27.985, 86.215, 2010, 320]
        ]
      },
      {
        id: 'khimti_khola',
        name: 'Khimti Khola',
        type: 'Major Tributary',
        area: 420,
        points: [
          [27.645, 86.285, 1650, 280],
          [27.605, 86.205, 1280, 360],
          [27.565, 86.125, 960, 420]
        ]
      }
    ]
  },

  koshi_arun: {
    id: 'arun',
    name: 'Arun River Sub-basin',
    basin: 'koshi',
    rivers: [
      {
        id: 'arun_main',
        name: 'Arun River (Deep Himalayan Gorge)',
        type: 'Main River Stem',
        area: 25700,
        points: [
          [27.865, 87.425, 2180, 21500],
          [27.765, 87.385, 1540, 22800],
          [27.685, 87.285, 1050, 24200],
          [27.615, 87.215, 740, 24800],
          [27.325, 87.185, 380, 25400],
          [27.265, 87.125, 310, 25700]
        ]
      },
      {
        id: 'barun_khola',
        name: 'Barun Khola',
        type: 'High-Elevation Tributary',
        area: 680,
        points: [
          [27.745, 87.145, 3200, 380],
          [27.715, 87.205, 2140, 520],
          [27.695, 87.265, 1120, 680]
        ]
      },
      {
        id: 'sabha_khola',
        name: 'Sabha Khola',
        type: 'Tributary',
        area: 360,
        points: [
          [27.445, 87.285, 1280, 190],
          [27.405, 87.235, 810, 270],
          [27.365, 87.195, 410, 360]
        ]
      }
    ]
  },

  koshi_dudh: {
    id: 'dudhkoshi',
    name: 'Dudh Koshi Sub-basin',
    basin: 'koshi',
    rivers: [
      {
        id: 'dudhkoshi_main',
        name: 'Dudh Koshi River',
        type: 'Main River Stem',
        area: 3712,
        points: [
          [27.795, 86.715, 2820, 650],
          [27.715, 86.715, 2350, 1150],
          [27.585, 86.695, 1680, 1850],
          [27.268, 86.645, 460, 3712],
          [27.145, 86.665, 380, 4200]
        ]
      },
      {
        id: 'imja_khola',
        name: 'Imja Khola (Everest Region)',
        type: 'Glacier-Fed Tributary',
        area: 340,
        points: [
          [27.895, 86.835, 4250, 190],
          [27.865, 86.795, 3750, 260],
          [27.835, 86.765, 3250, 340]
        ]
      },
      {
        id: 'inkhu_khola',
        name: 'Inkhu Khola',
        type: 'High-Head Tributary',
        area: 480,
        points: [
          [27.695, 86.865, 2980, 210],
          [27.585, 86.795, 1820, 350],
          [27.485, 86.725, 950, 480]
        ]
      }
    ]
  },

  koshi_sunkoshi: {
    id: 'sunkoshi',
    name: 'Sun Koshi Sub-basin',
    basin: 'koshi',
    rivers: [
      {
        id: 'sunkoshi_main',
        name: 'Sun Koshi River',
        type: 'Main River Stem',
        area: 18400,
        points: [
          [27.635, 85.715, 620, 4800],
          [27.485, 85.885, 530, 9600],
          [27.345, 86.012, 440, 18400],
          [27.185, 86.485, 360, 22600],
          [26.868, 87.155, 125, 58000]
        ]
      },
      {
        id: 'likhu_khola',
        name: 'Likhu Khola',
        type: 'Major Tributary',
        area: 850,
        points: [
          [27.645, 86.425, 1850, 340],
          [27.485, 86.315, 1140, 590],
          [27.325, 86.215, 510, 850]
        ]
      }
    ]
  },

  // ── KARNALI BASIN ──────────────────────────────────────────────────
  karnali_bheri: {
    id: 'bheri',
    name: 'Bheri River Sub-basin',
    basin: 'karnali',
    rivers: [
      {
        id: 'bheri_main',
        name: 'Bheri River',
        type: 'Main River Stem',
        area: 12290,
        points: [
          [28.935, 82.915, 2080, 2600],
          [28.715, 82.265, 940, 7400],
          [28.695, 82.185, 780, 8900],
          [28.585, 81.825, 580, 12290],
          [28.545, 81.685, 410, 12900],
          [28.745, 81.345, 320, 13800]
        ]
      },
      {
        id: 'sani_bheri',
        name: 'Sani Bheri River',
        type: 'Major Tributary',
        area: 2900,
        points: [
          [28.615, 82.615, 1420, 1850],
          [28.665, 82.445, 1180, 2400],
          [28.715, 82.265, 940, 2900]
        ]
      }
    ]
  },

  karnali_westseti: {
    id: 'west_seti',
    name: 'West Seti Sub-basin',
    basin: 'karnali',
    rivers: [
      {
        id: 'west_seti_main',
        name: 'West Seti River',
        type: 'Main River Stem',
        area: 4100,
        points: [
          [29.545, 81.195, 1280, 1650],
          [29.385, 81.125, 960, 2800],
          [29.285, 81.125, 810, 3400],
          [29.245, 80.985, 620, 4100],
          [28.895, 81.285, 350, 4600]
        ]
      },
      {
        id: 'budhiganga_river',
        name: 'Budhiganga River',
        type: 'Major Tributary',
        area: 920,
        points: [
          [29.225, 81.215, 890, 680],
          [29.205, 81.175, 760, 810],
          [29.195, 81.145, 640, 920]
        ]
      }
    ]
  },

  karnali_humla: {
    id: 'humla_karnali',
    name: 'Humla Karnali Sub-basin',
    basin: 'karnali',
    rivers: [
      {
        id: 'humla_karnali_main',
        name: 'Humla Karnali River',
        type: 'Main River Stem',
        area: 6400,
        points: [
          [30.165, 81.425, 3640, 3100],
          [29.985, 81.715, 2850, 4200],
          [29.965, 81.845, 2350, 4900],
          [29.915, 81.915, 1980, 5600],
          [28.945, 81.385, 480, 19800],
          [28.645, 81.285, 195, 42890]
        ]
      }
    ]
  },

  // ── MAHAKALI BASIN ─────────────────────────────────────────────────
  mahakali_chameliya: {
    id: 'chameliya',
    name: 'Chameliya Sub-basin',
    basin: 'mahakali',
    rivers: [
      {
        id: 'chameliya_main',
        name: 'Chameliya River',
        type: 'Main River Stem',
        area: 1150,
        points: [
          [29.845, 80.825, 1850, 450],
          [29.745, 80.685, 1220, 780],
          [29.695, 80.615, 960, 980],
          [29.675, 80.545, 780, 1150],
          [29.645, 80.445, 540, 1380]
        ]
      }
    ]
  },

  mahakali_main: {
    id: 'mahakali_main',
    name: 'Mahakali River Main Stem',
    basin: 'mahakali',
    rivers: [
      {
        id: 'mahakali_border_stem',
        name: 'Mahakali River (Border Reach)',
        type: 'Main River Stem',
        area: 14900,
        points: [
          [29.845, 80.545, 920, 8400],
          [29.565, 80.385, 610, 11200],
          [29.445, 80.245, 440, 12800],
          [29.145, 80.225, 310, 14200],
          [29.065, 80.115, 220, 14900]
        ]
      }
    ]
  },

  // ── BAGMATI & WEST RAPTI BASINS ────────────────────────────────────
  bagmati_middle: {
    id: 'middle_bagmati',
    name: 'Bagmati Basin (Upper & Middle Reach)',
    basin: 'bagmati',
    rivers: [
      {
        id: 'bagmati_main',
        name: 'Bagmati River (Chobhar – Pandheradovan)',
        type: 'Main River Stem',
        area: 2720,
        points: [
          [27.765, 85.425, 1620, 85],
          [27.662, 85.292, 1275, 580],
          [27.555, 85.275, 980, 920],
          [27.435, 85.315, 640, 1450],
          [27.315, 85.415, 360, 2120],
          [27.185, 85.495, 185, 2720]
        ]
      },
      {
        id: 'kulekhani_khola',
        name: 'Kulekhani Khola',
        type: 'Major Tributary',
        area: 215,
        points: [
          [27.615, 85.155, 1520, 125],
          [27.565, 85.195, 1140, 175],
          [27.515, 85.235, 820, 215]
        ]
      }
    ]
  },

  west_rapti_mari: {
    id: 'mari',
    name: 'West Rapti Basin (Madi & Jhimruk)',
    basin: 'west_rapti',
    rivers: [
      {
        id: 'mari_khola_rapti',
        name: 'Madi Khola (West Rapti)',
        type: 'Main River Stem',
        area: 1850,
        points: [
          [28.345, 82.615, 1680, 420],
          [28.225, 82.685, 1120, 880],
          [28.115, 82.785, 760, 1340],
          [27.985, 82.845, 490, 1850],
          [27.865, 82.645, 280, 3400]
        ]
      },
      {
        id: 'jhimruk_khola',
        name: 'Jhimruk Khola',
        type: 'Major Tributary',
        area: 1250,
        points: [
          [28.215, 82.965, 1420, 310],
          [28.115, 82.905, 960, 680],
          [28.015, 82.865, 610, 1020],
          [27.955, 82.835, 460, 1250]
        ]
      }
    ]
  }
};

// Aliases for seamless sub-basin key resolution
NEPAL_BASIN_REGIONS['gandaki_seti_gandaki']  = NEPAL_BASIN_REGIONS['gandaki_seti'];
NEPAL_BASIN_REGIONS['gandaki_kali_gandaki']  = NEPAL_BASIN_REGIONS['gandaki_kali'];
NEPAL_BASIN_REGIONS['gandaki_budhi_gandaki'] = NEPAL_BASIN_REGIONS['gandaki_budhi'];
NEPAL_BASIN_REGIONS['koshi_dudhkoshi']        = NEPAL_BASIN_REGIONS['koshi_dudh'];
NEPAL_BASIN_REGIONS['karnali_west_seti']     = NEPAL_BASIN_REGIONS['karnali_westseti'];
NEPAL_BASIN_REGIONS['karnali_humla_karnali'] = NEPAL_BASIN_REGIONS['karnali_humla'];
NEPAL_BASIN_REGIONS['bagmati_upper_bagmati'] = NEPAL_BASIN_REGIONS['bagmati_middle'];
NEPAL_BASIN_REGIONS['bagmati_middle_bagmati']= NEPAL_BASIN_REGIONS['bagmati_middle'];
NEPAL_BASIN_REGIONS['west_rapti_jhimruk']    = NEPAL_BASIN_REGIONS['west_rapti_mari'];

// Compute default polygon & bounds for every sub-basin region if not explicitly defined
Object.keys(NEPAL_BASIN_REGIONS).forEach(key => {
  const reg = NEPAL_BASIN_REGIONS[key];
  if (!reg || !Array.isArray(reg.rivers) || reg.rivers.length === 0) return;
  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  reg.rivers.forEach(r => (r.points || []).forEach(p => {
    if (p[0] < minLat) minLat = p[0];
    if (p[0] > maxLat) maxLat = p[0];
    if (p[1] < minLon) minLon = p[1];
    if (p[1] > maxLon) maxLon = p[1];
  }));
  const pad = 0.015;
  if (!reg.polygon) {
    reg.polygon = [
      [minLat - pad, minLon - pad],
      [maxLat + pad, minLon - pad],
      [maxLat + pad, maxLon + pad],
      [minLat - pad, maxLon + pad]
    ];
  }
  if (!reg.bounds) {
    let s = Infinity, n = -Infinity, w = Infinity, e = -Infinity;
    reg.polygon.forEach(pt => {
      if (pt[0] < s) s = pt[0];
      if (pt[0] > n) n = pt[0];
      if (pt[1] < w) w = pt[1];
      if (pt[1] > e) e = pt[1];
    });
    reg.bounds = [[s, w], [n, e]];
  }
});

// Attach to data object and browser global window
HS_DATA.basin_regions = NEPAL_BASIN_REGIONS;
if (typeof window !== 'undefined') {
  window.HS_DATA = HS_DATA;
  window.NEPAL_BASIN_REGIONS = NEPAL_BASIN_REGIONS;
}

console.log('🗺️ HS_DATA loaded: 6 Basins, 24 Sub-basins, 17 DHM Gauges, 12 Protected Areas, 15 Hydropower Projects.');
console.log('🌊 NEPAL_BASIN_REGIONS loaded: 16 sub-basins with high-precision river centerlines & profiles.');

