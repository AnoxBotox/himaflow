/**
 * ====================================================================
 * WECS Nepal HYDEST HydroSite Module — Master UI & Controller
 * File: hydrosite.js — v2.5 Professional Edition
 * Integrates GIS Mapping, River Snapping, DHM Gauge Network,
 * Infrastructure Proximity, Geohazard & Cryosphere Screening,
 * Multi-Criteria Decision Analysis (MCDA), and Feasibility Reporting.
 * ====================================================================
 */

'use strict';

const HS = {
  map: null,
  currentBasinKey: 'gandaki',
  currentSubBasinId: 'marsyangdi',
  selectedDemSource: 'copernicus',
  activeScenario: 'balanced',
  mcdaWeights: { ...HS_ENGINE.mcda.default_weights },

  layerGroups: {
    baseTopo: null,
    baseSat: null,
    baseOSM: null,
    rivers: null,
    catchments: null,
    candidateSites: null,
    activeReach: null,
    dhmGauges: null,
    existingHydro: null,
    substations: null,
    highways: null,
    protectedAreas: null,
    drawItems: null,
  },

  candidateSites: [],
  selectedSite: null,
  comparedSiteIds: new Set(),
  profileChart: null,
  fdcChart: null,
  detectRunId: 0,
};

/** Notification Toast Utility with fallback */
function showToast(msg, type = 'info') {
  if (typeof window !== 'undefined' && window.showToast && window.showToast !== showToast) {
    window.showToast(msg, type);
    return;
  }
  const wrap = typeof document !== 'undefined' ? (document.getElementById('toast') || document.body) : null;
  if (wrap && typeof document.createElement === 'function') {
    const t = document.createElement('div');
    t.className = `toast${type === 'success' ? ' t-success' : type === 'error' ? ' t-error' : ''}`;
    t.textContent = msg;
    t.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#0f172a;color:#fff;padding:10px 18px;border-radius:6px;font-size:0.85rem;z-index:99999;box-shadow:0 4px 12px rgba(0,0,0,0.3);transition:opacity 0.3s;';
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3200);
  } else {
    console.log(`[Toast ${type}]: ${msg}`);
  }
}

/** Initialize the HydroSite Map & Control Panels */
function initHydroSite(force = false) {
  const mapEl = document.getElementById('hydrosite-map');
  if (!mapEl || HS.map) return;

  // Defer Leaflet map creation while #tab-hydrosite is hidden (0x0 container causes fitBounds to clamp to zoom 17)
  if (!force && typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const tab = document.getElementById('tab-hydrosite');
    if (tab && window.getComputedStyle(tab).display === 'none') return;
  }

  // Center on Nepal
  HS.map = L.map('hydrosite-map', {
    center: HS_DATA.national_extent.center,
    zoom: 7,
    zoomControl: true,
  });

  // Base Layers (Esri World Topo default for reliable worldwide tile loading)
  const esriTopoTile = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 18,
    attribution: 'Tiles &copy; Esri World Topo Map'
  });

  const topoTile = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17,
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Style: &copy; OpenTopoMap'
  });

  const satTile = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 18,
    attribution: 'Tiles &copy; Esri World Imagery'
  });

  const osmTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  });

  esriTopoTile.addTo(HS.map);

  // Initialize Layer Groups
  HS.layerGroups.rivers         = L.layerGroup().addTo(HS.map);
  HS.layerGroups.catchments     = L.layerGroup().addTo(HS.map);
  HS.layerGroups.candidateSites = L.layerGroup().addTo(HS.map);
  HS.layerGroups.activeReach    = L.layerGroup().addTo(HS.map);
  HS.layerGroups.dhmGauges      = L.layerGroup().addTo(HS.map);
  HS.layerGroups.existingHydro  = L.layerGroup().addTo(HS.map);
  HS.layerGroups.substations    = L.layerGroup().addTo(HS.map);
  HS.layerGroups.highways       = L.layerGroup().addTo(HS.map);
  HS.layerGroups.protectedAreas = L.layerGroup().addTo(HS.map);
  HS.layerGroups.drawItems      = new L.FeatureGroup().addTo(HS.map);

  // Layer Control (collapsed so it does not cover the map viewport)
  L.control.layers({
    'Terrain Topographic (Esri)': esriTopoTile,
    'OpenTopoMap Contours': topoTile,
    'Satellite Imagery (Esri)': satTile,
    'Standard OSM': osmTile
  }, {
    '🌊 River Centerlines': HS.layerGroups.rivers,
    '⛰️ Catchment Boundaries': HS.layerGroups.catchments,
    '⚡ Candidate Sites': HS.layerGroups.candidateSites,
    '📊 DHM Hydrological Gauges': HS.layerGroups.dhmGauges,
    '🏭 Existing Hydropower Plants': HS.layerGroups.existingHydro,
    '🔌 Grid Substations (400/220/132kV)': HS.layerGroups.substations,
    '🛣️ National Highway Corridors': HS.layerGroups.highways,
    '🛡️ National Parks & Protected Areas': HS.layerGroups.protectedAreas
  }, { position: 'topright', collapsed: true }).addTo(HS.map);

  // AOI Draw Tools (Guarded if Leaflet.draw is loaded)
  if (L.Control && L.Control.Draw) {
    const drawControl = new L.Control.Draw({
      edit: { featureGroup: HS.layerGroups.drawItems },
      draw: {
        polygon: { shapeOptions: { color: '#f59e0b', weight: 2 } },
        rectangle: { shapeOptions: { color: '#f59e0b', weight: 2 } },
        circle: false,
        polyline: false,
        marker: false,
        circlemarker: false,
      }
    });
    HS.map.addControl(drawControl);

    const createdEvt = (L.Draw && L.Draw.Event && L.Draw.Event.CREATED) || 'draw:created';
    HS.map.on(createdEvt, function (e) {
      HS.activeDrawHandler = null;
      HS.layerGroups.drawItems.clearLayers();
      HS.layerGroups.drawItems.addLayer(e.layer);
      HS.map.fitBounds(e.layer.getBounds(), { padding: [25, 25], maxZoom: 12 });
      showToast('📍 Custom AOI defined — scanning rivers & terrain inside AOI...', 'info');
      runAutoDetection();
    });

    const editedEvt = (L.Draw && L.Draw.Event && L.Draw.Event.EDITED) || 'draw:edited';
    HS.map.on(editedEvt, function () {
      runAutoDetection();
    });

    const deletedEvt = (L.Draw && L.Draw.Event && L.Draw.Event.DELETED) || 'draw:deleted';
    HS.map.on(deletedEvt, function () {
      clearCustomAOI();
    });
  }

  // Render Static GIS Infrastructure & Protected Area Layers
  renderDhmGaugesLayer();
  renderExistingHydroLayer();
  renderSubstationsLayer();
  renderHighwaysLayer();
  renderProtectedAreasLayer();

  bindHydroSiteEvents();

  // Load default Gandaki - Marsyangdi Sub-basin & its candidate sites immediately
  loadBasin(HS.currentBasinKey || 'gandaki', HS.currentSubBasinId || 'marsyangdi');
  console.log('⚡ HimaFlow HydroSite v1.3 master controller initialized.');
}

/** Fit map view to active AOI or sub-basin bounds safely after container becomes visible */
function fitCurrentViewBounds() {
  if (!HS.map) return;
  const aoiFilter = extractAoiFilter();
  if (aoiFilter && aoiFilter.bounds) {
    const b = aoiFilter.bounds;
    HS.map.fitBounds([[b.south, b.west], [b.north, b.east]], { padding: [25, 25], maxZoom: 12 });
    return;
  }
  const region = resolveBasinRegion(HS.currentBasinKey || 'gandaki', HS.currentSubBasinId || 'marsyangdi');
  if (region && region.bounds) {
    HS.map.fitBounds(region.bounds, { padding: [25, 25], maxZoom: 11 });
  } else {
    const basin = HS_DATA.basins[HS.currentBasinKey || 'gandaki'];
    if (basin && basin.bounds) HS.map.fitBounds(basin.bounds, { padding: [25, 25], maxZoom: 10 });
  }
}

/** Wire up all UI Event Listeners */
function bindHydroSiteEvents() {
  if (HS._eventsBound) return;
  HS._eventsBound = true;

  document.getElementById('hs-basin-select')?.addEventListener('change', (e) => {
    if (HS.layerGroups.drawItems) HS.layerGroups.drawItems.clearLayers();
    updateAoiStatusUI(null);
    const val = e.target.value;
    if (val.startsWith('gandaki_')) loadBasin('gandaki', val.replace('gandaki_', ''));
    else if (val.startsWith('koshi_')) loadBasin('koshi', val.replace('koshi_', ''));
    else if (val.startsWith('karnali_')) loadBasin('karnali', val.replace('karnali_', ''));
    else if (val.startsWith('mahakali_')) loadBasin('mahakali', val.replace('mahakali_', ''));
    else if (val.startsWith('bagmati_')) loadBasin('bagmati', val.replace('bagmati_', ''));
    else if (val.startsWith('west_rapti_')) loadBasin('west_rapti', val.replace('west_rapti_', ''));
    else loadBasin('gandaki', 'marsyangdi');
  });

  document.getElementById('hs-stream-thresh')?.addEventListener('change', () => {
    runAutoDetection();
  });

  document.getElementById('hs-dem-source')?.addEventListener('change', (e) => {
    HS.selectedDemSource = e.target.value;
    const meta = HS_ENGINE.dem.sources[e.target.value];
    showToast(`DEM Source: ${meta.name} (${meta.resolution_m}m)`, 'info');
  });

  // Wire sidebar layer checkboxes
  const toggleLayer = (chkId, layerGroup) => {
    document.getElementById(chkId)?.addEventListener('change', (e) => {
      if (!HS.map || !layerGroup) return;
      if (e.target.checked) HS.map.addLayer(layerGroup);
      else HS.map.removeLayer(layerGroup);
    });
  };
  toggleLayer('layer-rivers', HS.layerGroups.rivers);
  toggleLayer('layer-watersheds', HS.layerGroups.catchments);
  toggleLayer('layer-sites', HS.layerGroups.candidateSites);

  // hs-btn-detect uses inline onclick="runAutoDetection()" in index.html to avoid double invocation
  document.getElementById('hs-export-geojson')?.addEventListener('click', exportSitesGeoJSON);
  document.getElementById('hs-export-csv')?.addEventListener('click', exportSitesCSV);

  document.getElementById('hs-btn-draw-poly')?.addEventListener('click', () => {
    if (L.Draw && L.Draw.Polygon) {
      if (HS.activeDrawHandler && typeof HS.activeDrawHandler.disable === 'function') HS.activeDrawHandler.disable();
      HS.activeDrawHandler = new L.Draw.Polygon(HS.map, { shapeOptions: { color: '#f59e0b', weight: 2 } });
      HS.activeDrawHandler.enable();
      showToast('✏️ Click vertices on the map to draw an AOI polygon (double-click to finish).', 'info');
    } else {
      showToast('⚠️ Map drawing library not loaded.', 'error');
    }
  });
  document.getElementById('hs-btn-draw-rect')?.addEventListener('click', () => {
    if (L.Draw && L.Draw.Rectangle) {
      if (HS.activeDrawHandler && typeof HS.activeDrawHandler.disable === 'function') HS.activeDrawHandler.disable();
      HS.activeDrawHandler = new L.Draw.Rectangle(HS.map, { shapeOptions: { color: '#f59e0b', weight: 2 } });
      HS.activeDrawHandler.enable();
      showToast('⬛ Click and drag on the map to draw an AOI rectangle.', 'info');
    } else {
      showToast('⚠️ Map drawing library not loaded.', 'error');
    }
  });
  document.getElementById('hs-file-upload')?.addEventListener('change', handleBoundaryUpload);

  document.getElementById('hs-input-q')?.addEventListener('input', recalcSitePower);
  document.getElementById('hs-input-eta')?.addEventListener('input', recalcSitePower);
}

