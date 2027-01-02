// Writes cities/<city>/js/geodata.js: a city's geography in its 1:1 world frame from OpenStreetMap
// (tools/city/fetch.mjs downloads the layers). Adapted from zz85/slop-singapore (MIT).
// usage: node --max-old-space-size=8192 tools/city/build.mjs <city> [out.js]
//
// Output (GEO, version 2): x = grid east, z = grid south (north = -z), 1 unit = 1 m, origin at the city's origin point,
// axes turned frame.bearingDeg from true north. Polygons & polylines are flat [x0, z0, x1, z1, ...] arrays.
//   extent      the corners of the area built in detail
//   land        land masses (coastline land minus inland water): [outline, ...holes] each; water [{ name, ring }] the
//               inland water bodies
//   parks       [{ name, kind, rings }]
//   beaches     [ring, ...] where the config asks for them
//   minarets    [x, z, height, ...] where the config asks for them
//   roadGraph   street centreline graph (tools/city/graph.mjs) of the vehicle roads at every level; each link ends with
//               [class index (roadGraph.classes), level (0 at grade, > 0 viaducts, < 0 tunnels), over water (1: a
//               bridge carrying its street across water at grade)]
//   blocks      the curb islands: [outline, park share, park name]
//   districts   [{ name, style, x, z, r }] building styles by neighbourhood (nearest centre within r), places [{ id, name,
//               sub, x, z }] teleport destinations & landmarks, labels [{ name, x, z, kind }] map labels (the config's)
//   trees       { shapes, credit, xz: [dx, dz (dm) from the tree before, ...], heights (m), shape: [index into shapes] }
//               the city's trees (or null)
//   vehicles    the city's vehicle liveries (js/city-common.js vehiclesFor), from its config
//   rails       [nodes [x, z, ...], [[node a, node b, level, inner points], ...]] (dm) the railway tracks above ground (or null)
//   terrain     { near, far } a hilly city's height grids (tools/city/terrain.mjs; or null)
//   lawns       the land inside the blocks' property lines: [points, then each point's dx dz (dm) from the one before
//               (a ring's first from the previous ring's first), ...]
//   signals     [x, z, ...] the mapped traffic signals
//   buildings   { types, colours, roofs, data: [rings, top dm, bottom dm, type index, wall colour index (-1 unknown),
//               finish (appearance()), roof shape index, roof colour index, year (0 unknown), shop, per ring: points, then each point's dx dz (dm)
//               from the one before, a ring's first from the previous ring's first, ...] } OpenStreetMap's buildings &
//               building parts (or null: generated on the lots)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCity, dataDir } from './config.mjs';
import { appearance, FINISHES, ROOFS } from './appearance.mjs';
import { makeFrame, gridBearing } from './frame.mjs';
import { bbox, centroid, pointInRing, rdp, rdpRing, ringArea } from './geom.mjs';
import { openFootprints } from './footprints.mjs';
import { extractBlocks, parkCoverage } from './blocks.mjs';
import { createGraph } from './graph.mjs';
import { openHeights, HEIGHTS_CREDIT } from './heights.mjs';
import { openElevation, terrainGrids } from './terrain.mjs';
import { areaPolygons, areaRings, coastLand, num, streetPieces, traceRegions, yes as yesTag, VEHICLE_CLASSES } from './osm.mjs';

/** The part of a ring inside a box */
function cutToBox(ring, x0, z0, x1, z1) {
  for (const [axis, line, sign] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    ring = ring.flatMap((a, i) => {
      const b = ring[(i + 1) % ring.length], da = (a[axis] - line) * sign, db = (b[axis] - line) * sign, t = da / (da - db);
      return [...(da >= 0 ? [a] : []), ...(da * db < 0 ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]] : [])];
    });
  }
  return ring;
}

const log = (...a) => console.log('[city]', ...a);
const q = (v) => Math.round(v * 10) / 10;
const flat = (pts) => pts.flatMap(([x, z]) => [q(x), q(z)]);

// Street classes whose carriageways bound blocks, and those the drivable graph keeps
const BLOCK_CLASSES = new Set([...VEHICLE_CLASSES.filter((c) => c !== 'service'), 'pedestrian']);
const GRAPH_CLASSES = VEHICLE_CLASSES.filter((c) => c !== 'service');

// A ring with the raster's staircases (axis-aligned steps of a cell or two) drawn as the slopes they stand for
function smoothStairs(ring) {
  const n = ring.length;
  const step = (i) => {
    const a = ring[i % n], b = ring[(i + 1) % n];
    const dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[1] - a[1]);
    return Math.min(dx, dz) < 0.05 ? Math.max(dx, dz) : Infinity;
  };
  const stair = ring.map((_, i) => {
    const before = step(i + n - 1), after = step(i);
    return Math.min(before, after) <= 2.1 && Math.max(before, after) <= 14;
  });
  const out = [];
  for (let i = 0; i < n; i++) {
    if (!stair[i]) out.push(ring[i]);
    if (stair[i] && stair[(i + 1) % n]) out.push([(ring[i][0] + ring[(i + 1) % n][0]) / 2, (ring[i][1] + ring[(i + 1) % n][1]) / 2]);
  }
  return out.length > 3 ? rdpRing(out, 0.35) : ring;
}

