/**
 * ====================================================================
 * WECS Nepal HYDEST HydroSite Module — Computational & GIS Engine
 * File: hydrosite-engine.js
 * Comprehensive analysis engine for DEM preprocessing, hydrological transfer,
 * candidate site layout, spatial proximity, geohazards, cryosphere, and MCDA.
 * ====================================================================
 */

'use strict';

const HS_ENGINE = {

  // ── 1. DEM DATA & TERRAIN ENGINE ───────────────────────────────────
  dem: {
    sources: {
      copernicus: { name: 'Copernicus 30m Global DEM (GLO-30)', resolution_m: 30, vertical_datum: 'EGM2008', horizontal_crs: 'EPSG:4326 (WGS84)', reliability: 'High (Himalayan Optimized)' },
      srtm:       { name: 'SRTM / NASADEM 30m', resolution_m: 30, vertical_datum: 'EGM96', horizontal_crs: 'EPSG:4326 (WGS84)', reliability: 'Standard' },
      alos:       { name: 'ALOS AW3D30 (JAXA)', resolution_m: 30, vertical_datum: 'EGM96', horizontal_crs: 'EPSG:4326 (WGS84)', reliability: 'High' },
      opentopo:   { name: 'OpenTopoMap Terrain Contours', resolution_m: 20, vertical_datum: 'EGM96', horizontal_crs: 'EPSG:3857 (Web Mercator)', reliability: 'Standard' }
    },

    /** Compute terrain slope categories from gradient */
    classifySlope: (slopePct) => {
      if (slopePct <= 5) return { category: '0–5% (Flat/Valley Bottom)', code: 'S1', suitability: 'Low Head / Powerhouse Suitability' };
      if (slopePct <= 10) return { category: '5–10% (Gentle Slope)', code: 'S2', suitability: 'Canal / Powerhouse Suitability' };
      if (slopePct <= 20) return { category: '10–20% (Moderate Slope)', code: 'S3', suitability: 'Medium Gradient' };
      if (slopePct <= 35) return { category: '20–35% (Steep Mountain)', code: 'S4', suitability: 'High Head Concentration' };
      return { category: '> 35% (Very Steep Gorge)', code: 'S5', suitability: 'Extreme Gradient / Landslide Hazard' };
    }
  },

  // ── 2. HYDROLOGY TRANSFER & FLOW DURATION ENGINE ──────────────────
  hydrology: {
    /** Find nearest DHM hydrological gauge station to a given lat/lon */
    findNearestGauge: (lat, lon, basinName) => {
      let best = null;
      let minDistance = Infinity;

      HS_DATA.dhm_stations.forEach(st => {
        const dist = HS_ENGINE.spatial.haversineKm(lat, lon, st.lat, st.lon);
        if (dist < minDistance) {
          minDistance = dist;
          best = { ...st, distance_km: parseFloat(dist.toFixed(1)) };
        }
      });

      const isHighUncertainty = minDistance > 60;
      return {
        gauge: best,
        distance_km: best ? best.distance_km : null,
        uncertainty: isHighUncertainty ? 'High (Gauge > 60 km)' : minDistance > 25 ? 'Moderate (Gauge 25–60 km)' : 'Low (Nearby DHM Station)',
        warning: isHighUncertainty ? '⚠️ Nearest DHM hydrological gauge is over 60 km away. Estimated flows require regionalization adjustment.' : null
      };
    },

    /** Regionalize / transfer flow from DHM gauge station using drainage area scaling Q = Q_g * (A/A_g)^0.95 */
    estimateDischarge: (targetAreaKm2, gaugeStation) => {
      if (!gaugeStation || !gaugeStation.area_km2 || !gaugeStation.mean_flow) {
        // Fallback: Specific runoff estimate for Nepal Middle Hills / Himalayas (≈ 0.040 m3/s/km2)
        const estMean = targetAreaKm2 * 0.042;
        return {
          mean_q: estMean,
          q85: estMean * 0.18,
          q75: estMean * 0.28,
          q50: estMean * 0.42,
          q30: estMean * 0.85,
          q10: estMean * 2.10,
          method: 'WECS Regional Empirical Runoff Coefficient (Ungauged Fallback)',
          confidence: 'Low / Preliminary'
        };
      }

      const areaRatio = targetAreaKm2 / gaugeStation.area_km2;
      const scaleExponent = 0.95; // Standard Nepal hydrological scaling exponent
      const scaleFactor = Math.pow(areaRatio, scaleExponent);

      const meanQ = gaugeStation.mean_flow * scaleFactor;
      const q85 = gaugeStation.q85 * scaleFactor;
      const q75 = (gaugeStation.q85 * 1.35) * scaleFactor;
      const q50 = gaugeStation.q50 * scaleFactor;
      const q30 = (gaugeStation.q50 * 1.85) * scaleFactor;
      const q10 = (gaugeStation.q50 * 3.40) * scaleFactor;

      return {
        mean_q: parseFloat(meanQ.toFixed(2)),
        q85: parseFloat(q85.toFixed(2)),
        q75: parseFloat(q75.toFixed(2)),
        q50: parseFloat(q50.toFixed(2)),
        q30: parseFloat(q30.toFixed(2)),
        q10: parseFloat(q10.toFixed(2)),
        method: `DHM Station #${gaugeStation.id} (${gaugeStation.name}) Area-Scaling Transfer`,
        confidence: gaugeStation.distance_km < 35 ? 'High (Nearby Observed DHM Record)' : 'Moderate'
      };
    },

    /** Generate 10-point Flow Duration Curve */
    buildFDC: (qObj) => {
      return [
        { P: 10, Q: qObj.q10, use: 'Flood & Peak Monsoon Flow' },
        { P: 20, Q: parseFloat((qObj.q10 * 0.82).toFixed(2)), use: 'Late Monsoon High Flow' },
        { P: 30, Q: qObj.q30, use: 'Post-Monsoon Flow' },
        { P: 40, Q: parseFloat((qObj.q30 * 0.84).toFixed(2)), use: 'October Shoulder Flow' },
        { P: 50, Q: qObj.q50, use: 'Median Annual Flow (Q50)' },
        { P: 60, Q: parseFloat((qObj.q50 * 0.85).toFixed(2)), use: 'Pre-Winter Transition' },
        { P: 75, Q: qObj.q75, use: 'Design Flow for Peaking RoR (Q75)' },
        { P: 85, Q: qObj.q85, use: 'Standard Run-of-River Design Flow (Q85)' },
        { P: 90, Q: parseFloat((qObj.q85 * 0.88).toFixed(2)), use: 'Environmental / Minimum Baseflow' },
        { P: 95, Q: parseFloat((qObj.q85 * 0.76).toFixed(2)), use: 'Dry Season Drought Minimum' }
      ];
    },

    /** Seasonal hydrology breakdown */
    getSeasonalBreakdown: (meanQ) => {
      return {
        pre_monsoon:  { months: 'March – May',        flow_m3s: parseFloat((meanQ * 0.35).toFixed(2)), pct_annual: 9 },
        monsoon:      { months: 'June – September',   flow_m3s: parseFloat((meanQ * 2.35).toFixed(2)), pct_annual: 78 },
        post_monsoon: { months: 'October – November', flow_m3s: parseFloat((meanQ * 0.72).toFixed(2)), pct_annual: 9 },
        winter:       { months: 'December – February',flow_m3s: parseFloat((meanQ * 0.22).toFixed(2)), pct_annual: 4 }
      };
    }
  },

  // ── 3. SPATIAL PROXIMITY & INFRASTRUCTURE ENGINE ──────────────────
  spatial: {
    haversineKm: (lat1, lon1, lat2, lon2) => {
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    },

    /** Ray-casting point-in-polygon check for ring of [lat, lon] pairs */
    pointInPolygon: (lat, lon, ring) => {
      if (!ring || ring.length < 3) return false;
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const yi = ring[i][0], xi = ring[i][1];
        const yj = ring[j][0], xj = ring[j][1];
        const intersect = ((yi > lat) !== (yj > lat)) &&
          (lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    },

    pointInAnyPolygon: (lat, lon, polygons) => {
      if (!polygons || polygons.length === 0) return true;
      return polygons.some(ring => HS_ENGINE.spatial.pointInPolygon(lat, lon, ring));
    },

    /** Liang-Barsky parametric clipping of [p1, p2] against {south, west, north, east}. Returns [t0, t1] or null. */
    clipSegmentToBounds: (p1, p2, bounds) => {
      let t0 = 0, t1 = 1;
      const dLat = p2[0] - p1[0];
      const dLon = p2[1] - p1[1];
      const checks = [
        [-dLat, p1[0] - bounds.south],
        [ dLat, bounds.north - p1[0]],
        [-dLon, p1[1] - bounds.west],
        [ dLon, bounds.east - p1[1]]
      ];
      for (const [p, q] of checks) {
        if (Math.abs(p) < 1e-12) {
          if (q < 0) return null;
        } else {
          const r = q / p;
          if (p < 0) {
            if (r > t1) return null;
            if (r > t0) t0 = r;
          } else {
            if (r < t0) return null;
            if (r < t1) t1 = r;
          }
        }
      }
      return t0 <= t1 ? [t0, t1] : null;
    },

    /**
     * Extract contiguous clipped & densified river reaches inside an AOI filter.
     * Interpolates elevation and drainage area smoothly along segments crossing the AOI.
     */
    clipAndDensifyRiverToAOI: (points, aoiFilter, stepKm = 1.8) => {
      if (!points || points.length < 2 || !aoiFilter || !aoiFilter.bounds) return [];
      const reaches = [];
      let current = [];

      const interpPt = (a, b, t) => [
        parseFloat((a[0] + (b[0] - a[0]) * t).toFixed(5)),
        parseFloat((a[1] + (b[1] - a[1]) * t).toFixed(5)),
        Math.round(a[2] + (b[2] - a[2]) * t),
        Math.round((a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t)
      ];

      const inAoi = (pt) => {
        const b = aoiFilter.bounds;
        if (pt[0] < b.south - 1e-6 || pt[0] > b.north + 1e-6 || pt[1] < b.west - 1e-6 || pt[1] > b.east + 1e-6) {
          return false;
        }
        return !aoiFilter.isPolygon || HS_ENGINE.spatial.pointInAnyPolygon(pt[0], pt[1], aoiFilter.polygons);
      };

      const pushPt = (pt) => {
        const last = current[current.length - 1];
        if (!last || HS_ENGINE.spatial.haversineKm(last[0], last[1], pt[0], pt[1]) > 0.05) {
          current.push(pt);
        }
      };

      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const clipped = HS_ENGINE.spatial.clipSegmentToBounds(p1, p2, aoiFilter.bounds);
        if (!clipped) {
          if (current.length >= 2) reaches.push(current);
          current = [];
          continue;
        }

        const [t0, t1] = clipped;
        // Preserve exact original vertices when the entire segment lies inside the AOI
        if (t0 === 0 && t1 === 1 && inAoi(p1) && inAoi(p2)) {
          pushPt(p1);
          pushPt(p2);
          continue;
        }

        const startPt = interpPt(p1, p2, t0);
        const endPt = interpPt(p1, p2, t1);
        const segKm = HS_ENGINE.spatial.haversineKm(startPt[0], startPt[1], endPt[0], endPt[1]);
        const steps = aoiFilter.isPolygon ? Math.max(4, Math.ceil(segKm / stepKm)) : 1;

        for (let s = 0; s <= steps; s++) {
          const t = t0 + (t1 - t0) * (s / steps);
          const pt = t === 0 ? p1 : t === 1 ? p2 : interpPt(p1, p2, t);
          if (inAoi(pt)) {
            pushPt(pt);
          } else {
            if (current.length >= 2) reaches.push(current);
            current = [];
          }
        }
        if (t1 < 0.999 && current.length >= 2) {
          reaches.push(current);
          current = [];
        }
      }
      if (current.length >= 2) reaches.push(current);
      return reaches;
    },

    /** Project [lat, lon] onto closest point along polyline segment [pA, pB] with interpolated elev */
    nearestPointOnSegment: (lat, lon, pA, pB) => {
      const dx = pB[1] - pA[1];
      const dy = pB[0] - pA[0];
      const lenSq = dx * dx + dy * dy;
      let t = lenSq > 1e-12 ? ((lon - pA[1]) * dx + (lat - pA[0]) * dy) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));
      const pLat = pA[0] + t * dy;
      const pLon = pA[1] + t * dx;
      const pElev = Math.round(pA[2] + t * (pB[2] - pA[2]));
      const distKm = HS_ENGINE.spatial.haversineKm(lat, lon, pLat, pLon);
      return { lat: parseFloat(pLat.toFixed(5)), lon: parseFloat(pLon.toFixed(5)), elev: pElev, distKm };
    },

    /** Calculate infrastructure distance metrics for a site */
    analyzeInfrastructure: (lat, lon) => {
      // 1. Distance to nearest Substation
      let nearestSub = HS_DATA.grid_substations[0];
      let minSubDist = Infinity;
      HS_DATA.grid_substations.forEach(sub => {
        const d = HS_ENGINE.spatial.haversineKm(lat, lon, sub.lat, sub.lon);
        if (d < minSubDist) {
          minSubDist = d;
          nearestSub = sub;
        }
      });

      // 2. Distance to nearest National Highway corridor
      let minHwyDist = Infinity;
      let nearestHwy = HS_DATA.national_highways[0];
      HS_DATA.national_highways.forEach(hwy => {
        hwy.path.forEach(pt => {
          const d = HS_ENGINE.spatial.haversineKm(lat, lon, pt[0], pt[1]);
          if (d < minHwyDist) {
            minHwyDist = d;
            nearestHwy = hwy;
          }
        });
      });

      // 3. Distance to existing hydropower plant
      let nearestEHP = HS_DATA.existing_hydropower[0];
      let minEHPDist = Infinity;
      HS_DATA.existing_hydropower.forEach(ehp => {
        const d = HS_ENGINE.spatial.haversineKm(lat, lon, ehp.lat, ehp.lon);
        if (d < minEHPDist) {
          minEHPDist = d;
          nearestEHP = ehp;
        }
      });

      return {
        substation: {
          name: nearestSub.name,
          distance_km: parseFloat(minSubDist.toFixed(1)),
          voltage_kv: nearestSub.voltage_kv,
          status: minSubDist <= 15 ? 'Near Grid Node (<15 km)' : minSubDist <= 40 ? 'Moderate Grid Extension (15–40 km)' : 'Far Grid (>40 km)'
        },
        highway: {
          name: nearestHwy.name,
          distance_km: parseFloat(minHwyDist.toFixed(1)),
          status: minHwyDist <= 10 ? 'Direct Highway Access (<10 km)' : minHwyDist <= 25 ? 'Feeder Road Required (10–25 km)' : 'Remote Mountain Access (>25 km)'
        },
        existing_project: {
          name: nearestEHP.name,
          capacity_mw: nearestEHP.capacity_mw,
          distance_km: parseFloat(minEHPDist.toFixed(1)),
          is_conflict_risk: minEHPDist < 4.0
        }
      };
    },

    /** Audit environmental constraints & protected area overlap */
    auditEnvironmentalConstraints: (lat, lon, bounds) => {
      let isInsideHard = false;
      let isInsideSoft = false;
      let nearestPA = null;
      let minPADist = Infinity;

      HS_DATA.protected_areas.forEach(pa => {
        const b = pa.bounds;
        const inside = (lat >= b[0][0] && lat <= b[1][0] && lon >= b[0][1] && lon <= b[1][1]);
        const centerLat = (b[0][0] + b[1][0]) / 2;
        const centerLon = (b[0][1] + b[1][1]) / 2;
        const dist = HS_ENGINE.spatial.haversineKm(lat, lon, centerLat, centerLon);

        if (dist < minPADist) {
          minPADist = dist;
          nearestPA = pa;
        }

        if (inside) {
          if (pa.hard_constraint) isInsideHard = true;
          else isInsideSoft = true;
        }
      });

      let constraintLevel = 'INFORMATIONAL (Outside Protected Areas)';
      let scoreDeduction = 0;

      if (isInsideHard) {
        constraintLevel = 'HARD CONSTRAINT (Inside National Park / UNESCO Heritage Area)';
        scoreDeduction = 45;
      } else if (isInsideSoft) {
        constraintLevel = 'SOFT CONSTRAINT (Inside Conservation Area — EIA & Permitting Required)';
        scoreDeduction = 15;
      } else if (minPADist < 10) {
        constraintLevel = 'BUFFER ZONE (< 10 km from Protected Boundary)';
        scoreDeduction = 5;
      }

      return {
        constraint_level: constraintLevel,
        is_hard_constraint: isInsideHard,
        is_soft_constraint: isInsideSoft,
        nearest_pa: nearestPA ? `${nearestPA.name} (${parseFloat(minPADist.toFixed(1))} km)` : 'None nearby',
        score_deduction: scoreDeduction
      };
    },

    /** Screen cryosphere & glacier presence in catchment */
    auditCryosphere: (intakeElev, basinGlacierPct) => {
      const isGlacierFed = intakeElev >= 2800 && basinGlacierPct > 5.0;
      const isSnowInfluenced = intakeElev >= 1800;

      let regime = 'Rain-Dominated Basin';
      let summerMeltContribution = 'Minimal (< 5%)';

      if (isGlacierFed) {
        regime = 'Glacier & Snow-Fed Basin (Himalayan Cryosphere)';
        summerMeltContribution = 'Significant Glacier Melt Support in Spring/Summer';
      } else if (isSnowInfluenced) {
        regime = 'Snow-Influenced Mountain Catchment';
        summerMeltContribution = 'Spring Snowmelt Support (April–June)';
      }

      return {
        regime: regime,
        glacier_pct: basinGlacierPct || 0,
        melt_contribution: summerMeltContribution,
        glof_hazard_screening: isGlacierFed ? 'Potential GLOF Vulnerability (Glacial Lake Outburst Screening Recommended)' : 'Low GLOF Hazard'
      };
    },

    /** Screen preliminary geohazards and terrain risk */
    auditGeohazards: (slopePct, intakeElev) => {
      let riskLevel = 'LOW';
      let score = 85;
      let notes = [];

      if (slopePct > 35) {
        riskLevel = 'VERY HIGH';
        score = 35;
        notes.push('Very steep gorge slope (>35%): High landslide & rockfall susceptibility');
      } else if (slopePct > 20) {
        riskLevel = 'HIGH';
        score = 55;
        notes.push('Steep valley flank (20–35%): Debris flow and slope instability risk');
      } else if (slopePct > 10) {
        riskLevel = 'MODERATE';
        score = 75;
        notes.push('Moderate slope (10–20%): Standard slope stabilization needed');
      } else {
        notes.push('Gentle slope (0–10%): Favorable valley geometry');
      }

      if (intakeElev > 3000) {
        notes.push('High altitude terrain: Freeze-thaw weathering and avalanche vulnerability');
      }

      return {
        risk_level: riskLevel,
        geohazard_score: score,
        notes: notes
      };
    }
  },

  // ── 4. MULTI-CRITERIA DECISION ANALYSIS (MCDA) ENGINE ──────────────
  mcda: {
    default_weights: {
      power: 0.25,        // Capacity (MW) & Energy
      hydrology: 0.20,    // Flow reliability & FDC
      head: 0.15,         // Gross head concentration
      accessibility: 0.10,// Distance to highway
      transmission: 0.10, // Distance to substation
      environment: 0.10,  // Protected area buffer
      geohazard: 0.05,    // Landslide & terrain safety
      settlement: 0.05    // Minimal settlement displacement
    },

    scenarios: {
      balanced: { name: 'Balanced (Standard WECS / DHM)', weights: { power: 0.25, hydrology: 0.20, head: 0.15, accessibility: 0.10, transmission: 0.10, environment: 0.10, geohazard: 0.05, settlement: 0.05 } },
      max_power: { name: 'Maximum Power & Energy', weights: { power: 0.40, hydrology: 0.25, head: 0.20, accessibility: 0.05, transmission: 0.05, environment: 0.02, geohazard: 0.02, settlement: 0.01 } },
      low_environment: { name: 'Low Environmental Impact', weights: { power: 0.15, hydrology: 0.15, head: 0.10, accessibility: 0.10, transmission: 0.10, environment: 0.30, geohazard: 0.05, settlement: 0.05 } },
      low_difficulty: { name: 'Low Development Difficulty (Fast-Track)', weights: { power: 0.15, hydrology: 0.15, head: 0.10, accessibility: 0.25, transmission: 0.25, environment: 0.05, geohazard: 0.03, settlement: 0.02 } }
    },

    /** Compute normalized 0–100 MCDA score */
    computeScore: (metrics, weights) => {
      const W = weights || HS_ENGINE.mcda.default_weights;

      // 1. Power score (0 to 100 MW -> 0 to 100)
      const pwrScore = Math.min(100, (metrics.capacity_mw / 80) * 100);

      // 2. Hydrology score (Specific discharge & FDC reliability)
      const hydroScore = Math.min(100, (Math.log10(Math.max(1, metrics.drainage_area_km2)) / 4.2) * 100);

      // 3. Head score (0 to 600m -> 0 to 100)
      const headScore = Math.min(100, (metrics.gross_head_m / 600) * 100);

      // 4. Accessibility score (Closer is better: 0 km = 100, 40 km = 0)
      const roadDist = metrics.road_dist_km || 15;
      const roadScore = Math.max(0, 100 - (roadDist / 35) * 100);

      // 5. Grid proximity score (Closer is better: 0 km = 100, 50 km = 0)
      const gridDist = metrics.grid_dist_km || 20;
      const gridScore = Math.max(0, 100 - (gridDist / 45) * 100);

      // 6. Environmental score (Deduct if inside protected area)
      const envScore = Math.max(0, 100 - (metrics.env_deduction || 0));

      // 7. Geohazard score (85=Low, 35=Very High)
      const hazScore = metrics.geohazard_score || 75;

      // 8. Settlement score (Standard mountain footprint)
      const setScore = 80;

      const total = (
        pwrScore * W.power +
        hydroScore * W.hydrology +
        headScore * W.head +
        roadScore * W.accessibility +
        gridScore * W.transmission +
        envScore * W.environment +
        hazScore * W.geohazard +
        setScore * W.settlement
      );

      return {
        total_score: parseFloat(total.toFixed(1)),
        breakdown: {
          power: parseFloat((pwrScore * W.power).toFixed(1)),
          hydro: parseFloat((hydroScore * W.hydrology).toFixed(1)),
          head: parseFloat((headScore * W.head).toFixed(1)),
          accessibility: parseFloat((roadScore * W.accessibility).toFixed(1)),
          transmission: parseFloat((gridScore * W.transmission).toFixed(1)),
          environment: parseFloat((envScore * W.environment).toFixed(1)),
          geohazard: parseFloat((hazScore * W.geohazard).toFixed(1)),
          settlement: parseFloat((setScore * W.settlement).toFixed(1))
        }
      };
    }
  }
};

if (typeof window !== 'undefined') {
  window.HS_ENGINE = HS_ENGINE;
}

console.log('⚡ HS_ENGINE loaded: DEM, Hydrology Transfer, Spatial Proximity, Geohazard, Cryosphere, and MCDA Engines active.');