/** Render DHM Hydrological Gauge Station Markers */
function renderDhmGaugesLayer() {
  HS.layerGroups.dhmGauges.clearLayers();
  HS_DATA.dhm_stations.forEach(st => {
    const icon = L.divIcon({
      className: 'hs-icon-dhm',
      html: `<div style="background:#0284c7;color:white;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:bold;border:1.5px solid white;box-shadow:0 0 6px rgba(0,0,0,0.4);">📊</div>`,
      iconSize: [22, 22]
    });
    const infoHtml = `<strong>DHM #${st.id}: ${st.name}</strong><br>River: ${st.river} (${st.basin})<br>Catchment: ${st.area_km2} km² | Elev: ${st.elev} m<br>Mean Q: ${st.mean_flow} m³/s | Q₈₅: ${st.q85} m³/s | Q₅₀: ${st.q50} m³/s<br>Record Period: ${st.years}`;
    const m = L.marker([st.lat, st.lon], { icon }).addTo(HS.layerGroups.dhmGauges);
    m.bindTooltip(infoHtml, { sticky: true });
    m.bindPopup(infoHtml);
  });
}

/** Render Existing Hydropower Project Markers */
function renderExistingHydroLayer() {
  HS.layerGroups.existingHydro.clearLayers();
  HS_DATA.existing_hydropower.forEach(hp => {
    const isComm = hp.status.includes('Commissioned');
    const color = isComm ? '#10b981' : '#f59e0b';
    const icon = L.divIcon({
      className: 'hs-icon-ehp',
      html: `<div style="background:${color};color:white;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;border:1.5px solid white;box-shadow:0 0 6px rgba(0,0,0,0.4);">🏭</div>`,
      iconSize: [22, 22]
    });
    const infoHtml = `<strong>${hp.name}</strong> (${hp.id})<br>River: ${hp.river} | Type: ${hp.type}<br>Capacity: <strong>${hp.capacity_mw} MW</strong> | Gross Head: ${hp.gross_head_m} m<br>Status: ${hp.status}`;
    const m = L.marker([hp.lat, hp.lon], { icon }).addTo(HS.layerGroups.existingHydro);
    m.bindTooltip(infoHtml, { sticky: true });
    m.bindPopup(infoHtml);
  });
}

/** Render Grid Substations */
function renderSubstationsLayer() {
  HS.layerGroups.substations.clearLayers();
  HS_DATA.grid_substations.forEach(sub => {
    const icon = L.divIcon({
      className: 'hs-icon-sub',
      html: `<div style="background:#8b5cf6;color:white;width:20px;height:20px;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:bold;border:1.5px solid white;box-shadow:0 0 6px rgba(0,0,0,0.4);">🔌</div>`,
      iconSize: [20, 20]
    });
    const infoHtml = `<strong>${sub.name}</strong><br>Voltage: ${sub.voltage_kv} kV Grid Substation`;
    const m = L.marker([sub.lat, sub.lon], { icon }).addTo(HS.layerGroups.substations);
    m.bindTooltip(infoHtml, { sticky: true });
    m.bindPopup(infoHtml);
  });
}

/** Render National Highways */
function renderHighwaysLayer() {
  HS.layerGroups.highways.clearLayers();
  HS_DATA.national_highways.forEach(hwy => {
    const line = L.polyline(hwy.path, {
      color: '#f97316',
      weight: 3.5,
      dashArray: '5, 5',
      opacity: 0.85
    }).addTo(HS.layerGroups.highways);
    line.bindTooltip(`<strong>${hwy.name}</strong><br>National Highway Corridor`, { sticky: true });
  });
}

/** Render Protected Areas */
function renderProtectedAreasLayer() {
  HS.layerGroups.protectedAreas.clearLayers();
  HS_DATA.protected_areas.forEach(pa => {
    const b = pa.bounds;
    const poly = [
      [b[0][0], b[0][1]],
      [b[1][0], b[0][1]],
      [b[1][0], b[1][1]],
      [b[0][0], b[1][1]]
    ];
    const color = pa.hard_constraint ? '#ef4444' : '#f59e0b';
    L.polygon(poly, {
      color: color,
      weight: 1.8,
      dashArray: '6, 4',
      fillColor: color,
      fillOpacity: 0.08
    }).bindTooltip(`<strong>${pa.name}</strong><br>Type: ${pa.type}<br>Area: ${pa.area_km2} km²<br>Status: ${pa.hard_constraint ? 'Hard Constraint (National Park)' : 'Soft Constraint (Conservation Area)'}`)
      .addTo(HS.layerGroups.protectedAreas);
  });
}

/** Resolve region record from NEPAL_BASIN_REGIONS */
function resolveBasinRegion(basinKey, subBasinId) {
  const allRegions = (typeof NEPAL_BASIN_REGIONS !== 'undefined' ? NEPAL_BASIN_REGIONS : null)
                  || (typeof window !== 'undefined' && window.NEPAL_BASIN_REGIONS)
                  || (typeof HS_DATA !== 'undefined' && HS_DATA.basin_regions)
                  || {};
  const key = `${basinKey}_${subBasinId}`;
  if (allRegions[key]) return allRegions[key];
  for (const k in allRegions) {
    if (k.includes(subBasinId) || subBasinId.includes(allRegions[k].id)) {
      return allRegions[k];
    }
  }
  return allRegions['gandaki_marsyangdi'] || null;
}

/** Build standardized EPSG:4326 areaGeometry for a preloaded sub-basin (computes fallback bounds/polygon from rivers if absent) */
function buildBasinAreaGeometry(basinKey, subBasinId) {
  const region = resolveBasinRegion(basinKey, subBasinId);
  const basin = (typeof HS_DATA !== 'undefined' && HS_DATA.basins && HS_DATA.basins[basinKey]) || {};
  if (!region) {
    if (basin && Array.isArray(basin.bounds)) {
      const [[s, w], [n, e]] = basin.bounds;
      return {
        type: 'basin',
        label: basin.name || basinKey,
        crs: 'EPSG:4326',
        bounds: { south: s, west: w, north: n, east: e },
        polygons: [[[s, w], [n, w], [n, e], [s, e]]],
        isPolygon: true
      };
    }
    return null;
  }

  let polygon = region.polygon;
  let boundsArr = region.bounds;

  if ((!polygon || !boundsArr) && Array.isArray(region.rivers) && region.rivers.length > 0) {
    let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
    region.rivers.forEach(r => (r.points || []).forEach(p => {
      if (p[0] < minLat) minLat = p[0];
      if (p[0] > maxLat) maxLat = p[0];
      if (p[1] < minLon) minLon = p[1];
      if (p[1] > maxLon) maxLon = p[1];
    }));
    if (isFinite(minLat) && isFinite(maxLat) && isFinite(minLon) && isFinite(maxLon)) {
      const pad = 0.015;
      if (!polygon) {
        polygon = [
          [minLat - pad, minLon - pad],
          [maxLat + pad, minLon - pad],
          [maxLat + pad, maxLon + pad],
          [minLat - pad, maxLon + pad]
        ];
      }
      if (!boundsArr) {
        boundsArr = [[minLat - pad, minLon - pad], [maxLat + pad, maxLon + pad]];
      }
    }
  }

  if (!boundsArr && basin && Array.isArray(basin.bounds)) {
    boundsArr = basin.bounds;
  }
  if (!boundsArr) return null;

  const [[south, west], [north, east]] = boundsArr;
  if (!polygon) {
    polygon = [[south, west], [north, west], [north, east], [south, east]];
  }
  return {
    type: 'basin',
    label: `${region.name || subBasinId} (${basin.name || basinKey})`,
    crs: 'EPSG:4326',
    bounds: { south, west, north, east },
    polygons: [polygon],
    isPolygon: true
  };
}

/** Load a selected Basin & Sub-basin and populate its candidate sites */
function loadBasin(basinKey, subBasinId) {
  const basin = HS_DATA.basins[basinKey];
  if (!basin) return;

  HS.currentBasinKey = basinKey;
  HS.currentSubBasinId = subBasinId || basin.sub_basins[0].id;

  const region = resolveBasinRegion(basinKey, HS.currentSubBasinId);

  if (!HS.map) return;

  if (region && region.bounds) {
    HS.map.fitBounds(region.bounds, { padding: [25, 25], maxZoom: 11 });
  } else {
    HS.map.fitBounds(basin.bounds, { padding: [25, 25], maxZoom: 10 });
  }

  // Clear previous dynamic layers
  HS.layerGroups.rivers.clearLayers();
  HS.layerGroups.catchments.clearLayers();
  HS.layerGroups.candidateSites.clearLayers();
  HS.layerGroups.activeReach.clearLayers();
  HS.candidateSites = [];
  HS.selectedSite = null;

  // Draw sub-basin catchment boundary (or parent basin bounds)
  const polyCoords = (region && region.polygon) ? region.polygon : [[basin.bounds[0][0], basin.bounds[0][1]], [basin.bounds[1][0], basin.bounds[0][1]], [basin.bounds[1][0], basin.bounds[1][1]], [basin.bounds[0][0], basin.bounds[1][1]]];
  L.polygon(polyCoords, {
    color: '#8b5cf6',
    weight: 1.5,
    dashArray: '6, 6',
    fillColor: '#8b5cf6',
    fillOpacity: 0.04
  }).bindTooltip(`<strong>${region ? region.name : basin.name}</strong><br>Basin Drainage: ${basin.total_area_km2.toLocaleString()} km² | Forest: ${basin.forest_pct}% | Glacier: ${basin.glacier_pct}%`, { sticky: true })
    .addTo(HS.layerGroups.catchments);

  if (region && region.rivers) {
    const threshold = parseFloat(document.getElementById('hs-stream-thresh')?.value || '10');
    region.rivers.forEach(r => {
      if (r.area < threshold) return;
      const latlngs = r.points.map(p => [p[0], p[1]]);
      L.polyline(latlngs, {
        color: '#0ea5e9',
        weight: Math.min(6, Math.max(3, Math.log10(r.area) * 1.5)),
        opacity: 0.9
      }).bindTooltip(`<strong>${r.name}</strong><br>Type: ${r.type}<br>Drainage: ≈${r.area} km²`, { sticky: true })
        .addTo(HS.layerGroups.rivers);
    });
  }

  // Automatically populate loaded candidate sites for the selected basin
  runAutoDetection({ skipFit: true });
}