// `city`: a config (tools/city/cities/*.mjs) or its id; `data`: the downloads' directory (default: dataDir(city))
export async function buildCity(cityOrId, { out, data } = {}) {
  const city = typeof cityOrId === 'string' ? await loadCity(cityOrId) : cityOrId;
  const dir = data || dataDir(city);
  const load = (layer) => JSON.parse(fs.readFileSync(path.join(dir, `osm_${layer}.json`), 'utf8')).elements;
  const roadsOSM = load('roads').filter((e) => !city.withoutStreets?.test(e.tags?.name || ''));
  const coastOSM = load('coast');
  const waterOSM = load('water');
  const parksOSM = load('parks');
  const points = load('points').filter((e) => e.tags);
  log(`${city.name}: ${roadsOSM.length} highway ways, ${coastOSM.length} coastline ways, ${waterOSM.length} water & ${parksOSM.length} park areas`);

  // --- Frame -----------------------------------------------------------------------------------------------------------
  const frame = makeFrame({ lat0: city.origin.lat, lon0: city.origin.lon });
  const [S, Wd, N, E] = city.detail;
  const inDetailLL = (lon, lat) => lat > S && lat < N && lon > Wd && lon < E;
  if (city.bearing === 'auto') {
    const segs = [];
    for (const e of roadsOSM) {
      const t = e.tags || {};
      if (e.type !== 'way' || !e.geometry || !GRAPH_CLASSES.includes(t.highway) || /_link$/.test(t.highway) || t.bridge || t.tunnel) continue;
      for (let i = 0; i + 1 < e.geometry.length; i++) {
        const a = e.geometry[i], b = e.geometry[i + 1];
        if (inDetailLL(a.lon, a.lat)) segs.push([a.lon, a.lat, b.lon, b.lat]);
      }
    }
    frame.theta = gridBearing(frame, segs);
  } else {
    frame.theta = ((city.bearing || 0) * Math.PI) / 180;
  }
  const { toWorld } = frame;
  const bearingDeg = Math.round(((frame.theta * 180) / Math.PI) * 100) / 100;
  log(`frame: origin ${city.origin.label} (${city.origin.lat}, ${city.origin.lon}), bearing ${bearingDeg}°`);
  const box = (s, w, n, e) => [toWorld(w, n), toWorld(e, n), toWorld(e, s), toWorld(w, s)];
  const detail = box(S, Wd, N, E);
  const m = city.margin;
  const fetched = box(S - m, Wd - m, N + m, E + m);
  const fb = bbox(fetched);
  const X0 = Math.floor(fb.x0), X1 = Math.ceil(fb.x1), Z0 = Math.floor(fb.z0), Z1 = Math.ceil(fb.z1);

  // --- Land & water (2 m) ----------------------------------------------------------------------------------------------
  const land = coastLand(coastOSM, toWorld, fetched, 2);
  const elevation = city.elevation ? openElevation(city, dir) : null;
  // Ponds and reservoirs up on the hills are left out: all water in the game lies at the same level
  const uphill = (ring) => {
    if (!elevation) return false;
    const heights = ring.filter(([x, z]) => pointInRing(x, z, fetched)).map((p) => elevation.near(...frame.toLonLat(...p))).sort((a, b) => a - b);
    return heights[heights.length >> 1] > (city.elevation.sea ?? 3) + 8;
  };
  const water = [];
  for (const e of waterOSM) {
    const t = e.tags || {};
    if (yesTag(t.covered) || yesTag(t.tunnel) || t.water === 'wastewater') continue;
    for (const { outer, holes } of areaPolygons(e, toWorld, 50)) {
      if (uphill(outer)) continue;
      land.fillRing(outer, 0);
      for (const island of holes) land.fillRing(island, 1);
      // (a lake as big as a sea is only its shore here)
      if (Math.abs(ringArea(outer)) >= 400 && Math.abs(ringArea(outer)) < 1e8) water.push({ name: t.name || '', ring: rdpRing(outer, 0.8) });
    }
  }
  // Piers wide enough to walk and drive on are land
  for (const e of load('piers')) {
    for (const ring of areaRings(e, toWorld, 600)) land.fillRing(ring, 1);
  }
  const [ox, oz] = toWorld(city.origin.lon, city.origin.lat);
  const landAt = (x, z) => land.d[Math.floor((z - land.z0) / land.res) * land.w + Math.floor((x - land.x0) / land.res)];
  if (!landAt(ox, oz)) throw new Error(`the origin (${city.origin.label}) came out as water: check the coastline data`);
  let landCells = 0;
  for (const v of land.d) landCells += v;
  const landRegions = traceRegions(land, 2000);
  log(`land: ${((landCells * 4) / 1e6).toFixed(2)} km² in the fetched box, ${landRegions.length} outlines with ${landRegions.reduce((t, r) => t + r.holes.length, 0)} holes; ${water.length} inland water bodies`);

  // Buildable: land more than `strip` m from water (or the data's edge)
  const buildable = new Uint8Array(land.d.length);
  let terrain = null;
  let onCliff = () => false; // on the walls of the raised summits, where nothing stands (terrain.mjs)
  {
    const toWater = land.edt((v) => v === 0);
    if (elevation) {
      const metresToWater = (x, z) => {
        const i = Math.floor((x - land.x0) / land.res), j = Math.floor((z - land.z0) / land.res);
        const k = Math.max(0, Math.min(land.h - 1, j)) * land.w + Math.max(0, Math.min(land.w - 1, i));
        return Math.sqrt(toWater[k]) * land.res;
      };
      const grids = terrainGrids(city, { elevation, frame, bounds: { x0: X0, z0: Z0, x1: X1, z1: Z1 }, toWater: metresToWater });
      terrain = grids.packed;
      const { near } = grids;
      const heightAt = (at) => {
        const [x, z] = toWorld(at[1], at[0]);
        return near.values[Math.round((z - near.z0) / near.cell) * near.w + Math.round((x - near.x0) / near.cell)];
      };
      if (city.elevation.peaks) onCliff = (x, z) => {
        const at = (i, j) => near.values[Math.max(0, Math.min(near.h - 1, Math.round((z - near.z0) / near.cell) + j)) * near.w + Math.max(0, Math.min(near.w - 1, Math.round((x - near.x0) / near.cell) + i))];
        return Math.hypot(at(1, 0) - at(-1, 0), at(0, 1) - at(0, -1)) / (2 * near.cell) > 0.85;
      };
      let steepest = 0;
      for (let k = 1; k < near.values.length; k++) if (k % near.w) steepest = Math.max(steepest, Math.abs(near.values[k] - near.values[k - 1]) / near.cell);
      log(`terrain: ${near.w} x ${near.h} heights every ${near.cell} m, up to ${near.values.reduce((a, b) => Math.max(a, b), 0).toFixed(0)} m, steepest ${(steepest * 100).toFixed(0)}%; ${terrain.far.w} x ${terrain.far.h} around`);
      log(`  ${city.places.map((p) => `${p.name} ${heightAt(p.at).toFixed(0)}`).join(', ')}`);
    }
    const rc = (city.strip / land.res) ** 2;
    for (let k = 0; k < buildable.length; k++) buildable[k] = land.d[k] && toWater[k] > rc ? 1 : 0;
  }

  // --- Streets -----------------------------------------------------------------------------------------------------------
  const pieces = streetPieces(roadsOSM, toWorld, (t) => BLOCK_CLASSES.has(t.highway));
  const roads = [];
  for (const p of pieces) {
    if (p.level !== 0) continue;
    for (let i = 0; i + 1 < p.pts.length; i++) roads.push({ x0: p.pts[i][0], z0: p.pts[i][1], x1: p.pts[i + 1][0], z1: p.pts[i + 1][1], r: p.w / 2 });
  }
  log(`${pieces.length} street pieces between junctions; ${roads.length} at-grade carriageway segments bound blocks`);

  // --- Blocks (1 m) ------------------------------------------------------------------------------------------------------
  // Tree placement checks mapped footprints directly. Only generated buildings need the lot subdivision.
  const mappedBuildings = fs.existsSync(path.join(dir, 'osm_buildings.json'));
  const { blocks: all, raster: R, labels: lab } = extractBlocks({
    x0: X0, z0: Z0, x1: X1, z1: Z1, res: 1, sidewalk: city.sidewalk, roads, lawns: true, lots: !mappedBuildings, log,
    fillLand: (r) => {
      for (let j = 0; j < r.h; j++) {
        const jj = Math.floor((r.z0 + j + 0.5 - land.z0) / land.res);
        if (jj < 0 || jj >= land.h) continue;
        for (let i = 0; i < r.w; i++) {
          const ii = Math.floor((r.x0 + i + 0.5 - land.x0) / land.res);
          if (ii >= 0 && ii < land.w && buildable[jj * land.w + ii]) r.d[j * r.w + i] = 1;
        }
      }
    }
  });
  const blocks = all.filter((b) => pointInRing(...centroid(b.poly), fetched));
  for (const b of blocks) if (!b.rect) b.poly = smoothStairs(b.poly);
  log(`${blocks.length} blocks inside the fetched area (${blocks.filter((b) => b.rect).length} rectangular)`);

  // --- Parks -------------------------------------------------------------------------------------------------------------
  const parks = [];
  for (const e of parksOSM) {
    const t = e.tags || {};
    if (t.access === 'private' || t.access === 'no') continue;
    const rings = areaRings(e, toWorld, 300);
    if (rings.length) parks.push({ name: t.name || '', kind: t.leisure || t.landuse, rings });
  }
  parkCoverage(blocks, R, lab, parks);
  const beaches = city.beaches ? load('beaches').flatMap((e) => areaRings(e, toWorld, 400)).map((r) => flat(rdpRing(r, 0.8))) : null;
  if (beaches) log(`${beaches.length} beaches`);
  log(`${parks.length} parks; ${blocks.filter((b) => b.park > 0.6).length} blocks mostly park`);

  // --- Road graph --------------------------------------------------------------------------------------------------------
  const g = createGraph();
  const classIds = new Map(GRAPH_CLASSES.map((c, i) => [c, i]));
  // Share of a polyline over water (every 2 m)
  const overWater = (pts) => {
    let n = 0, wet = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const steps = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2));
      for (let s = 0; s < steps; s++) {
        const x = ax + ((bx - ax) * (s + 0.5)) / steps, z = az + ((bz - az) * (s + 0.5)) / steps;
        n++;
        if (!landAt(x, z)) wet++;
      }
    }
    return n ? wet / n : 0;
  };
  let waterBridges = 0;
  for (const p of streetPieces(roadsOSM, toWorld, (t) => classIds.has(t.highway))) {
    if (!p.pts.some((pt) => pointInRing(pt[0], pt[1], fetched))) continue;
    const a = g.nodeByKey(p.nodes[0], ...p.pts[0]);
    const b = g.nodeByKey(p.nodes[p.nodes.length - 1], ...p.pts[p.pts.length - 1]);
    if (a === b && p.pts.length < 3) continue;
    // a bridge mostly over water carries its street across at grade (on a deck); one over land is a viaduct
    // (`lowBridges`: a city whose bridges all lie at grade, however short)
    const wet = p.level > 0 && overWater(p.pts) >= (city.lowBridges ? 0.02 : 0.4) ? 1 : 0;
    if (city.lowBridges && p.level > 0) p.level = 0;
    waterBridges += wet;
    g.addLink(a, b, p.name, p.w, p.lanes, p.dir, rdp(p.pts, 0.4), [classIds.get(p.cls), wet ? 0 : p.level, wet]);
  }
  const roadGraph = { ...g.build(), classes: GRAPH_CLASSES };
  log(`road graph: ${roadGraph.nodes.length / 2} nodes, ${roadGraph.links.length} links (${waterBridges} bridges over water at grade)`);

  // --- Railways (osm_rail.json): every track but those in tunnels, sidings and yards -------------------------------------
  let rails = null;
  if (city.railways) {
    const nodes = [], ids = new Map(), links = [], dm = (v) => Math.round(v * 10);
    const nodeOf = (id, [x, z]) => {
      if (!ids.has(id)) { ids.set(id, nodes.length / 2); nodes.push(dm(x), dm(z)); }
      return ids.get(id);
    };
    for (const e of load('rail')) {
      const t = e.tags || {}, layer = parseInt(t.layer || '0', 10) || 0;
      if (yesTag(t.tunnel) || layer < 0 || t.service === 'yard' || t.service === 'siding' || t.covered === 'yes') continue;
      const pts = e.geometry.map((g) => toWorld(g.lon, g.lat));
      // The stretches on the map, a link each between the nodes at their ends
      for (let i = 0; i < pts.length;) {
        while (i < pts.length && !pointInRing(...pts[i], fetched)) i++;
        const from = i;
        while (i < pts.length && pointInRing(...pts[i], fetched)) i++;
        if (i - from < 2) continue;
        const line = pts.slice(from, i);
        links.push([nodeOf(e.nodes[from], line[0]), nodeOf(e.nodes[i - 1], line[line.length - 1]), yesTag(t.bridge) ? 1 : 0, rdp(line, 0.25).slice(1, -1).flatMap(([x, z]) => [dm(x), dm(z)])]);
      }
    }
    rails = [nodes, links];
    log(`${links.length} stretches of railway track (${links.filter((l) => l[2]).length} on bridges)`);
  }

  // --- Neighbourhoods, places & labels from the config, in the world frame ---------------------------------------------
  const at = ([lat, lon]) => toWorld(lon, lat).map(q);
  const districts = (city.districts || []).map((d) => { const [x, z] = at(d.at); return { name: d.name, style: d.style, x, z, r: d.r }; });
  const places = (city.places || []).map((p) => { const [x, z] = at(p.at); const view = p.view && at(p.view); return { id: p.id, name: p.name, x, z, ...(view && { view: { x: view[0], z: view[1] } }) }; });
  const labels = (city.labels || []).map((l) => { const [x, z] = at(l.at); return { name: l.name, x, z, kind: l.kind }; });

  // --- Buildings (osm_buildings.json, where fetched) ------------------------------------------------------------------
  // Footprints with courtyards, the height of their tops & bottoms (m) from their tags, or a typical height for their
  // type in their neighbourhood. A building drawn in parts (building:part) is its parts, unless they all stand above its
  // own height (a tower on its podium).
  let buildings = null;
  const minarets = [];
  const groundFootprints = []; // rings standing on the ground (trees can't grow there)
  if (mappedBuildings) {
    const LEVEL = 3.2;
    const levelsOf = (t) => num(t['building:levels']);
    const districtStyle = (x, z) => {
      let best = null, bd = Infinity;
      for (const d of districts) { const dd = Math.hypot(x - d.x, z - d.z); if (dd < d.r && dd < bd) { bd = dd; best = d; } }
      return best ? best.style : 'generic';
    };
    // Storeys of a building without heights, by its type and neighbourhood
    const TYPICAL = {
      houseboat: 1, house: 2, detached: 2, terrace: 2, bungalow: 2, semidetached_house: 2, garage: 1, garages: 1, shed: 1, hut: 1, kiosk: 1,
      service: 1, toilets: 1, train_station: 1, transportation: 1, roof: 1, temple: 2, church: 3, mosque: 2, chapel: 2,
      school: 4, hospital: 8, hotel: 15, industrial: 2, warehouse: 2, parking: 5, civic: 4, public: 4, government: 5
    };
    const BY_STYLE = { 'glass-towers': 18, offices: 10, shophouses: 3, housing: 12, midrise: 6, lowrise: 3, victorian: 3, filigree: 2, sandstone: 3, canal: 4, amsterdamschool: 4, neon: 7, jutaku: 2, generic: 4,
      lilong: 3, bund: 7, chicagoschool: 10, beyoglu: 5, ottoman: 3, carioca: 10, favela: 2, tenements: 9, haussmann: 7, oldtown: 6, stone: 6, terraces: 5 };
    const storeysOf = (type, style, area) => {
      if (type === 'hotel' && city.heights && BY_STYLE[style] <= 5) return BY_STYLE[style] + 1; // no towers in old towns
      if (TYPICAL[type]) return TYPICAL[type];
      if (area < 45) return area < 20 ? 1 : 2; // kiosks, lodges and pavilions
      if (type === 'residential' || type === 'apartments') return style === 'shophouses' ? 3 : style === 'housing' ? 14 : 6;
      if (type === 'commercial' || type === 'office' || type === 'retail') return style === 'shophouses' ? 3 : (BY_STYLE[style] || 4);
      return (BY_STYLE[style] || 4) + (area > 2500 ? 2 : 0);
    };
    // ...and by how tall its surroundings are, where that is known: as far from what is typical as it suggests, up to a
    // point, but no towers on small lots
    const around = city.heights ? openHeights(dir) : null;
    // Better, where there is one: a height for this very building, measured (measured.json, by OpenStreetMap's own ids) or
    // estimated from satellite images (footprints.json, matched by place)
    const optional = (name) => (fs.existsSync(path.join(dir, name)) ? JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')) : null);
    const measured = optional('measured.json') ?? {}, prints = openFootprints(optional('footprints.json') ?? [], toWorld);
    const learned = optional('guessed.json') ?? {}; // from the mapped ones around (guess.py)
    const from = { mapped: 0, measured: 0, learned: 0, 'from space': 0, guessed: 0 };
    const estimate = (type, style, area, x, z, ring) => {
      const typical = storeysOf(type, style, area), own = TYPICAL[type] < 3 && !city.surveyed ? 0 : prints.heightOf(ring, x, z) / LEVEL;
      if (own && city.surveyed) {
        from.measured++;
        return own;
      }
      if (own) {
        // On a small lot it takes in its taller neighbours: halfway to what is typical there
        const lot = area < 120 ? 6 : area < 260 ? 12 : 60;
        from['from space']++;
        return Math.max(1, Math.round(Math.min(lot, area < 260 ? (own + typical) / 2 : own)));
      }
      from.guessed++;
      const seen = around && !(TYPICAL[type] < 4) && area >= 45 ? around(...frame.toLonLat(x, z)) / LEVEL : 0;
      if (!seen) return typical;
      const lot = area < 120 ? 5 : area < 260 ? 8 : area < 450 ? 18 : 40;
      return Math.max(1, Math.round(Math.min(lot, Math.max(typical * 0.55, Math.min(typical * 2.4, Math.sqrt(typical * seen) * 0.4 + seen * 0.6)))));
    };
    const colours = [];
    const colourId = (hex) => {
      if (!hex) return -1;
      if (!colours.includes(hex)) colours.push(hex);
      return colours.indexOf(hex);
    };
    const els = JSON.parse(fs.readFileSync(path.join(dir, 'osm_buildings.json'), 'utf8')).elements;
    // Per-city calibrated facades keyed by OSM element id (`w123`, `r456`): { ids, colour, finish, type, roof, roofColour, year, shop, height }
    const calibrated = new Map();
    for (const entry of city.facades || []) {
      const look = { ...entry };
      if (typeof look.finish === 'string') look.finish = FINISHES[look.finish] || 0;
      for (const id of entry.ids || []) calibrated.set(id, look);
    }
    let calibratedCount = 0;
    // the outlines of the landmarks the city models by hand (config.landmarks: way ids)
    const hidden = new Set((city.landmarks || []).flatMap((l) => l.hide || []));
    let hiddenCount = 0;
    // ...and whatever stands where they do ({ at, r } circles)
    const clearings = (city.landmarks || []).filter((l) => l.r).map((l) => { const [x, z] = toWorld(l.at[1], l.at[0]); return { x, z, r: l.r }; });
    const cleared = (x, z) => clearings.some((c) => Math.hypot(c.x - x, c.z - z) < c.r);
    const items = [];
    for (const e of els) {
      const t = e.tags || {};
      // Don't assign a guessed above-ground height to underground stations and car parks.
      if (t.location === 'underground' || (t['building:levels'] === '0' && num(t['building:levels:underground']) > 0)) continue;
      if (e.type === 'way' && hidden.has(e.id)) {
        // (no trees where the modelled landmark stands either)
        if (!(num(t.min_height) > 0)) for (const { outer } of areaPolygons(e, toWorld, 8)) groundFootprints.push(outer);
        hiddenCount++;
        continue;
      }
      const part = !t.building && !!t['building:part'];
      if (t.building === 'no' || t['building:part'] === 'no') continue;
      for (const { outer, holes } of areaPolygons(e, toWorld, 8)) {
        const o = rdpRing(outer, 0.3);
        if (o.length < 3) continue;
        const [cx, cz] = centroid(o);
        if ((!landAt(cx, cz) && !(num(t.min_height) > 0)) || !pointInRing(cx, cz, fetched)) continue;
        if (cleared(cx, cz) || onCliff(cx, cz)) { hiddenCount++; continue; }
        if (ringArea(o) > 0) o.reverse();
        const hs = holes.map((h) => rdpRing(h, 0.3)).filter((h) => h.length >= 3).map((h) => (ringArea(h) < 0 ? h.reverse() : h));
        const type = t.building && t.building !== 'yes' ? t.building : t['building:part'] && t['building:part'] !== 'yes' ? t['building:part'] : 'yes';
        const cal = calibrated.get(`${e.type[0]}${e.id}`);
        if (cal) calibratedCount++;
        const area = Math.abs(ringArea(o));
        const found = measured[`${e.type[0]}${e.id}`] ?? (city.surveyed && !part ? prints.heightOf(o, cx, cz, true) : 0);
        const own = found < levelsOf(t) * LEVEL * 0.6 || num(t.min_height) > 0 ? 0 : found; // (much lower: it was measured before this one was built)
        let top = cal?.height > 0 ? cal.height : num(t.height) > 0 ? num(t.height) : own > 2 ? own : levelsOf(t) > 0 ? levelsOf(t) * LEVEL : 0;
        const tagged = top > 0;
        if (tagged) from[num(t.height) > 0 || own <= 2 ? 'mapped' : 'measured']++;
        else if (learned[`${e.type[0]}${e.id}`] && !part) {
          top = Math.max(1, Math.round(learned[`${e.type[0]}${e.id}`] / LEVEL)) * LEVEL;
          from.learned++;
        } else top = estimate(type, districtStyle(cx, cz), area, cx, cz, o) * LEVEL;
        let bottom = cal?.minHeight >= 0 ? cal.minHeight : num(t.min_height) > 0 ? num(t.min_height) : num(t['building:min_level']) > 0 ? num(t['building:min_level']) * LEVEL : 0;
        if (type === 'roof' && !(part && t['roof:shape'])) { bottom = Math.max(bottom, top - 0.6, 2.6); top = Math.max(top, bottom + 0.4); } // canopies & covered walkways
        if (top - bottom < 0.3) continue;
        if (t.building === 'city_wall' || t.historic === 'citywalls') { // follows the ground, piece by piece
          const xs = o.map((v) => v[0]), zs = o.map((v) => v[1]), step = 22;
          for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
            const piece = rdpRing(cutToBox(o, x, z, x + step, z + step), 0.2);
            if (piece.length < 3 || Math.abs(ringArea(piece)) < 6) continue;
            const [px, pz] = centroid(piece);
            items.push({ part, type: 'city_wall', outer: piece, holes: [], cx: px, cz: pz, top: Math.min(top, 14), bottom: 0, area: Math.abs(ringArea(piece)), shop: false, ...appearance(t), roof: 'flat' });
          }
          continue;
        }
        // Minarets, too thin for walls with windows
        if (city.minarets && tagged && area < 45 && top - bottom > 14) { minarets.push(q(cx), q(cz), Math.round(top)); continue; }
        const look = appearance(t);
        if (cal) {
          if (cal.colour) look.colour = cal.colour;
          if (cal.finish) look.finish = cal.finish;
          if (cal.roof) look.roof = cal.roof;
          if (cal.roofColour) look.roofColour = cal.roofColour;
          if (cal.year) look.year = cal.year;
        }
        items.push({
          part, type: cal?.type || (part && type === 'roof' && t['roof:shape'] ? 'yes' : type), outer: o, holes: hs, cx, cz, top, bottom, area,
          shop: cal?.shop !== undefined ? cal.shop : !!t.shops, noShop: cal?.shop === false, ...look,
          ...(city.minarets && !t['roof:colour'] && (t['roof:shape'] === 'dome' || (type === 'mosque' && !t['roof:shape'])) && { roof: 'dome', roofColour: '#7f898f' })
        });
      }
    }
    // Buildings that nobody has mapped yet, as seen from space: only whole ones on a block, clear of all that is mapped
    if (city.fillGaps) {
      const FILL_CELL = 64, taken = new Map();
      const cellsOf = (ring, visit) => {
        const b = bbox(ring);
        for (let i = Math.floor(b.x0 / FILL_CELL); i <= Math.floor(b.x1 / FILL_CELL); i++) for (let j = Math.floor(b.z0 / FILL_CELL); j <= Math.floor(b.z1 / FILL_CELL); j++) visit(`${i},${j}`);
      };
      const take = (ring) => cellsOf(ring, (k) => { if (!taken.has(k)) taken.set(k, new Set()); taken.get(k).add(ring); });
      for (const b of items) take(b.outer);
      const touches = (p, q) => p.some(([x, z]) => pointInRing(x, z, q)) || q.some(([x, z]) => pointInRing(x, z, p)) || pointInRing(...centroid(p), q);
      const places = blocks.filter((b) => !(b.park > 0.4)).map((b) => ({ poly: b.poly, ...bbox(b.poly) }));
      let filled = 0;
      for (const { height, ring, x, z, area } of prints.all) {
        if (area < (city.surveyed ? 30 : 45) || area > 9000 || !pointInRing(x, z, detail) || !landAt(x, z) || cleared(x, z) || onCliff(x, z)) continue;
        const block = places.find((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pointInRing(x, z, b.poly));
        if (!block || !ring.every(([px, pz]) => pointInRing(px, pz, block.poly))) continue;
        let free = true;
        cellsOf(ring, (k) => { if (free) for (const other of taken.get(k) ?? []) if (touches(ring, other)) { free = false; break; } });
        const outer = rdpRing(ring, 0.6);
        if (!free || outer.length < 3) continue;
        if (ringArea(outer) > 0) outer.reverse();
        take(outer);
        const storeys = Math.max(1, Math.round(Math.min(area < 120 ? 6 : area < 260 ? 12 : 60, area < 260 ? (height / LEVEL + storeysOf('yes', districtStyle(x, z), area)) / 2 : height / LEVEL)));
        items.push({ part: false, type: 'yes', outer, holes: [], cx: x, cz: z, top: city.surveyed ? height : storeys * LEVEL, bottom: 0, area, shop: false, ...appearance({}) });
        filled++;
      }
      log(`${filled} buildings that are not on the map added`);
    }
    // Towers of which the map has only the podium, or the block they stand on
    if (city.surveyed) {
      const cells = new Map(), near = (x, z, visit) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of cells.get(`${Math.floor(x / 128) + i},${Math.floor(z / 128) + j}`) ?? []) visit(b); };
      for (const b of items) { const k = `${Math.floor(b.cx / 128)},${Math.floor(b.cz / 128)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); }
      let added = 0;
      for (const { height, ring, x, z, area } of prints.all) {
        if (height < 30 || area < 90 || cleared(x, z)) continue;
        let below = null, there = false;
        near(x, z, (b) => {
          if (!pointInRing(x, z, b.outer)) return;
          if (b.top > height - 12) there = true;
          else if (!below || b.top > below.top) below = b;
        });
        const outer = rdpRing(ring, 0.5);
        if (there || !below || outer.length < 3) continue;
        if (ringArea(outer) > 0) outer.reverse();
        items.push({ ...below, part: false, type: 'yes', outer, holes: [], cx: x, cz: z, top: height, bottom: Math.max(0, below.top - 0.5), area, shop: false, roof: 'flat' });
        added++;
      }
      log(`${added} towers added on podiums`);
    }
    log(`heights: ${Object.entries(from).map(([k, n]) => `${n} ${k}`).join(', ')}`);
    // Parts without a look of their own take the building's they belong to; a shop inside makes its ground floor one
    const LOOKS = ['colour', 'finish', 'roof', 'roofColour', 'year'];
    const shopCells = new Map();
    for (const e of points) {
      if (!e.tags.shop && !e.tags.amenity) continue;
      const [x, z] = toWorld(e.lon, e.lat);
      const k = `${Math.floor(x / 32)},${Math.floor(z / 32)}`;
      if (!shopCells.has(k)) shopCells.set(k, []);
      shopCells.get(k).push([x, z]);
    }
    for (const b of items) {
      if (b.noShop) continue;
      const bb = bbox(b.outer);
      for (let i = Math.floor(bb.x0 / 32); !b.shop && i <= Math.floor(bb.x1 / 32); i++) {
        for (let j = Math.floor(bb.z0 / 32); !b.shop && j <= Math.floor(bb.z1 / 32); j++) {
          b.shop = (shopCells.get(`${i},${j}`) || []).some(([x, z]) => pointInRing(x, z, b.outer));
        }
      }
    }
    // Outlines are drawn by their parts where those that start at the ground take up most of them
    const parts = items.filter((b) => b.part);
    const CELL = 64;
    const partCells = new Map();
    for (const p of parts) { const k = `${Math.floor(p.cx / CELL)},${Math.floor(p.cz / CELL)}`; if (!partCells.has(k)) partCells.set(k, []); partCells.get(k).push(p); }
    const kept = items.filter((b) => {
      if (b.part) return true;
      let covered = 0;
      const bb = bbox(b.outer);
      for (let i = Math.floor(bb.x0 / CELL); i <= Math.floor(bb.x1 / CELL); i++) {
        for (let j = Math.floor(bb.z0 / CELL); j <= Math.floor(bb.z1 / CELL); j++) {
          for (const p of partCells.get(`${i},${j}`) || []) {
            if (!pointInRing(p.cx, p.cz, b.outer)) continue;
            for (const k of LOOKS) if (!p[k] || p[k] < 0) p[k] = b[k];
            if (p.type === 'yes') p.type = b.type;
            if (p.bottom < 1) covered += p.area;
          }
        }
      }
      return covered < b.area * 0.45;
    });
    // The tops of monuments whose shafts are too thin to be here would float
    for (let i = kept.length - 1; i >= 0; i--) {
      const b = kept[i];
      if (b.bottom < 4 || b.area > 90 || b.type === 'roof') continue;
      if (!kept.some((o) => o !== b && o.bottom < b.bottom && o.top > b.bottom - 2 && Math.abs(o.cx - b.cx) < 200 && Math.abs(o.cz - b.cz) < 200 && pointInRing(b.cx, b.cz, o.outer))) kept.splice(i, 1);
    }
    const types = [...new Set(kept.map((b) => b.type))];
    // Neighbours next to each other (64 m cells, row by row): every coordinate is a short step from the one before
    const cellKey = (b) => Math.floor(b.cz / CELL) * 1e6 + Math.floor(b.cx / CELL);
    kept.sort((a, b) => cellKey(a) - cellKey(b) || a.cx - b.cx);
    // [rings, top dm, bottom dm, type, wall colour, finish, roof shape, roof colour, year, shop, then per ring: points, then each point's dx dz (dm) from the point before (the
    // first from the previous ring's first point)]
    const data = [];
    let fx = 0, fz = 0;
    for (const b of kept) {
      const rings = [b.outer, ...b.holes];
      data.push(rings.length, Math.round(b.top * 10), Math.round(b.bottom * 10), types.indexOf(b.type),
        colourId(b.colour), b.finish, ROOFS.indexOf(b.roof), colourId(b.roofColour), b.year, b.shop ? 1 : 0);
      for (const r of rings) {
        data.push(r.length);
        let px = fx, pz = fz;
        r.forEach(([x, z], i) => {
          const qx = Math.round(x * 10), qz = Math.round(z * 10);
          data.push(qx - px, qz - pz);
          px = qx; pz = qz;
          if (!i) { fx = qx; fz = qz; }
        });
      }
      if (b.bottom < 3) groundFootprints.push(b.outer);
    }
    buildings = { types, colours, roofs: ROOFS, data };
    log(`${kept.length} buildings & parts (${items.length - kept.length} outlines drawn by their parts; ${kept.filter((b) => b.top > 60).length} over 60 m; ${hiddenCount} left to the modelled landmarks${calibratedCount ? `; ${calibratedCount} calibrated` : ''})`);
  }

  // --- Traffic signals (osm_points.json) ---------------------------------------------------------------------------------
  const signals = points.filter((e) => e.tags.highway === 'traffic_signals').flatMap((e) => toWorld(e.lon, e.lat).map(q));
  log(`${signals.length / 2} traffic signals`);

  // --- Trees (where the config names an inventory: tools/city/fetch.mjs) ------------------------------------------------
  // Each at its place with its height and crown shape, but none in the water, on a carriageway or on a building lot (the
  // buildings fill them). A kerbside tree the estimated roadway widths reach over moves up to 3 m onto the sidewalk.
  let trees = null;
  const treesFile = path.join(dir, 'trees.csv');
  const treeRows = () => (city.trees.url
    ? fs.readFileSync(treesFile, 'utf8').trim().split('\n').slice(1).map((row) => {
      const [lng, lat, height, family] = row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
      return [parseFloat(lng), parseFloat(lat), parseFloat(height), family.replace(/"/g, '')];
    })
    : points.filter((e) => e.tags.natural === 'tree').map((e) =>
      [e.lon, e.lat, num(e.tags.height) || 0, e.tags.genus || (e.tags.species || '').split(' ')[0] || e.tags.leaf_type || '']));
  if (city.trees) {
    const base = city.trees.shape || 'plane';
    const shapes = [...new Set([base, ...Object.values(city.trees.shapes || {})])];
    const shapeOf = (family) => shapes.indexOf((city.trees.shapes || {})[family] || base);
    const byLabel = new Map(all.map((b) => [b.label, b]));
    const cellOf = (x, z) => {
      const i = Math.floor((x - R.x0) / R.res), j = Math.floor((z - R.z0) / R.res);
      return i >= 0 && j >= 0 && i < R.w && j < R.h ? j * R.w + i : -1;
    };
    const buildableAt = (x, z) => buildable[Math.floor((z - land.z0) / land.res) * land.w + Math.floor((x - land.x0) / land.res)];
    const onLot = (b, x, z) => {
      for (const [th, px, pz, rects] of b.frames || [[0, 0, 0, b.rects]]) {
        const cs = Math.cos(th), sn = Math.sin(th);
        const dx = x - px, dz = z - pz;
        const u = th ? px + dx * cs - dz * sn : x, v = th ? pz + dx * sn + dz * cs : z; // R_y(-θ) into the frame
        for (const [x0, x1, z0, z1] of rects) if (u > x0 && u < x1 && v > z0 && v < z1) return true;
      }
      return false;
    };
    // The nearest block cell within 3 m of (x, z), as its centre, or null
    const RINGS = [];
    for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) if (di * di + dj * dj <= 9) RINGS.push([di, dj, di * di + dj * dj]);
    RINGS.sort((a, b) => a[2] - b[2]);
    const nearestBlockCell = (x, z) => {
      const i = Math.floor((x - R.x0) / R.res), j = Math.floor((z - R.z0) / R.res);
      for (const [di, dj] of RINGS) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < R.w && jj < R.h && R.d[jj * R.w + ii]) return [R.x0 + (ii + 0.5) * R.res, R.z0 + (jj + 0.5) * R.res];
      }
      return null;
    };
    // Ground-floor footprints by 32 m cell: a tree can't stand inside one
    const FP_CELL = 32;
    const fpCells = new Map();
    for (const r of groundFootprints) {
      const bb = bbox(r);
      for (let i = Math.floor(bb.x0 / FP_CELL); i <= Math.floor(bb.x1 / FP_CELL); i++) {
        for (let j = Math.floor(bb.z0 / FP_CELL); j <= Math.floor(bb.z1 / FP_CELL); j++) {
          const key = i * 100000 + j;
          if (!fpCells.has(key)) fpCells.set(key, []);
          fpCells.get(key).push(r);
        }
      }
    }
    const underBuilding = (x, z) => (fpCells.get(Math.floor(x / FP_CELL) * 100000 + Math.floor(z / FP_CELL)) || []).some((r) => pointInRing(x, z, r));
    const data = [];
    const dropped = { water: 0, road: 0, lot: 0 };
    let moved = 0;
    const rows = treeRows();
    for (const [lng, lat, height, family] of rows) {
      let [x, z] = toWorld(lng, lat);
      if (!landAt(x, z)) { dropped.water++; continue; }
      let k = cellOf(x, z);
      if (k < 0) { dropped.water++; continue; }
      if (buildableAt(x, z) && !R.d[k]) { // buildable land the roads took
        const kerb = nearestBlockCell(x, z);
        if (!kerb) { dropped.road++; continue; }
        [x, z] = kerb;
        k = cellOf(x, z);
        moved++;
      }
      // with real buildings, not inside one; else not on a lot of the generated ones
      const b = byLabel.get(lab[k]);
      if (buildings ? underBuilding(x, z) : b && !(b.park > 0.6) && pointInRing(...centroid(b.poly), detail) && onLot(b, x, z)) { dropped.lot++; continue; }
      data.push([Math.round(x * 10), Math.round(z * 10), Math.max(3, Math.round(height || 0)), shapeOf(family)]);
    }
    // Neighbours next to each other (64 m cells, row by row), each tree's place a short step from the one before
    const treeKey = (t) => Math.floor(t[1] / 640) * 1e6 + Math.floor(t[0] / 640);
    data.sort((a, b) => treeKey(a) - treeKey(b) || a[0] - b[0]);
    const xz = [], heights = [], shapeIds = [];
    let px = 0, pz = 0;
    for (const [qx, qz, h, sh] of data) { xz.push(qx - px, qz - pz); heights.push(h); shapeIds.push(sh); px = qx; pz = qz; }
    trees = { shapes, credit: city.trees.credit, xz, heights, shape: shapeIds };
    log(`${data.length} trees planted of ${rows.length} (${moved} moved off the roadway onto the kerb; ${dropped.water} in the water or beyond the map, ${dropped.road} on carriageways, ${dropped.lot} ${buildings ? 'inside buildings' : 'on building lots'})`);
  }

  // --- Lawns: the land inside each block's property line (what its sidewalks ring), ring by ring ------------------------
  // [points, then each point's dx dz (dm) from the one before, a ring's first from the previous ring's first, ...]
  const lawns = [];
  {
    let fx = 0, fz = 0;
    for (const b of blocks) {
      for (const r of b.lawns || []) {
        lawns.push(r.length);
        let px = fx, pz = fz;
        r.forEach(([x, z], i) => {
          const qx = Math.round(x * 10), qz = Math.round(z * 10);
          lawns.push(qx - px, qz - pz);
          px = qx; pz = qz;
          if (!i) { fx = qx; fz = qz; }
        });
      }
    }
  }

  // --- Assemble ----------------------------------------------------------------------------------------------------------
  const GEO = {
    version: 2,
    city: city.id,
    name: city.name,
    short: city.short || city.id.slice(0, 2).toUpperCase(),
    frame: { lat0: city.origin.lat, lon0: city.origin.lon, bearingDeg, origin: city.origin.label, units: 'm', sidewalk: city.sidewalk, strip: city.strip, driveSide: city.driveSide },
    extent: flat(fetched),
    land: landRegions.map((r) => [r.outer, ...r.holes].map(flat)),
    water: water.map((w) => ({ name: w.name, ring: flat(w.ring) })),
    parks: parks.map((p) => ({ name: p.name, kind: p.kind, rings: p.rings.map((r) => flat(rdpRing(r, 0.8))) })),
    ...(beaches && { beaches }),
    ...(city.minarets && { minarets }),
    roadGraph,
    blocks: blocks.map((b) => [flat(b.poly), Math.round((b.park || 0) * 100) / 100, b.parkName || '']),
    districts,
    places,
    labels,
    trees,
    buildings,
    vehicles: city.vehicles || null,
    signals,
    rails,
    terrain,
    lawns
  };
  const file = out || fileURLToPath(new URL(`../../cities/${city.id}/js/geodata.js`, import.meta.url));
  const header = `// Generated by tools/city/build.mjs ${city.id}; do not edit.
// ${city.name} in the simulation's world frame (see tools/city/build.mjs for the layout): 1 unit = 1 m, x = grid east,
// z = grid south, origin at ${city.origin.label}, axes turned ${bearingDeg}° from true north.
// Source: © OpenStreetMap contributors (ODbL).${city.buildings === 'plateau' ? ' Buildings: Project PLATEAU, MLIT Japan (CC BY 4.0).' : ''}${city.heights ? ` ${HEIGHTS_CREDIT}.` : ''}${elevation ? ` Elevation: ${city.elevation.credit}.` : ''}
`;
  // (as a JSON string: engines parse JSON faster than an object literal this size)
  fs.writeFileSync(file, `${header}export const GEO = JSON.parse(${JSON.stringify(JSON.stringify(GEO))});\n`);
  log(`wrote ${file} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
  for (const [k, v] of Object.entries(GEO)) log(`  ${k}: ${(JSON.stringify(v).length / 1024).toFixed(0)} KB`);
  return GEO;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await buildCity(process.argv[2], { out: process.argv[3] });
}