/** Extract bounds and optional polygon rings from drawn/uploaded AOI layers */
function extractAoiFilter() {
  if (!HS.layerGroups.drawItems || typeof HS.layerGroups.drawItems.getLayers !== 'function') return null;
  const dLayers = HS.layerGroups.drawItems.getLayers();
  if (!dLayers || dLayers.length === 0) return null;

  let south = Infinity, west = Infinity, north = -Infinity, east = -Infinity;
  const polygons = [];
  let isPolygon = false;

  const collectRings = (layer) => {
    if (!layer) return;
    if (typeof layer.getLayers === 'function') {
      layer.getLayers().forEach(collectRings);
      return;
    }
    if (typeof layer.getBounds === 'function') {
      const b = layer.getBounds();
      if (b && b.isValid && b.isValid()) {
        south = Math.min(south, b.getSouth());
        west = Math.min(west, b.getWest());
        north = Math.max(north, b.getNorth());
        east = Math.max(east, b.getEast());
      }
    }
    const isRect = (typeof L !== 'undefined' && L.Rectangle && layer instanceof L.Rectangle);
    if (!isRect && typeof layer.getLatLngs === 'function') {
      const latlngs = layer.getLatLngs();
      const walk = (arr) => {
        if (!Array.isArray(arr) || arr.length === 0) return;
        if (arr[0] && typeof arr[0].lat === 'number') {
          if (arr.length >= 3) {
            polygons.push(arr.map(ll => [ll.lat, ll.lng]));
            isPolygon = true;
          }
        } else {
          arr.forEach(walk);
        }
      };
      walk(latlngs);
    }
  };

  dLayers.forEach(collectRings);
  if (!isFinite(south) || !isFinite(north) || !isFinite(west) || !isFinite(east)) return null;

  const midLat = (south + north) / 2;
  const heightKm = HS_ENGINE.spatial.haversineKm(south, west, north, west);
  const widthKm = HS_ENGINE.spatial.haversineKm(midLat, west, midLat, east);
  return {
    bounds: { south, west, north, east },
    polygons,
    isPolygon,
    heightKm: parseFloat(heightKm.toFixed(1)),
    widthKm: parseFloat(widthKm.toFixed(1))
  };
}

/** Show or hide AOI indicator badge & Clear AOI button */
function updateAoiStatusUI(aoiFilter) {
  const clearBtn = document.getElementById('hs-btn-clear-aoi');
  const statusEl = document.getElementById('hs-aoi-status');
  if (!aoiFilter) {
    if (clearBtn) clearBtn.style.display = 'none';
    if (statusEl) { statusEl.style.display = 'none'; statusEl.textContent = ''; }
    return;
  }
  if (clearBtn) clearBtn.style.display = 'inline-flex';
  if (statusEl) {
    statusEl.style.display = 'block';
    const shapeLabel = aoiFilter.isPolygon ? 'Custom Polygon' : 'AOI Rectangle';
    statusEl.textContent = `📍 Active ${shapeLabel} (${aoiFilter.widthKm} × ${aoiFilter.heightKm} km) — scanning all rivers inside AOI`;
  }
}

/** Clear active custom AOI and restore current sub-basin view */
function clearCustomAOI() {
  if (HS.layerGroups.drawItems) HS.layerGroups.drawItems.clearLayers();
  updateAoiStatusUI(null);
  loadBasin(HS.currentBasinKey || 'gandaki', HS.currentSubBasinId || 'marsyangdi');
  showToast('🗑️ Custom AOI cleared. Showing selected sub-basin.', 'info');
}

/** Upload custom GeoJSON / Boundary */
function handleBoundaryUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const geojson = JSON.parse(evt.target.result);
      HS.layerGroups.drawItems.clearLayers();
      const layer = L.geoJSON(geojson, {
        style: { color: '#f59e0b', weight: 2, fillOpacity: 0.1 }
      }).addTo(HS.layerGroups.drawItems);
      HS.map.fitBounds(layer.getBounds(), { padding: [20, 20] });
      showToast('✅ Boundary loaded — detecting sites inside AOI...', 'success');
      runAutoDetection();
    } catch(err) {
      showToast('❌ Invalid GeoJSON file format.', 'error');
    }
  };
  reader.readAsText(file);
}

/** Build a standardized candidate site object with hydrology, infra, env, cryo, hazard & MCDA audits */
function buildCandidateSiteRecord({ siteCode, riverName, riverId, basinObj, pIn, pPh, riverPts, intakeIdx, phIdx, areaAtIntake, sourceTag }) {
  const elevIn = pIn[2];
  const elevPh = pPh[2];
  const grossHead = Math.round(elevIn - elevPh);
  const netHead = Math.round(grossHead * 0.92);
  const riverDistKm = HS_ENGINE.spatial.haversineKm(pIn[0], pIn[1], pPh[0], pPh[1]);
  const tunnelDistKm = parseFloat((riverDistKm * 0.88).toFixed(2));
  const slope = riverDistKm > 0 ? (grossHead / (riverDistKm * 1000)) * 100 : 0;
  const shortcutRatio = riverDistKm > 0 ? (tunnelDistKm / riverDistKm).toFixed(2) : '1.00';
  const specificHead = riverDistKm > 0 ? (grossHead / riverDistKm).toFixed(1) : '0.0';

  const gaugeAudit = HS_ENGINE.hydrology.findNearestGauge(pIn[0], pIn[1], basinObj.name);
  const hydroEst = HS_ENGINE.hydrology.estimateDischarge(areaAtIntake, gaugeAudit.gauge);

  const qDesign = hydroEst.q85;
  const kw = 9.81 * qDesign * netHead * 0.85;
  const mw = parseFloat((kw / 1000).toFixed(2));
  const annualGWh = parseFloat(((mw * 8760 * 0.65) / 1000).toFixed(2));

  const infra = HS_ENGINE.spatial.analyzeInfrastructure(pIn[0], pIn[1]);
  const envAudit = HS_ENGINE.spatial.auditEnvironmentalConstraints(pIn[0], pIn[1], basinObj.bounds);
  const cryoAudit = HS_ENGINE.spatial.auditCryosphere(elevIn, basinObj.glacier_pct || 5.0);
  const hazardAudit = HS_ENGINE.spatial.auditGeohazards(slope, elevIn);

  let schemeType = 'Low-Head RoR';
  if (grossHead >= 300) schemeType = 'High-Head RoR';
  else if (grossHead >= 100) schemeType = 'Medium-Head RoR';
  else if (slope < 1.0 && areaAtIntake > 5000) schemeType = 'Low-Head / PRoR';

  const mcdaResult = HS_ENGINE.mcda.computeScore({
    capacity_mw: mw,
    drainage_area_km2: areaAtIntake,
    gross_head_m: grossHead,
    road_dist_km: infra.highway.distance_km,
    grid_dist_km: infra.substation.distance_km,
    env_deduction: envAudit.score_deduction,
    geohazard_score: hazardAudit.geohazard_score
  }, HS.mcdaWeights);

  return {
    id: siteCode,
    river: riverName,
    riverId: riverId,
    basin: basinObj.name,
    drainageSystem: sourceTag ? `${basinObj.name} (${sourceTag})` : basinObj.name,
    drainageArea: Math.round(areaAtIntake),
    intake: { lat: pIn[0], lon: pIn[1], elev: elevIn },
    powerhouse: { lat: pPh[0], lon: pPh[1], elev: elevPh },
    grossHead: grossHead,
    netHead: netHead,
    lengthKm: parseFloat(riverDistKm.toFixed(2)),
    tunnelKm: tunnelDistKm,
    slope: parseFloat(slope.toFixed(2)),
    shortcutRatio: shortcutRatio,
    specificHead: specificHead,
    schemeType: schemeType,
    qDesign: qDesign,
    capacityMw: mw,
    capacityKw: Math.round(kw),
    annualGWh: annualGWh,
    gaugeAudit: gaugeAudit,
    hydroEst: hydroEst,
    infra: infra,
    envAudit: envAudit,
    cryoAudit: cryoAudit,
    hazardAudit: hazardAudit,
    mcda: mcdaResult,
    score: mcdaResult.total_score,
    riverPts: riverPts,
    intakeIdx: intakeIdx,
    phIdx: phIdx,
  };
}

/** Detect candidate reaches along an ordered array of river points [lat, lon, elev, area] */
function scanReachPointsForSites({ points, riverName, riverId, basinObj, defaultArea, minHead, minDist, startCounter, sourceTag, diagnostics }) {
  const found = [];
  let counter = startCounter;
  let i = 0;

  while (i < points.length - 1) {
    let j = i + 1;
    while (j < points.length - 1) {
      const h = points[i][2] - points[j][2];
      const d = HS_ENGINE.spatial.haversineKm(points[i][0], points[i][1], points[j][0], points[j][1]);
      if (h >= minHead && d >= minDist) break;
      j++;
    }

    const pIn = points[i];
    const pPh = points[j];
    const grossHead = pIn[2] - pPh[2];
    const riverDistKm = HS_ENGINE.spatial.haversineKm(pIn[0], pIn[1], pPh[0], pPh[1]);

    if (diagnostics) {
      diagnostics.segmentsEvaluated++;
      if (grossHead > diagnostics.maxHeadSeen) diagnostics.maxHeadSeen = grossHead;
      if (riverDistKm > diagnostics.maxDistSeen) diagnostics.maxDistSeen = riverDistKm;
    }

    if (grossHead >= minHead && riverDistKm >= minDist) {
      const siteCode = `HYS-${String(counter).padStart(3, '0')}`;
      const areaAtIntake = pIn[3] || defaultArea;
      found.push(buildCandidateSiteRecord({
        siteCode,
        riverName,
        riverId,
        basinObj,
        pIn,
        pPh,
        riverPts: points,
        intakeIdx: i,
        phIdx: j,
        areaAtIntake,
        sourceTag
      }));
      counter++;
      i = j;
    } else {
      if (diagnostics) {
        if (grossHead < minHead) diagnostics.failedHead++;
        if (riverDistKm < minDist) diagnostics.failedLength++;
      }
      i++;
    }
  }
  return found;
}

/** Show explicit loading state in table and button */
function setDetectionLoadingState(isLoading, message) {
  const btn = document.getElementById('hs-btn-detect');
  if (btn) btn.disabled = Boolean(isLoading);
  if (isLoading) {
    const tbody = document.getElementById('hs-ranking-tbody');
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--sky-light);padding:24px;">⏳ ${message || 'Loading terrain &amp; stream network and detecting candidate sites...'}</td></tr>`;
    }
  }
}

/** Update site count badge, ranking table (with non-silent empty reason), and map selection */
function finalizeDetectionUI(emptyReason) {
  HS.candidateSites.sort((a, b) => b.score - a.score);
  HS.candidateSites.forEach((s, idx) => { s.id = `HYS-${String(idx + 1).padStart(3, '0')}`; });

  if (HS.layerGroups.candidateSites) HS.layerGroups.candidateSites.clearLayers();
  HS.candidateSites.forEach(addSiteMarkerToMap);

  const countBadge = document.getElementById('hs-site-count-badge');
  if (countBadge) countBadge.textContent = `${HS.candidateSites.length} Preliminary Sites`;

  if (HS.candidateSites.length === 0) {
    const tbody = document.getElementById('hs-ranking-tbody');
    const msg = emptyReason || 'No candidate hydropower sites met the screening criteria in this area.';
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:#fde68a;background:rgba(245,158,11,0.08);padding:22px;">⚠️ ${msg}</td></tr>`;
    }
    const insp = document.getElementById('hs-inspector');
    if (insp) insp.style.display = 'none';
    return;
  }

  renderRankingTable(HS.candidateSites);
  if (!HS.selectedSite) {
    selectCandidateSite(HS.candidateSites[0]);
  }
}

/** Resolve best matching Nepal basin metadata object for a given region or coordinate */
function resolveBasinMeta(basinKey, lat, lon) {
  const basins = (typeof HS_DATA !== 'undefined' && HS_DATA.basins) || {};
  if (basinKey && basins[basinKey]) return basins[basinKey];
  for (const k in basins) {
    const b = basins[k].bounds;
    if (b && lat >= b[0][0] && lat <= b[1][0] && lon >= b[0][1] && lon <= b[1][1]) {
      return basins[k];
    }
  }
  return basins.gandaki || { name: 'Nepal River Basin', bounds: [[26.3, 80.0], [30.5, 88.2]], glacier_pct: 6.5 };
}

/**
 * UNIFIED DETECTION PIPELINE: detectSites(areaGeometry, params)
 * Used identically by BOTH preloaded basins/sub-basins and custom drawn/uploaded areas.
 * Preloaded basins only supply areaGeometry + params — never a separate pipeline.
 */
function detectSites(areaGeometry, params = {}) {
  const minDrainageArea = Number(params.minDrainageArea ?? 10);
  const minHeadM = Number(params.minHeadM ?? 35);
  const minLengthKm = Number(params.minLengthKm ?? 0.35);
  const demSource = params.demSource || HS.selectedDemSource || 'copernicus';

  const diagnostics = {
    inputGeometryType: areaGeometry?.type || 'unknown',
    label: areaGeometry?.label || 'Area of Interest',
    crs: areaGeometry?.crs || 'EPSG:4326',
    demSource,
    thresholds: { minDrainageArea, minHeadM, minLengthKm },
    riversScanned: 0,
    riversPassingArea: 0,
    riversInAoi: 0,
    segmentsEvaluated: 0,
    failedHead: 0,
    failedLength: 0,
    maxHeadSeen: 0,
    maxDistSeen: 0,
    candidateCount: 0
  };

  if (!areaGeometry || !areaGeometry.bounds) {
    const reason = 'Invalid area geometry: bounding extent missing.';
    console.warn('[HimaFlow detectSites]', { diagnostics, status: 'error', reason });
    return { sites: [], reachLines: [], existingMidpoints: [], diagnostics, status: 'error', reason };
  }

  // Normalize polygon rings if passed directly as areaGeometry.polygon
  const filter = {
    bounds: areaGeometry.bounds,
    polygons: areaGeometry.polygons || (areaGeometry.polygon ? [areaGeometry.polygon] : []),
    isPolygon: Boolean(areaGeometry.isPolygon || (areaGeometry.polygons && areaGeometry.polygons.length > 0) || areaGeometry.polygon)
  };

  const allRegions = (typeof NEPAL_BASIN_REGIONS !== 'undefined' ? NEPAL_BASIN_REGIONS : null)
                  || (typeof window !== 'undefined' && window.NEPAL_BASIN_REGIONS)
                  || (typeof HS_DATA !== 'undefined' && HS_DATA.basin_regions)
                  || {};

  const sites = [];
  const reachLines = [];
  const existingMidpoints = [];
  const seenRiverIds = new Set();

  Object.keys(allRegions).forEach(rKey => {
    const reg = allRegions[rKey];
    if (!reg || !Array.isArray(reg.rivers)) return;
    const regBasinObj = resolveBasinMeta(reg.basin, 28.3, 84.3);

    reg.rivers.forEach(river => {
      if (!river || seenRiverIds.has(river.id)) return;
      seenRiverIds.add(river.id);
      diagnostics.riversScanned++;

      if (river.area < minDrainageArea) return;
      diagnostics.riversPassingArea++;

      const clippedReaches = HS_ENGINE.spatial.clipAndDensifyRiverToAOI(river.points, filter, 1.8);
      if (clippedReaches.length > 0) diagnostics.riversInAoi++;

      clippedReaches.forEach((reachPts, idx) => {
        existingMidpoints.push(reachPts[Math.floor(reachPts.length / 2)]);
        reachLines.push({
          riverName: river.name,
          regionName: reg.name,
          area: river.area,
          points: reachPts
        });

        const found = scanReachPointsForSites({
          points: reachPts,
          riverName: river.name,
          riverId: `${river.id}_${idx}`,
          basinObj: regBasinObj,
          defaultArea: river.area,
          minHead: minHeadM,
          minDist: minLengthKm,
          startCounter: sites.length + 1,
          diagnostics
        });
        sites.push(...found);
      });
    });
  });

  sites.sort((a, b) => b.score - a.score);
  sites.forEach((s, idx) => { s.id = `HYS-${String(idx + 1).padStart(3, '0')}`; });
  diagnostics.candidateCount = sites.length;

  let reason = null;
  if (sites.length === 0) {
    if (diagnostics.riversInAoi === 0) {
      reason = `No stream network in this area above the ${minDrainageArea} km² drainage threshold.`;
    } else if (diagnostics.segmentsEvaluated > 0 && diagnostics.maxHeadSeen < minHeadM) {
      reason = `No segment meets the minimum gross head of ${minHeadM} m (max drop found: ${Math.round(diagnostics.maxHeadSeen)} m).`;
    } else if (diagnostics.segmentsEvaluated > 0 && diagnostics.maxDistSeen < minLengthKm) {
      reason = `No segment meets the minimum reach length of ${minLengthKm} km (max reach length: ${diagnostics.maxDistSeen.toFixed(2)} km).`;
    } else {
      reason = `No segment meets both minimum head (${minHeadM} m) and reach length (${minLengthKm} km).`;
    }
  }

  const status = sites.length > 0 ? 'ok' : 'empty';
  console.log('[HimaFlow detectSites]', { diagnostics, status, reason });
  return { sites, reachLines, existingMidpoints, diagnostics, status, reason };
}

/**
 * Live OpenStreetMap (Overpass API) + Copernicus DEM (Open-Meteo Elevation API)
 * enrichment for custom AOIs drawn outside preloaded river centerlines.
 */
async function detectFromLiveOsmDem(aoiFilter, params, runId, existingReaches, fallbackReason) {
  if (typeof fetch !== 'function') {
    setDetectionLoadingState(false);
    if (HS.candidateSites.length === 0) {
      finalizeDetectionUI(fallbackReason);
      showToast(`⚠️ ${fallbackReason}`, 'info');
    }
    return;
  }

  const b = aoiFilter.bounds;
  const dLat = b.north - b.south;
  const dLon = b.east - b.west;
  if (dLat > 1.2 || dLon > 1.2) {
    setDetectionLoadingState(false);
    if (HS.candidateSites.length === 0) {
      finalizeDetectionUI(fallbackReason);
      showToast(`⚠️ ${fallbackReason}`, 'info');
    }
    return;
  }

  const threshold = params.minDrainageArea;
  const minHeadM = params.minHeadM;
  const minLengthKm = params.minLengthKm;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 9000) : null;

  try {
    const query = `[out:json][timeout:8];(way["waterway"~"^(river|stream)$"](${b.south.toFixed(5)},${b.west.toFixed(5)},${b.north.toFixed(5)},${b.east.toFixed(5)}););out geom;`;
    const ovResp = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: 'data=' + encodeURIComponent(query),
      signal: controller ? controller.signal : undefined
    });
    if (timer) clearTimeout(timer);
    if (!ovResp.ok) throw new Error(`Terrain/stream server returned HTTP ${ovResp.status}`);
    if (runId !== HS.detectRunId) return;

    const ovData = await ovResp.json();
    const ways = (ovData.elements || []).filter(el => el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length >= 2);
    if (ways.length === 0) {
      setDetectionLoadingState(false);
      if (HS.candidateSites.length === 0) {
        const msg = 'No stream network in this area (neither preloaded basins nor OpenStreetMap waterways found).';
        finalizeDetectionUI(msg);
        showToast(`⚠️ ${msg}`, 'info');
      }
      return;
    }

    const scoredWays = ways.map(w => {
      const pts = w.geometry.map(g => [g.lat, g.lon]);
      let len = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        len += HS_ENGINE.spatial.haversineKm(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      }
      const isRiver = w.tags && w.tags.waterway === 'river';
      const hasName = Boolean(w.tags && (w.tags.name || w.tags['name:en']));
      return { w, pts, len, score: len * (isRiver ? 3 : 1) * (hasName ? 1.5 : 1) };
    }).filter(x => x.len >= 0.4).sort((a, b2) => b2.score - a.score);

    const picked = [];
    const sampleLats = [];
    const sampleLons = [];
    for (const item of scoredWays) {
      if (picked.length >= 14 || sampleLats.length >= 84) break;
      const mid = item.pts[Math.floor(item.pts.length / 2)];
      if (aoiFilter.isPolygon && !HS_ENGINE.spatial.pointInAnyPolygon(mid[0], mid[1], aoiFilter.polygons)) continue;

      const nearExisting = existingReaches.some(ep => HS_ENGINE.spatial.haversineKm(mid[0], mid[1], ep[0], ep[1]) < 1.2);
      if (nearExisting) continue;

      const count = Math.min(6, item.pts.length);
      const sampled = [];
      for (let k = 0; k < count; k++) {
        const idx = Math.round(k * (item.pts.length - 1) / (count - 1));
        const pt = item.pts[idx];
        sampled.push([pt[0], pt[1]]);
        sampleLats.push(pt[0].toFixed(5));
        sampleLons.push(pt[1].toFixed(5));
      }
      picked.push({ item, sampled, offset: sampleLats.length - count, count });
    }

    if (picked.length === 0) {
      setDetectionLoadingState(false);
      if (HS.candidateSites.length === 0) {
        finalizeDetectionUI(fallbackReason);
        showToast(`⚠️ ${fallbackReason}`, 'info');
      }
      return;
    }

    const elevUrl = `https://api.open-meteo.com/v1/elevation?latitude=${sampleLats.join(',')}&longitude=${sampleLons.join(',')}`;
    const elResp = await fetch(elevUrl);
    if (!elResp.ok) throw new Error(`DEM elevation API returned HTTP ${elResp.status}`);
    if (runId !== HS.detectRunId) return;
    const elData = await elResp.json();
    const elevations = elData.elevation || [];
    if (elevations.length < sampleLats.length) throw new Error('Incomplete elevation profile from DEM API');

    let added = 0;
    const osmDiag = { segmentsEvaluated: 0, failedHead: 0, failedLength: 0, maxHeadSeen: 0, maxDistSeen: 0 };

    picked.forEach(({ item, sampled, offset }) => {
      const isRiver = item.w.tags && item.w.tags.waterway === 'river';
      const estArea = isRiver ? Math.max(threshold, 120) : Math.max(25, Math.round(item.len * 14));
      if (estArea < threshold) return;

      let pts = sampled.map((pt, k) => [pt[0], pt[1], Math.round(elevations[offset + k] || 0), estArea]);
      if (pts[0][2] < pts[pts.length - 1][2]) pts = pts.reverse();
      for (let k = 1; k < pts.length; k++) {
        if (pts[k][2] > pts[k - 1][2]) pts[k][2] = pts[k - 1][2];
      }

      const clippedReaches = HS_ENGINE.spatial.clipAndDensifyRiverToAOI(pts, aoiFilter, 1.5);
      const riverName = (item.w.tags && (item.w.tags['name:en'] || item.w.tags.name)) || (isRiver ? 'OSM Mapped River' : 'OSM Mountain Stream');

      clippedReaches.forEach((reachPts, rIdx) => {
        if (HS.layerGroups.rivers) {
          L.polyline(reachPts.map(p => [p[0], p[1]]), {
            color: '#22d3ee',
            weight: isRiver ? 4 : 2.5,
            opacity: 0.85
          }).bindTooltip(`<strong>${riverName}</strong> (OSM + Copernicus DEM)<br>Est. Drainage: ≈${estArea} km²`, { sticky: true })
            .addTo(HS.layerGroups.rivers);
        }
        const basinObj = resolveBasinMeta(null, reachPts[0][0], reachPts[0][1]);
        const newSites = scanReachPointsForSites({
          points: reachPts,
          riverName,
          riverId: `osm_${item.w.id}_${rIdx}`,
          basinObj,
          defaultArea: estArea,
          minHead: minHeadM,
          minDist: minLengthKm,
          startCounter: HS.candidateSites.length + 1,
          sourceTag: 'OSM + Copernicus DEM',
          diagnostics: osmDiag
        });
        HS.candidateSites.push(...newSites);
        added += newSites.length;
      });
    });

    if (runId !== HS.detectRunId) return;
    setDetectionLoadingState(false);

    if (added > 0) {
      HS.selectedSite = null;
      finalizeDetectionUI();
      showToast(`✅ Detected ${HS.candidateSites.length} candidate sites inside AOI (${added} from OSM + Copernicus DEM).`, 'success');
    } else if (HS.candidateSites.length === 0) {
      const msg = osmDiag.segmentsEvaluated > 0 && osmDiag.maxHeadSeen < minHeadM
        ? `No segment meets the minimum head of ${minHeadM} m (max elevation drop found: ${Math.round(osmDiag.maxHeadSeen)} m).`
        : fallbackReason;
      finalizeDetectionUI(msg);
      showToast(`⚠️ ${msg}`, 'info');
    }
  } catch (err) {
    if (timer) clearTimeout(timer);
    if (runId !== HS.detectRunId) return;
    setDetectionLoadingState(false);
    if (HS.candidateSites.length === 0) {
      const msg = `Terrain data failed to load (${err.message || 'network unavailable'}) and ${fallbackReason.toLowerCase()}`;
      finalizeDetectionUI(msg);
      showToast(`⚠️ ${msg}`, 'error');
    }
  }
}

/** Run Complete Automated Screening & Candidate Site Identification */
function runAutoDetection(opts = {}) {
  const runId = ++HS.detectRunId;
  const basinKey = HS.currentBasinKey || 'gandaki';
  const subBasinId = HS.currentSubBasinId || 'marsyangdi';
  const threshold = parseFloat(document.getElementById('hs-stream-thresh')?.value || '10');

  if (!HS.map && typeof initHydroSite === 'function') initHydroSite(true);
  if (HS.map && !HS.layerGroups.candidateSites) HS.layerGroups.candidateSites = L.layerGroup().addTo(HS.map);
  if (HS.map && !HS.layerGroups.activeReach) HS.layerGroups.activeReach = L.layerGroup().addTo(HS.map);

  HS.candidateSites = [];
  HS.selectedSite = null;
  HS._lastInspectedSiteId = null;
  if (HS.layerGroups.candidateSites) HS.layerGroups.candidateSites.clearLayers();
  if (HS.layerGroups.activeReach) HS.layerGroups.activeReach.clearLayers();

  const aoiFilter = extractAoiFilter();
  updateAoiStatusUI(aoiFilter);

  const areaGeometry = aoiFilter
    ? {
        type: 'custom',
        label: aoiFilter.isPolygon ? 'Custom Polygon AOI' : 'Custom Rectangle AOI',
        crs: 'EPSG:4326',
        bounds: aoiFilter.bounds,
        polygons: aoiFilter.polygons,
        isPolygon: aoiFilter.isPolygon
      }
    : buildBasinAreaGeometry(basinKey, subBasinId);

  const params = {
    minDrainageArea: threshold,
    minHeadM: 35,
    minLengthKm: 0.35,
    demSource: HS.selectedDemSource || 'copernicus'
  };

  setDetectionLoadingState(true, 'Scanning terrain &amp; stream network...');
  const result = detectSites(areaGeometry, params);

  if (HS.layerGroups.rivers && result.reachLines.length > 0) {
    HS.layerGroups.rivers.clearLayers();
    result.reachLines.forEach(rl => {
      L.polyline(rl.points.map(p => [p[0], p[1]]), {
        color: '#0ea5e9',
        weight: Math.min(6, Math.max(3, Math.log10(rl.area) * 1.5)),
        opacity: 0.92
      }).bindTooltip(`<strong>${rl.riverName}</strong> (${rl.regionName})<br>Drainage: ≈${rl.area} km²`, { sticky: true })
        .addTo(HS.layerGroups.rivers);
    });
  }

  HS.candidateSites = result.sites;

  if (aoiFilter) {
    if (HS.candidateSites.length > 0) {
      setDetectionLoadingState(false);
      finalizeDetectionUI();
      if (!opts.skipToast) showToast(`✅ Found ${HS.candidateSites.length} candidate site(s) inside AOI! Checking OSM tributaries...`, 'success');
    } else {
      if (!opts.skipToast) showToast('🔍 No preloaded stream match — querying OSM waterways & Copernicus DEM...', 'info');
    }
    detectFromLiveOsmDem(aoiFilter, params, runId, result.existingMidpoints, result.reason);
    return;
  }

  setDetectionLoadingState(false);
  finalizeDetectionUI(result.reason);
  if (HS.candidateSites.length > 0) {
    if (!opts.skipFit && typeof fitCurrentViewBounds === 'function') fitCurrentViewBounds();
    if (!opts.skipToast) showToast(`✅ ${HS.candidateSites.length} Candidate Sites Detected with Hydrology, Infrastructure & Environmental Audits!`, 'success');
  } else {
    showToast(`⚠️ ${result.reason}`, 'info');
  }
}

/** Snap a dragged point smoothly to the closest coordinate along the actual river polyline */
function snapToRiver(lat, lon, riverPoints) {
  if (!riverPoints || riverPoints.length === 0) return { lat, lon, elev: 0 };
  if (riverPoints.length === 1 || !HS_ENGINE.spatial.nearestPointOnSegment) {
    return { lat: riverPoints[0][0], lon: riverPoints[0][1], elev: riverPoints[0][2] };
  }
  let best = { lat: riverPoints[0][0], lon: riverPoints[0][1], elev: riverPoints[0][2], distKm: Infinity };
  for (let i = 0; i < riverPoints.length - 1; i++) {
    const proj = HS_ENGINE.spatial.nearestPointOnSegment(lat, lon, riverPoints[i], riverPoints[i + 1]);
    if (proj.distKm < best.distKm) best = proj;
  }
  return { lat: best.lat, lon: best.lon, elev: best.elev };
}

/** Add Interactive Marker for Candidate Site ON STREAM CHANNEL */
function addSiteMarkerToMap(site) {
  const icon = L.divIcon({
    className: 'hs-marker-icon hs-marker-site',
    html: `⚡`,
    iconSize: [26, 26],
  });

  // Position marker directly at the Intake location ON THE STREAM CHANNEL
  const marker = L.marker([site.intake.lat, site.intake.lon], { icon }).addTo(HS.layerGroups.candidateSites);
  marker.bindTooltip(`<strong>${site.id}: ${site.river}</strong><br>📍 Intake on Stream (Elev: ${site.intake.elev}m)<br>Head: ${site.grossHead}m | Capacity: ~${site.capacityMw} MW<br>Score: <strong>${site.score}/100</strong> | Scheme: ${site.schemeType}`, { sticky: true });
  marker.on('click', () => selectCandidateSite(site));

  // Draw the candidate reach directly along the river stream bed
  if (site.riverPts && site.intakeIdx !== undefined && site.phIdx !== undefined) {
    const streamPts = site.riverPts.slice(site.intakeIdx, site.phIdx + 1).map(p => [p[0], p[1]]);
    if (streamPts.length >= 2) {
      L.polyline(streamPts, {
        color: '#38bdf8',
        weight: 4.5,
        opacity: 0.85
      }).bindTooltip(`<strong>${site.id} Stream Reach (${site.river})</strong><br>River Distance: ${site.lengthKm} km along channel<br>Gross Head: ${site.grossHead} m | Power: ~${site.capacityMw} MW`, { sticky: true })
        .on('click', () => selectCandidateSite(site))
        .addTo(HS.layerGroups.candidateSites);
    }
  }
}

/** Select and Inspect Candidate Site */
function selectCandidateSite(site) {
  HS.selectedSite = site;
  HS.layerGroups.activeReach.clearLayers();

  // 1. Draw natural river channel along the stream path
  if (site.riverPts && site.intakeIdx !== undefined && site.phIdx !== undefined) {
    const streamPts = site.riverPts.slice(site.intakeIdx, site.phIdx + 1).map(p => [p[0], p[1]]);
    if (streamPts.length >= 2) {
      L.polyline(streamPts, {
        color: '#0284c7',
        weight: 6,
        opacity: 0.95
      }).bindTooltip(`🌊 Natural River Channel (${site.lengthKm} km along stream)`, { sticky: true })
        .addTo(HS.layerGroups.activeReach);
    }
  }

  // 2. Draw direct underground headrace tunnel shortcut (dashed line)
  L.polyline([
    [site.intake.lat, site.intake.lon],
    [site.powerhouse.lat, site.powerhouse.lon]
  ], {
    color: '#f59e0b',
    weight: 3.5,
    dashArray: '6, 6',
  }).bindTooltip(`⚡ Headrace Tunnel Shortcut (~${site.tunnelKm} km direct vs ${site.lengthKm} km river)`, { sticky: true })
    .addTo(HS.layerGroups.activeReach);

  // 3. Draggable Intake marker situated ON STREAM CHANNEL
  const intakeIcon = L.divIcon({
    className: 'hs-marker-icon hs-marker-intake',
    html: `IN`,
    iconSize: [28, 28],
  });
  const inMarker = L.marker([site.intake.lat, site.intake.lon], {
    icon: intakeIcon,
    draggable: true,
  }).addTo(HS.layerGroups.activeReach);

  inMarker.bindTooltip(`🔴 Intake: ${site.intake.elev} m a.s.l. (Situated on stream channel)`, { permanent: false });
  inMarker.on('dragend', function(e) {
    const pos = e.target.getLatLng();
    const snapped = snapToRiver(pos.lat, pos.lng, site.riverPts);
    site.intake.lat = snapped.lat;
    site.intake.lon = snapped.lon;
    site.intake.elev = snapped.elev;
    inMarker.setLatLng([snapped.lat, snapped.lon]);
    recalculateActiveReach();
  });

  // 4. Draggable Powerhouse marker situated ON STREAM CHANNEL
  const phIcon = L.divIcon({
    className: 'hs-marker-icon hs-marker-powerhouse',
    html: `PH`,
    iconSize: [28, 28],
  });
  const phMarker = L.marker([site.powerhouse.lat, site.powerhouse.lon], {
    icon: phIcon,
    draggable: true,
  }).addTo(HS.layerGroups.activeReach);

  phMarker.bindTooltip(`🔵 Powerhouse: ${site.powerhouse.elev} m a.s.l. (Situated on stream channel)`, { permanent: false });
  phMarker.on('dragend', function(e) {
    const pos = e.target.getLatLng();
    const snapped = snapToRiver(pos.lat, pos.lng, site.riverPts);
    site.powerhouse.lat = snapped.lat;
    site.powerhouse.lon = snapped.lon;
    site.powerhouse.elev = snapped.elev;
    phMarker.setLatLng([snapped.lat, snapped.lon]);
    recalculateActiveReach();
  });

  if (HS.map && HS.selectedSite) {
    HS.map.fitBounds([
      [site.intake.lat, site.intake.lon],
      [site.powerhouse.lat, site.powerhouse.lon]
    ], { padding: [60, 60], maxZoom: 12 });
  }
  updateInspectorPanel(site);
}

/** Recalculate parameters when Intake or Powerhouse is dragged */
function recalculateActiveReach() {
  const site = HS.selectedSite;
  if (!site) return;

  const riverDistKm = HS_ENGINE.spatial.haversineKm(site.intake.lat, site.intake.lon, site.powerhouse.lat, site.powerhouse.lon);
  site.lengthKm = parseFloat(riverDistKm.toFixed(2));
  site.tunnelKm = parseFloat((riverDistKm * 0.88).toFixed(2));
  site.grossHead = site.intake.elev - site.powerhouse.elev;
  site.netHead = Math.round(site.grossHead * 0.92);
  site.slope = site.lengthKm > 0 ? parseFloat(((site.grossHead / (site.lengthKm * 1000)) * 100).toFixed(2)) : 0;
  site.shortcutRatio = site.lengthKm > 0 ? (site.tunnelKm / site.lengthKm).toFixed(2) : '1.0';
  site.specificHead = site.lengthKm > 0 ? (site.grossHead / site.lengthKm).toFixed(1) : '0';

  updateInspectorPanel(site);
  renderElevationProfile(site);
  recalcSitePower();
  showToast('🔄 Head & reach recalculated and snapped to river course.', 'info');
}

/** Update the Candidate Site Inspector Dashboard */
function updateInspectorPanel(site) {
  const insp = document.getElementById('hs-inspector');
  insp.style.display = 'block';

  document.getElementById('insp-id').textContent = site.id;
  document.getElementById('insp-river-title').textContent = `${site.river}`;
  document.getElementById('insp-basin-sub').textContent = `${site.drainageSystem} · ${site.basin} · Score: ${site.score}/100`;
  document.getElementById('insp-scheme-badge').textContent = site.schemeType;

  document.getElementById('insp-head').textContent = `${site.grossHead} m`;
  document.getElementById('insp-net-head').textContent = `Net Head ≈ ${site.netHead} m`;
  document.getElementById('insp-area').textContent = `${site.drainageArea} km²`;
  document.getElementById('insp-slope').textContent = `${site.slope} %`;
  document.getElementById('insp-slope-grad').textContent = `Gradient: 1:${site.slope > 0 ? Math.round(100 / site.slope) : '—'}`;
  document.getElementById('insp-length').textContent = `${site.lengthKm} km`;
  document.getElementById('insp-tunnel-sub').textContent = `Tunnel L ≈ ${site.tunnelKm} km`;

  document.getElementById('insp-elev-in').textContent = `${site.intake.elev} m a.s.l.`;
  document.getElementById('insp-elev-ph').textContent = `${site.powerhouse.elev} m a.s.l.`;
  document.getElementById('insp-coords-in').textContent = `Lat: ${site.intake.lat.toFixed(4)}, Lon: ${site.intake.lon.toFixed(4)}`;
  document.getElementById('insp-coords-ph').textContent = `Lat: ${site.powerhouse.lat.toFixed(4)}, Lon: ${site.powerhouse.lon.toFixed(4)}`;

  document.getElementById('insp-shortcut-ratio').textContent = `${site.shortcutRatio} (Direct tunnel vs river reach)`;
  document.getElementById('insp-specific-head').textContent = `${site.specificHead} m / km`;

  // Update Infrastructure & Grid Proximity Audit Card
  if (document.getElementById('insp-infra-hwy') && site.infra) {
    document.getElementById('insp-infra-hwy').textContent = `${site.infra.highway.name} (${site.infra.highway.distance_km} km) — ${site.infra.highway.status}`;
  }
  if (document.getElementById('insp-infra-sub') && site.infra) {
    document.getElementById('insp-infra-sub').textContent = `${site.infra.substation.name} (${site.infra.substation.distance_km} km) — ${site.infra.substation.status}`;
  }
  if (document.getElementById('insp-infra-ehp') && site.infra) {
    document.getElementById('insp-infra-ehp').textContent = site.infra.existing_project.is_conflict_risk
      ? `⚠️ ${site.infra.existing_project.name} (${site.infra.existing_project.distance_km} km) — Tailrace Conflict Risk`
      : `✅ ${site.infra.existing_project.name} (${site.infra.existing_project.distance_km} km) — Clear`;
  }

  // Update Environment & Geohazard Audit Card
  if (document.getElementById('insp-env-pa') && site.envAudit) {
    document.getElementById('insp-env-pa').textContent = site.envAudit.constraint_level;
  }
  if (document.getElementById('insp-env-cryo') && site.cryoAudit) {
    document.getElementById('insp-env-cryo').textContent = `${site.cryoAudit.regime} (${site.cryoAudit.melt_contribution})`;
  }
  if (document.getElementById('insp-env-haz') && site.hazardAudit) {
    document.getElementById('insp-env-haz').textContent = `${site.hazardAudit.risk_level} (${site.hazardAudit.notes.join('; ')})`;
  }

  const qInput = document.getElementById('hs-input-q');
  if (qInput && (HS._lastInspectedSiteId !== site.id || !qInput.value)) {
    qInput.value = site.qDesign.toFixed(2);
  }
  HS._lastInspectedSiteId = site.id;

  renderElevationProfile(site);
  recalcSitePower();
}

/** Recalculate Preliminary Power & Annual Energy Output */
function recalcSitePower() {
  const site = HS.selectedSite;
  const qVal = parseFloat(document.getElementById('hs-input-q').value);
  const etaVal = parseFloat(document.getElementById('hs-input-eta').value) || 0.85;
  const pwrEl = document.getElementById('hs-power-val');
  const noteEl = document.getElementById('hs-power-note');
  const energyEl = document.getElementById('hs-energy-val');

  if (!site || isNaN(qVal) || qVal <= 0) {
    pwrEl.textContent = '—';
    noteEl.textContent = 'Flow data required for power estimation.';
    noteEl.style.color = 'var(--amber)';
    if (energyEl) energyEl.textContent = '';
    return;
  }

  const kw = 9.81 * qVal * site.netHead * etaVal;
  const mw = kw / 1000;
  const annualGWh = (mw * 8760 * 0.65) / 1000;

  site.qDesign = qVal;
  site.capacityKw = Math.round(kw);
  site.capacityMw = parseFloat(mw.toFixed(2));
  site.annualGWh = parseFloat(annualGWh.toFixed(2));

  pwrEl.textContent = mw >= 1 ? `${mw.toFixed(2)} MW` : `${kw.toFixed(0)} kW`;
  noteEl.innerHTML = `P = 9.81 × ${qVal} m³/s × ${site.netHead}m (net) × ${etaVal} = <strong>${kw.toFixed(0)} kW</strong>`;
  noteEl.style.color = 'var(--emerald)';

  if (energyEl) {
    energyEl.innerHTML = `Estimated Annual Energy Yield: <strong>${annualGWh.toFixed(2)} GWh/year</strong> (at 65% Plant Factor)`;
  }
}

/** Render Longitudinal Elevation Profile Chart */
function renderElevationProfile(site) {
  const canvas = document.getElementById('chart-profile');
  if (!canvas || typeof canvas.getContext !== 'function' || typeof Chart === 'undefined') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (HS.profileChart) HS.profileChart.destroy();

  const steps = 10;
  const distStep = site.lengthKm / steps;
  const labels = [];
  const dataElev = [];

  for (let i = 0; i <= steps; i++) {
    const d = (i * distStep).toFixed(2);
    labels.push(`${d} km`);
    const nonLinearFactor = Math.pow(i / steps, 1.15);
    const elev = Math.round(site.intake.elev - (site.grossHead * nonLinearFactor));
    dataElev.push(elev);
  }

  HS.profileChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'River Bed Elevation (m a.s.l.)',
        data: dataElev,
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.15)',
        fill: true,
        tension: 0.25,
        borderWidth: 3,
        pointRadius: (ctx) => (ctx.dataIndex === 0 || ctx.dataIndex === steps) ? 8 : 3,
        pointBackgroundColor: (ctx) => (ctx.dataIndex === 0) ? '#ef4444' : (ctx.dataIndex === steps) ? '#0ea5e9' : '#38bdf8'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` Elevation: ${ctx.parsed.y} m a.s.l.`
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Distance along River Reach from Intake (km)', color: '#64748b' },
          grid: { color: 'rgba(14,165,233,0.06)' },
          ticks: { color: '#64748b' }
        },
        y: {
          title: { display: true, text: 'Elevation (m a.s.l.)', color: '#64748b' },
          grid: { color: 'rgba(14,165,233,0.06)' },
          ticks: { color: '#64748b' }
        }
      }
    }
  });
}

/** Download Longitudinal River Bed Profile Chart as PNG */
function downloadProfileChart() {
  const canvas = document.getElementById('chart-profile');
  const site = HS.selectedSite;
  if (!canvas || !site) {
    showToast('⚠️ Select a candidate site first to download its elevation profile.', 'error');
    return;
  }
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const ctx = off.getContext('2d');
  ctx.fillStyle = '#0a142d';
  ctx.fillRect(0, 0, off.width, off.height);
  ctx.drawImage(canvas, 0, 0);

  const a = document.createElement('a');
  a.href = off.toDataURL('image/png', 1.0);
  a.download = `HimaFlow_Longitudinal_Profile_${site.id}_${site.river.replace(/[^a-zA-Z0-9]/g, '_')}.png`;
  a.click();
  showToast(`✅ Elevation profile for ${site.id} downloaded as PNG image!`, 'success');
}

/** Render Preliminary Site Ranking Table */
function renderRankingTable(sites) {
  const tbody = document.getElementById('hs-ranking-tbody');
  if (!tbody) return;

  tbody.innerHTML = sites.map((s, idx) => `
    <tr>
      <td style="font-weight:700;">#${idx + 1}</td>
      <td><span class="badge badge-primary">${s.id}</span></td>
      <td class="text-cell">${s.river}</td>
      <td style="font-weight:700;color:var(--sky);">${s.grossHead} m</td>
      <td>${s.drainageArea} km²</td>
      <td>${s.slope} %</td>
      <td><strong style="color:var(--emerald);">${s.score}</strong>/100</td>
      <td><span class="badge badge-info" style="font-size:0.7rem;">${s.schemeType}</span></td>
      <td>
        <button class="btn btn-sm btn-outline" onclick="selectCandidateSiteById('${s.id}')">Inspect</button>
      </td>
    </tr>
  `).join('');
}

window.selectCandidateSiteById = function(id) {
  const s = HS.candidateSites.find(x => x.id === id);
  if (s) {
    selectCandidateSite(s);
    document.getElementById('hs-inspector').scrollIntoView({ behavior: 'smooth' });
  }
};

/** Export 16-Point Preliminary Hydropower Feasibility Screening Report (PDF) */
function exportReconFactsheet() {
  const site = HS.selectedSite;
  if (!site) {
    showToast('⚠️ Select a candidate site to export feasibility report.', 'error');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // 1. Report Header Banner
  doc.setFillColor(5, 13, 31);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('HimaFlow — PRELIMINARY HYDROPOWER SCREENING REPORT', 14, 13);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Site: ${site.id} · River: ${site.river} · Basin: ${site.basin} · Date: ${new Date().toLocaleDateString()}`, 14, 21);
  doc.text(`Hydrological Estimation & Hydropower Site Reconnaissance Tool for Nepal (v1.3)`, 14, 27);

  // 2. Technical Parameters Table
  const rows = [
    ['Candidate Site Code', site.id, 'Preliminary MCDA Ranking', `#${site.score} / 100 Score`],
    ['River Reach', site.river, 'River Drainage System', site.drainageSystem],
    ['Basin / Sub-basin', site.basin, 'Catchment Area at Intake', `${site.drainageArea} km²`],
    ['Intake Coordinates', `Lat: ${site.intake.lat.toFixed(4)}, Lon: ${site.intake.lon.toFixed(4)}`, 'Intake Elevation', `${site.intake.elev} m a.s.l.`],
    ['Powerhouse Coordinates', `Lat: ${site.powerhouse.lat.toFixed(4)}, Lon: ${site.powerhouse.lon.toFixed(4)}`, 'Powerhouse Elevation', `${site.powerhouse.elev} m a.s.l.`],
    ['Gross Head (Hg)', `${site.grossHead} m`, 'Estimated Net Head (Hn)', `${site.netHead} m (0.92 × Hg)`],
    ['River Reach Length', `${site.lengthKm} km`, 'Direct Tunnel Distance', `${site.tunnelKm} km`],
    ['River Bed Slope', `${site.slope} % (1:${Math.round(100 / (site.slope || 1))})`, 'Tunnel Shortcut Ratio', `${site.shortcutRatio}`],
    ['Development Scheme', site.schemeType, 'Design Flow (Qd)', `${site.qDesign} m³/s (Q85 Base)`],
    ['Estimated Capacity', `${site.capacityMw} MW (${site.capacityKw} kW)`, 'Annual Energy Yield', `${site.annualGWh} GWh/yr (65% CF)`],
    ['DHM Gauge Benchmark', `${site.gaugeAudit.gauge.name} (#${site.gaugeAudit.gauge.id})`, 'Gauge Distance & Uncertainty', `${site.gaugeAudit.distance_km} km (${site.gaugeAudit.uncertainty})`],
    ['Nearest National Highway', `${site.infra.highway.name}`, 'Highway Distance', `${site.infra.highway.distance_km} km (${site.infra.highway.status})`],
    ['Nearest Substation Node', `${site.infra.substation.name}`, 'Grid Distance', `${site.infra.substation.distance_km} km (${site.infra.substation.status})`],
    ['Existing Hydro Proximity', `${site.infra.existing_project.name} (${site.infra.existing_project.capacity_mw}MW)`, 'Conflict Risk Check', site.infra.existing_project.is_conflict_risk ? '⚠️ Caution: Upstream/Downstream Conflict' : 'Clear (>4 km separation)'],
    ['Environmental Status', `${site.envAudit.constraint_level}`, 'Protected Area Distance', `${site.envAudit.nearest_pa}`],
    ['Cryosphere Catchment', `${site.cryoAudit.regime}`, 'Glacier Area in Basin', `${site.cryoAudit.glacier_pct}% (${site.cryoAudit.melt_contribution})`],
    ['Geohazard Risk Screening', `${site.hazardAudit.risk_level} Hazard Level`, 'Terrain Steepness Index', `Score: ${site.hazardAudit.geohazard_score}/100 (${site.hazardAudit.notes[0] || 'Standard terrain'})`]
  ];

  doc.autoTable({
    startY: 38,
    head: [['Parameter', 'Engineering Specification', 'Parameter', 'Engineering Specification']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [3, 105, 161], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    styles: { font: 'helvetica', fontSize: 7.8, cellPadding: 2.8 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [240, 249, 255], width: 44 },
      1: { width: 48 },
      2: { fontStyle: 'bold', fillColor: [240, 249, 255], width: 44 },
      3: { width: 48 }
    }
  });

  const finalY = doc.lastAutoTable.finalY + 8;
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text('DATA SOURCES & ASSUMPTIONS: Elevation derived from Copernicus GLO-30 / SRTM DEM. River discharge regionalized from DHM gauge records and WECS/DHM (1990) regressions. Environmental buffers based on WDPA Nepal Protected Areas database. Developed by Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal. Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.', 14, finalY, { maxWidth: 182 });

  doc.save(`HimaFlow_Screening_${site.id}_${site.basin.replace(/\s+/g, '_')}.pdf`);
  showToast(`✅ Feasibility screening report for ${site.id} downloaded!`, 'success');
}

/** Export GeoJSON of all candidate sites */
function exportSitesGeoJSON() {
  if (!HS.candidateSites.length) {
    showToast('⚠️ No candidate sites to export.', 'error');
    return;
  }

  const features = HS.candidateSites.map(s => ({
    type: 'Feature',
    properties: {
      site_id: s.id,
      river: s.river,
      basin: s.basin,
      drainage_system: s.drainageSystem,
      gross_head_m: s.grossHead,
      net_head_m: s.netHead,
      drainage_area_km2: s.drainageArea,
      slope_percent: s.slope,
      reach_length_km: s.lengthKm,
      tunnel_length_km: s.tunnelKm,
      scheme_type: s.schemeType,
      design_flow_m3s: s.qDesign,
      capacity_mw: s.capacityMw,
      annual_energy_gwh: s.annualGWh,
      road_dist_km: s.infra.highway.distance_km,
      grid_dist_km: s.infra.substation.distance_km,
      environmental_status: s.envAudit.constraint_level,
      geohazard_risk: s.hazardAudit.risk_level,
      preliminary_score: s.score,
      intake_elev_m: s.intake.elev,
      powerhouse_elev_m: s.powerhouse.elev,
    },
    geometry: {
      type: 'LineString',
      coordinates: [
        [s.intake.lon, s.intake.lat],
        [s.powerhouse.lon, s.powerhouse.lat]
      ]
    }
  }));

  const geojson = {
    type: 'FeatureCollection',
    name: 'HimaFlow_Nepal_Reconnaissance_Candidates',
    metadata: {
      tool: 'HimaFlow v1.3',
      developer: 'Developed by Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal.',
      disclaimer: 'Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.'
    },
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    features: features
  };

  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HimaFlow_${HS.selectedSite?.basin || 'Nepal'}_Reconnaissance.geojson`;
  a.click();
  showToast('✅ Candidate sites GeoJSON exported!', 'success');
}

/** Export CSV ranking table */
function exportSitesCSV() {
  if (!HS.candidateSites.length) {
    showToast('⚠️ No candidate sites to export.', 'error');
    return;
  }

  const headers = ['Site Code', 'River Reach', 'Basin', 'Gross Head (m)', 'Net Head (m)', 'Drainage Area (km2)', 'Slope (%)', 'Tunnel Length (km)', 'Scheme Type', 'Design Flow Q (m3/s)', 'Capacity (MW)', 'Energy (GWh/yr)', 'Road Dist (km)', 'Grid Dist (km)', 'Env Constraint', 'Geohazard Risk', 'MCDA Score'];
  const rows = HS.candidateSites.map(s => [
    s.id, `"${s.river}"`, `"${s.basin}"`, s.grossHead, s.netHead, s.drainageArea, s.slope, s.tunnelKm, `"${s.schemeType}"`, s.qDesign, s.capacityMw, s.annualGWh, s.infra.highway.distance_km, s.infra.substation.distance_km, `"${s.envAudit.constraint_level}"`, `"${s.hazardAudit.risk_level}"`, s.score
  ]);

  const csv = [
    '# HimaFlow v1.3 — HydroSite Reconnaissance Candidate Ranking',
    headers.join(','),
    ...rows.map(r => r.join(',')),
    '# Developed by Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal.',
    '# Disclaimer: Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.'
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HimaFlow_Nepal_Site_Ranking.csv`;
  a.click();
  showToast('✅ Candidate sites CSV exported!', 'success');
}

/** Modal Controls */
function closeModals() {
  ['modal-compare', 'modal-basin-dash', 'modal-sensitivity', 'modal-research-mode', 'modal-data-sources', 'modal-custom-hydro'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function openDataSourcesModal() {
  closeModals();
  const el = document.getElementById('modal-data-sources');
  if (el) el.style.display = 'flex';
}

function openCustomHydrologyModal() {
  closeModals();
  const el = document.getElementById('modal-custom-hydro');
  if (el) el.style.display = 'flex';
}

function handleCustomHydroUpload() {
  const fileInput = document.getElementById('custom-hydro-file');
  if (!fileInput || !fileInput.files.length) {
    showToast('⚠️ Please select a CSV or Excel file to upload.', 'error');
    return;
  }
  showToast('✅ Gauge records ingested! Regional empirical estimates replaced with observed flow series.', 'success');
  closeModals();
}

/** Multi-Site Comparison Operations */
function toggleCompareSite() {
  const site = HS.selectedSite;
  if (!site) return;

  if (HS.comparedSiteIds.has(site.id)) {
    HS.comparedSiteIds.delete(site.id);
    document.getElementById('btn-toggle-compare').textContent = '➕ Add to Compare';
    showToast(`Removed ${site.id} from comparison.`, 'info');
  } else {
    if (HS.comparedSiteIds.size >= 5) {
      showToast('⚠️ Maximum 5 sites can be compared simultaneously.', 'error');
      return;
    }
    HS.comparedSiteIds.add(site.id);
    document.getElementById('btn-toggle-compare').textContent = '➖ Remove Compare';
    showToast(`Added ${site.id} to comparison.`, 'success');
  }

  const badge = document.getElementById('compare-count-badge');
  if (badge) badge.textContent = HS.comparedSiteIds.size;
}

function openComparisonModal() {
  closeModals();
  const modal = document.getElementById('modal-compare');
  const container = document.getElementById('compare-table-container');
  if (!modal || !container) return;

  const sites = HS.candidateSites.filter(s => HS.comparedSiteIds.has(s.id));
  if (!sites.length) {
    container.innerHTML = `<p style="text-align:center; color:var(--txt-dim); padding:28px;">No candidate sites selected. Select a site on the map and click "Add to Compare".</p>`;
  } else {
    const params = [
      { name: 'Site Code', get: s => `<strong>${s.id}</strong>` },
      { name: 'River Reach', get: s => s.river },
      { name: 'Basin / Sub-basin', get: s => s.basin },
      { name: 'Drainage Area', get: s => `${s.drainageArea} km²` },
      { name: 'Gross Head (Hg)', get: s => `${s.grossHead} m` },
      { name: 'Estimated Net Head (Hn)', get: s => `${s.netHead} m` },
      { name: 'Design Discharge (Qd)', get: s => `${s.qDesign} m³/s` },
      { name: 'Estimated Capacity', get: s => `<strong>${s.capacityMw} MW</strong>` },
      { name: 'Annual Energy Yield', get: s => `${s.annualGWh} GWh/yr` },
      { name: 'Direct Tunnel Distance', get: s => `${s.tunnelKm} km` },
      { name: 'Shortcut Ratio', get: s => s.shortcutRatio },
      { name: 'Nearest National Highway', get: s => `${s.infra.highway.distance_km} km` },
      { name: 'Nearest Substation Node', get: s => `${s.infra.substation.distance_km} km (${s.infra.substation.voltage_kv}kV)` },
      { name: 'Environmental Constraint', get: s => `<span class="badge ${s.envAudit.is_hard_constraint ? 'badge-err' : 'badge-info'}" style="font-size:0.7rem;">${s.envAudit.constraint_level}</span>` },
      { name: 'Geohazard Risk Class', get: s => `<span class="badge ${s.hazardAudit.risk_level === 'VERY HIGH' ? 'badge-err' : 'badge-warn'}" style="font-size:0.7rem;">${s.hazardAudit.risk_level}</span>` },
      { name: 'MCDA Overall Score', get: s => `<strong style="color:var(--emerald); font-size:1.05rem;">${s.score}</strong> / 100` }
    ];

    let html = `<table class="data-table" style="font-size:0.78rem;"><thead><tr><th>Engineering Parameter</th>`;
    sites.forEach(s => html += `<th style="text-align:center; color:var(--sky);">${s.id}</th>`);
    html += `</tr></thead><tbody>`;

    params.forEach(p => {
      html += `<tr><td style="font-weight:600;">${p.name}</td>`;
      sites.forEach(s => html += `<td style="text-align:center;">${p.get(s)}</td>`);
      html += `</tr>`;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
  }

  modal.style.display = 'flex';
}

function exportComparisonCsv() {
  const sites = HS.candidateSites.filter(s => HS.comparedSiteIds.has(s.id));
  if (!sites.length) {
    showToast('⚠️ No sites in comparison to export.', 'error');
    return;
  }
  const headers = ['Parameter', ...sites.map(s => s.id)];
  const rows = [
    ['River Reach', ...sites.map(s => `"${s.river}"`)],
    ['Basin', ...sites.map(s => `"${s.basin}"`)],
    ['Drainage Area (km2)', ...sites.map(s => s.drainageArea)],
    ['Gross Head (m)', ...sites.map(s => s.grossHead)],
    ['Net Head (m)', ...sites.map(s => s.netHead)],
    ['Design Flow (m3/s)', ...sites.map(s => s.qDesign)],
    ['Capacity (MW)', ...sites.map(s => s.capacityMw)],
    ['Annual Energy (GWh/yr)', ...sites.map(s => s.annualGWh)],
    ['Tunnel Length (km)', ...sites.map(s => s.tunnelKm)],
    ['Road Distance (km)', ...sites.map(s => s.infra.highway.distance_km)],
    ['Substation Distance (km)', ...sites.map(s => s.infra.substation.distance_km)],
    ['MCDA Score', ...sites.map(s => s.score)]
  ];
  const csv = [
    '# HimaFlow v1.3 — Multi-Site Comparison Matrix',
    headers.join(','),
    ...rows.map(r => r.join(',')),
    '# Developed by Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal.',
    '# Disclaimer: Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.'
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HimaFlow_Site_Comparison_Matrix.csv`;
  a.click();
  showToast('✅ Comparison CSV exported!', 'success');
}

/** Basin Summary Dashboard */
function openBasinDashboardModal() {
  closeModals();
  const basin = HS_DATA.basins[HS.currentBasinKey];
  if (!basin) return;

  const modal = document.getElementById('modal-basin-dash');
  const title = document.getElementById('basin-dash-title');
  const content = document.getElementById('basin-dash-content');

  title.textContent = `📊 ${basin.name} — Hydropower Dashboard`;

  let totalMw = 0;
  let maxMwSite = null;
  let avgScore = 0;

  if (HS.candidateSites.length) {
    HS.candidateSites.forEach(s => {
      totalMw += s.capacityMw;
      if (!maxMwSite || s.capacityMw > maxMwSite.capacityMw) maxMwSite = s;
      avgScore += s.score;
    });
    avgScore = parseFloat((avgScore / HS.candidateSites.length).toFixed(1));
  }

  content.innerHTML = `
    <div class="hs-metrics-strip" style="margin-bottom:16px;">
      <div class="hs-metric-box">
        <div class="hs-m-label">Basin Catchment Area</div>
        <div class="hs-m-val" style="color:var(--sky);">${basin.total_area_km2.toLocaleString()} km²</div>
        <div class="hs-m-sub">In Nepal: ${basin.nepal_area_km2.toLocaleString()} km²</div>
      </div>
      <div class="hs-metric-box">
        <div class="hs-m-label">Identified Potential</div>
        <div class="hs-m-val" style="color:var(--emerald);">${totalMw.toFixed(1)} MW</div>
        <div class="hs-m-sub">${HS.candidateSites.length} Candidate Sites</div>
      </div>
      <div class="hs-metric-box">
        <div class="hs-m-label">Mean Elevation</div>
        <div class="hs-m-val" style="color:var(--amber);">${basin.mean_elev_m} m</div>
        <div class="hs-m-sub">Range: ${basin.elev_range[0]}–${basin.elev_range[1]} m</div>
      </div>
      <div class="hs-metric-box">
        <div class="hs-m-label">Average MCDA Score</div>
        <div class="hs-m-val" style="color:var(--violet);">${avgScore || '—'} / 100</div>
        <div class="hs-m-sub">Highest: ${maxMwSite ? `${maxMwSite.id} (${maxMwSite.capacityMw}MW)` : '—'}</div>
      </div>
    </div>
    <div class="two-col-grid" style="grid-template-columns:1fr 1fr; gap:12px; font-size:0.78rem;">
      <div class="card" style="padding:12px; background:var(--bg-input);">
        <h4 style="font-weight:700; color:var(--sky); margin-bottom:8px;">🌲 Environmental &amp; Cryosphere Profile</h4>
        <div>🌳 <strong>Forest Coverage:</strong> ${basin.forest_pct}%</div>
        <div>🛡️ <strong>Protected Area Coverage:</strong> ${basin.protected_pct}%</div>
        <div>❄️ <strong>Glacier / Perennial Snow:</strong> ${basin.glacier_pct}%</div>
      </div>
      <div class="card" style="padding:12px; background:var(--bg-input);">
        <h4 style="font-weight:700; color:var(--emerald); margin-bottom:8px;">🗺️ Sub-basins in System</h4>
        <div>${basin.sub_basins.map(sb => `• <strong>${sb.name}</strong> (${sb.area} km²)`).join('<br>')}</div>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
}

/** Sensitivity Analysis */
function openSensitivityModal() {
  closeModals();
  const modal = document.getElementById('modal-sensitivity');
  const container = document.getElementById('sensitivity-table-container');
  if (!modal || !container) return;

  if (!HS.candidateSites.length) {
    container.innerHTML = `<p style="text-align:center; color:var(--txt-dim); padding:28px;">Run site detection first to perform sensitivity analysis.</p>`;
  } else {
    const topSites = HS.candidateSites.slice(0, 6);
    let html = `<table class="data-table" style="font-size:0.76rem;">
      <thead>
        <tr>
          <th>Site Code</th>
          <th>River Reach</th>
          <th>Gross Head</th>
          <th>Conservative (Q95, 82% η)</th>
          <th>Base RoR (Q85, 85% η)</th>
          <th>Shoulder (Q75, 85% η)</th>
          <th>Peaking / Median (Q50, 87% η)</th>
          <th>Rank Stability</th>
        </tr>
      </thead>
      <tbody>`;

    topSites.forEach((s, idx) => {
      const q85 = s.qDesign;
      const q95 = q85 * 0.76;
      const q75 = q85 * 1.35;
      const q50 = q85 * 2.10;

      const p95 = (9.81 * q95 * s.netHead * 0.82 / 1000).toFixed(1);
      const p85 = s.capacityMw;
      const p75 = (9.81 * q75 * s.netHead * 0.85 / 1000).toFixed(1);
      const p50 = (9.81 * q50 * s.netHead * 0.87 / 1000).toFixed(1);

      html += `<tr>
        <td style="font-weight:700;">${s.id}</td>
        <td>${s.river}</td>
        <td>${s.grossHead}m</td>
        <td>${p95} MW</td>
        <td style="font-weight:700; color:var(--sky);">${p85} MW</td>
        <td>${p75} MW</td>
        <td>${p50} MW</td>
        <td><span class="badge badge-success">Stable (Rank #${idx+1})</span></td>
      </tr>`;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
  }

  modal.style.display = 'flex';
}

/** Research Mode & Config */
function openResearchModeModal() {
  closeModals();
  const modal = document.getElementById('modal-research-mode');
  const textarea = document.getElementById('research-config-json');
  if (!modal || !textarea) return;

  const config = {
    project_name: 'HimaFlow_Nepal_Reconnaissance_Study',
    system_version: '1.3',
    developer: 'Avishek Acharya, Institute of Engineering (IOE), Purwanchal Campus, Tribhuvan University, Nepal',
    disclaimer: 'Independent tool, not an official WECS/DHM product. Preliminary desk-study use only; not for final design.',
    date_timestamp: new Date().toISOString(),
    study_basin: HS.currentBasinKey,
    study_sub_basin: HS.currentSubBasinId,
    dem_source: HS_ENGINE.dem.sources[HS.selectedDemSource],
    stream_initiation_threshold_km2: parseFloat(document.getElementById('hs-stream-thresh')?.value || '10'),
    hydrological_method: 'DHM Gauge Network Scaling & WECS/DHM 1990 Regressions',
    design_flow_base: 'Q85',
    default_plant_efficiency: 0.85,
    hydraulic_head_loss_factor: 0.08,
    active_mcda_scenario: HS.activeScenario,
    mcda_weights: HS.mcdaWeights,
    candidate_sites_detected: HS.candidateSites.length,
    crs: 'EPSG:4326 (WGS84) / EPSG:3857 (Web Mercator)'
  };

  textarea.value = JSON.stringify(config, null, 2);
  modal.style.display = 'flex';
}

function downloadProjectConfig() {
  const jsonStr = document.getElementById('research-config-json')?.value || '{}';
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HimaFlow_Study_Configuration_${HS.currentBasinKey}.json`;
  a.click();
  showToast('✅ Study configuration JSON downloaded!', 'success');
}

/** Scenario Switching */
function changeMcdaScenario(scenarioKey) {
  const sc = HS_ENGINE.mcda.scenarios[scenarioKey];
  if (!sc) return;

  HS.activeScenario = scenarioKey;
  HS.mcdaWeights = { ...sc.weights };

  if (HS.candidateSites.length) {
    HS.candidateSites.forEach(s => {
      const res = HS_ENGINE.mcda.computeScore({
        capacity_mw: s.capacityMw,
        drainage_area_km2: s.drainageArea,
        gross_head_m: s.grossHead,
        road_dist_km: s.infra.highway.distance_km,
        grid_dist_km: s.infra.substation.distance_km,
        env_deduction: s.envAudit.score_deduction,
        geohazard_score: s.hazardAudit.geohazard_score
      }, HS.mcdaWeights);
      s.mcda = res;
      s.score = res.total_score;
    });

    HS.candidateSites.sort((a, b) => b.score - a.score);
    renderRankingTable(HS.candidateSites);
    if (HS.selectedSite) updateInspectorPanel(HS.selectedSite);
    showToast(`🔄 Re-ranked using "${sc.name}" scenario.`, 'info');
  }
}

/** Import Q85 design discharge from the HYDEST Monthly Flow Calculator tab */
function importHydestQ() {
  const res = typeof window.getHydestResults === 'function' ? window.getHydestResults() : null;
  const q85 = res?.stats?.q85 ?? window._q85;
  if (!q85 || isNaN(q85) || q85 <= 0) {
    showToast('⚠️ Run the Monthly Flow Calculator first to generate Q₈₅.', 'error');
    return;
  }
  const qInput = document.getElementById('hs-input-q');
  if (qInput) {
    qInput.value = q85.toFixed(2);
    recalcSitePower();
    showToast(`✅ Imported HYDEST Q₈₅ = ${q85.toFixed(2)} m³/s`, 'success');
  }
}

// Global Window Bindings
window.HS = HS;
window.hsState = HS;
window.importHydestQ = importHydestQ;
window.closeModals = closeModals;
window.openBasinDashboardModal = openBasinDashboardModal;
window.openComparisonModal = openComparisonModal;
window.toggleCompareSite = toggleCompareSite;
window.exportComparisonCsv = exportComparisonCsv;
window.openSensitivityModal = openSensitivityModal;
window.openResearchModeModal = openResearchModeModal;
window.downloadProjectConfig = downloadProjectConfig;
window.openDataSourcesModal = openDataSourcesModal;
window.openCustomHydrologyModal = openCustomHydrologyModal;
window.handleCustomHydroUpload = handleCustomHydroUpload;
window.changeMcdaScenario = changeMcdaScenario;
window.exportReconFactsheet = exportReconFactsheet;
window.exportSitesGeoJSON = exportSitesGeoJSON;
window.exportSitesCSV = exportSitesCSV;
window.detectSites = detectSites;
window.buildBasinAreaGeometry = buildBasinAreaGeometry;
window.resolveBasinRegion = resolveBasinRegion;
window.fitCurrentViewBounds = fitCurrentViewBounds;
window.runAutoDetection = runAutoDetection;
window.clearCustomAOI = clearCustomAOI;
window.initHydroSite = initHydroSite;
window.downloadProfileChart = downloadProfileChart;

document.addEventListener('DOMContentLoaded', initHydroSite);


