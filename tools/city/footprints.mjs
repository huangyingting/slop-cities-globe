// tools/city/footprints.mjs — heights of single buildings from other maps than OpenStreetMap: official ones, which measured
// them, or estimates from space (shapes.mjs). They are kept in <data>/<city>/footprints.json, [[height, lon, lat, ...], ...],
// and matched to OpenStreetMap's buildings by place.
//
//   node tools/city/footprints.mjs <city>            fetches them, for the cities in SOURCES (into measured.json, by
//                                                    OpenStreetMap's ids, where it has those of the other map)
//   node tools/city/footprints.mjs <city> --check    how far they are from the heights that are mapped
import fs from 'node:fs';
import path from 'node:path';
import { pointInRing, ringArea, centroid, bbox } from './geom.mjs';

const AGENT = { 'User-Agent': 'slop-cities-globe data tool (github.com/huangyingting/slop-cities-globe)' };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function json(url) {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(url, { headers: AGENT }).catch((error) => ({ ok: false, status: error.message }));
    if (r.ok) return r.json();
    if (attempt === 5) throw new Error(`${url}: ${r.status}`);
    await wait(attempt * 15000);
  }
}

const outlines = (geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map((rings) => rings[0].flatMap(([lon, lat]) => [+lon.toFixed(6), +lat.toFixed(6)]));

const SOURCES = {
  // Lands Department, the Government of the Hong Kong SAR: towers and the podiums under them, with the levels of base and top. A
  // tower's base is the roof of its podium, which its height here includes.
  async 'hong-kong'({ south, west, north, east }) {
    const parts = [], layer = 'https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/FeatureServer/0/query';
    for (let offset = 0; ; offset += 2000) {
      const query = new URLSearchParams({ where: 'TopHeight > 0', geometry: [west, south, east, north].join(), geometryType: 'esriGeometryEnvelope', inSR: 4326, outSR: 4326,
        outFields: 'BaseHeight,TopHeight', orderByFields: 'OBJECTID', resultOffset: offset, resultRecordCount: 2000, f: 'geojson' });
      const { features } = await json(`${layer}?${query}`);
      for (const { geometry, properties: p } of features) if (geometry && p.BaseHeight !== null) for (const o of outlines(geometry)) parts.push({ base: p.BaseHeight, top: p.TopHeight, outline: o });
      if (features.length < 2000) break;
      await wait(500);
    }
    // What it stands on may lie under it or only against it, and stand on something else in turn
    const M = 1 / 110900, wide = Math.cos((south * Math.PI) / 180), cells = new Map(), key = (x, y) => `${Math.floor(x / 60)},${Math.floor(y / 60)}`;
    for (const p of parts) {
      p.ring = Array.from({ length: p.outline.length / 2 }, (_, i) => [((p.outline[i * 2] - west) * wide) / M, (p.outline[i * 2 + 1] - south) / M]);
      p.box = bbox(p.ring);
      for (let x = Math.floor((p.box.x0 - 2) / 60); x <= Math.floor((p.box.x1 + 2) / 60); x++) for (let y = Math.floor((p.box.z0 - 2) / 60); y <= Math.floor((p.box.z1 + 2) / 60); y++) {
        const k = `${x},${y}`;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(p);
      }
    }
    const toEdge = ([x, y], [ax, ay], [bx, by]) => {
      const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - ax - dx * t, y - ay - dy * t);
    };
    const against = (p, q) => pointInRing(...centroid(p.ring), q.ring) || p.ring.some((v) => pointInRing(...v, q.ring) || q.ring.some((a, i) => toEdge(v, a, q.ring[(i + 1) % q.ring.length]) < 1));
    const groundOf = (p, depth = 0) => {
      let ground = p.base;
      if (depth > 3) return ground;
      for (const q of new Set(p.ring.flatMap(([x, y]) => cells.get(key(x, y)) ?? []))) {
        if (q !== p && q.base < p.base - 2 && Math.abs(q.top - p.base) < 5 && against(p, q)) ground = Math.min(ground, groundOf(q, depth + 1));
      }
      return ground;
    };
    return parts.map((p) => [+(p.top - groundOf(p)).toFixed(1), ...p.outline]).filter(([height]) => height > 2);
  },
  // The city of Rio de Janeiro's buildings of 2013
  async rio({ south, west, north, east }) {
    const out = [], layer = 'https://services5.arcgis.com/mgrvZxGU0bSJbVld/arcgis/rest/services/Quadras_Lotes_Edificacoes/FeatureServer/0/query';
    for (let offset = 0; ; offset += 2000) {
      const query = new URLSearchParams({ where: 'ALTURA > 2', geometry: [west, south, east, north].join(), geometryType: 'esriGeometryEnvelope', inSR: 4326, outSR: 4326,
        outFields: 'ALTURA', orderByFields: 'FID', resultOffset: offset, resultRecordCount: 2000, f: 'geojson' });
      const { features } = await json(`${layer}?${query}`);
      for (const { geometry, properties: p } of features) if (geometry) for (const o of outlines(geometry)) out.push([+p.ALTURA.toFixed(1), ...o]);
      if (features.length < 2000) return out;
      await wait(500);
    }
  },
  // 3DBAG: the Dutch register of buildings, measured in the national lidar. OpenStreetMap has its ids.
  async amsterdam({ south, west, north, east }, elements) {
    const heights = new Map();
    // (Rijksdriehoek coordinates, near enough for a box: from the reference point in Amersfoort)
    const rd = (lon, lat) => { const a = 0.36 * (lat - 52.1551744), b = 0.36 * (lon - 5.38720621); return [155000 + 190094.945 * b - 11832.228 * a * b, 463000 + 309056.544 * a + 3638.893 * b * b]; };
    const [x0, y0] = rd(west, south).map((v) => Math.floor(v) - 30), [x1, y1] = rd(east, north).map((v) => Math.ceil(v) + 30), STEP = 600;
    for (let x = x0; x < x1; x += STEP) for (let y = y0; y < y1; y += STEP) {
      const query = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'BAG3D:lod12', outputFormat: 'application/json', srsName: 'EPSG:28992', count: 9000,
        propertyName: 'identificatie,b3_h_70p,b3_h_max,b3_h_maaiveld,b3_dak_type', bbox: [x, y, Math.min(x1, x + STEP), Math.min(y1, y + STEP), 'EPSG:28992'].join() });
      const { features } = await json(`https://data.3dbag.nl/api/BAG3D/wfs?${query}`);
      for (const { properties: p } of features) {
        if (p.b3_h_70p === null) continue;
        const height = (p.b3_dak_type === 'slanted' ? p.b3_h_max : p.b3_h_70p) - p.b3_h_maaiveld, id = p.identificatie.split('.').pop();
        heights.set(id, Math.max(heights.get(id) ?? 0, height));
      }
      await wait(300);
    }
    const byId = {};
    for (const { type, id, tags } of elements) {
      const height = heights.get((tags?.['ref:bag'] ?? '').padStart(16, '0'));
      if (height > 2) byId[`${type[0]}${id}`] = +height.toFixed(1);
    }
    return { byId };
  },
  // IGN's BD TOPO: the height of the eaves over the ground, and where it is known that of the roof
  async paris({ south, west, north, east }) {
    const out = [];
    for (let start = 0; ; start += 5000) {
      const query = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'BDTOPO_V3:batiment', outputFormat: 'application/json', srsName: 'EPSG:4326',
        count: 5000, startIndex: start, sortBy: 'cleabs', propertyName: 'hauteur,altitude_minimale_sol,altitude_maximale_toit,geometrie', bbox: [west, south, east, north, 'CRS:84'].join() });
      const { features } = await json(`https://data.geopf.fr/wfs/ows?${query}`);
      for (const { geometry, properties: p } of features) {
        if (!geometry || !(p.hauteur > 2)) continue;
        const roof = p.altitude_maximale_toit - p.altitude_minimale_sol;
        const height = p.altitude_maximale_toit !== null && roof > p.hauteur ? Math.min(roof, p.hauteur + 9) : p.hauteur;
        for (const o of outlines(geometry)) out.push([+height.toFixed(1), ...o]);
      }
      if (features.length < 5000) return out;
      await wait(500);
    }
  }
};

/** The box around OpenStreetMap's buildings */
export function boundsOf(elements) {
  const b = { south: 90, west: 180, north: -90, east: -180 };
  for (const e of elements) for (const { lat, lon } of e.geometry ?? []) {
    b.south = Math.min(b.south, lat); b.north = Math.max(b.north, lat); b.west = Math.min(b.west, lon); b.east = Math.max(b.east, lon);
  }
  return b;
}

const CELL = 60; // m

/**
 * footprints.json, ready to look buildings up in: { all: [{ height, ring, x, z, area }], heightOf( ring, x, z ) }, the latter 0
 * where there is none. `toWorld`: longitude and latitude to metres.
 */
export function openFootprints(footprints, toWorld) {
  const cells = new Map(), all = [], key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  for (const [height, ...at] of footprints) {
    const ring = [];
    for (let i = 0; i < at.length; i += 2) ring.push(toWorld(at[i], at[i + 1]));
    const area = Math.abs(ringArea(ring));
    if (area < 4) continue;
    const [x, z] = centroid(ring), print = { height, ring, x, z, area }, b = bbox(ring);
    all.push(print);
    for (let i = Math.floor(b.x0 / CELL); i <= Math.floor(b.x1 / CELL); i++) for (let j = Math.floor(b.z0 / CELL); j <= Math.floor(b.z1 / CELL); j++) {
      if (!cells.has(`${i},${j}`)) cells.set(`${i},${j}`, new Set());
      cells.get(`${i},${j}`).add(print);
    }
  }
  /** `sure`: only if it is the same building on both maps */
  const heightOf = (ring, x, z, sure = false) => {
    const area = Math.abs(ringArea(ring)), b = bbox(ring), near = new Set();
    for (let i = Math.floor(b.x0 / CELL); i <= Math.floor(b.x1 / CELL); i++) for (let j = Math.floor(b.z0 / CELL); j <= Math.floor(b.z1 / CELL); j++) for (const p of cells.get(`${i},${j}`) ?? []) near.add(p);
    let best = null, likeness = 0, sum = 0, weight = 0;
    for (const p of near) {
      const inside = pointInRing(p.x, p.z, ring), around = pointInRing(x, z, p.ring);
      if (!inside && !around) continue;
      const alike = inside && around ? Math.min(area, p.area) / Math.max(area, p.area) : 0;
      if (alike > likeness) { likeness = alike; best = p; }
      const shared = Math.min(area, p.area);
      sum += p.height * shared;
      weight += shared;
    }
    // The same building on both maps, or else what stands where it does
    return likeness > 0.55 ? best.height : !sure && weight ? sum / weight : 0;
  };
  return { all, heightOf };
}

async function main() {
  const [, , id, check] = process.argv;
  const dir = path.join(process.env.GEO_DATA || path.join(import.meta.dirname, 'data'), id), file = path.join(dir, 'footprints.json');
  const { elements } = JSON.parse(fs.readFileSync(path.join(dir, 'osm_buildings.json'), 'utf8')), bounds = boundsOf(elements);
  if (!check) {
    const list = await SOURCES[id](bounds, elements);
    if (list.byId) {
      fs.writeFileSync(path.join(dir, 'measured.json'), JSON.stringify(list.byId));
      console.log(`[${id}] ${Object.keys(list.byId).length} buildings with heights`);
      return;
    }
    fs.writeFileSync(file, JSON.stringify(list));
    console.log(`[${id}] ${list.length} buildings with heights`);
    return;
  }
  const across = 111320 * Math.cos((bounds.south * Math.PI) / 180), toWorld = (lon, lat) => [(lon - bounds.west) * across, (bounds.north - lat) * 110900];
  const ids = path.join(dir, 'measured.json'), measured = fs.existsSync(ids) ? JSON.parse(fs.readFileSync(ids, 'utf8')) : {};
  const { heightOf } = openFootprints(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [], toWorld);
  const known = { height: [], levels: [] };
  let missing = 0, found = 0;
  for (const { type, id: number, tags = {}, geometry } of elements) {
    if (!tags.building || !geometry) continue;
    const ring = geometry.map((p) => toWorld(p.lon, p.lat)), mapped = parseFloat(tags.height), levels = parseFloat(tags['building:levels']);
    const height = measured[`${type[0]}${number}`] ?? heightOf(ring, ...centroid(ring), mapped > 0 || levels > 0);
    if (mapped > 0) { if (height) known.height.push([mapped, height]); } else if (levels > 0) { if (height) known.levels.push([levels * 3.2, height]); } else { missing++; if (height) found++; }
  }
  console.log(`[${id}] ${found} of the ${missing} buildings without a height found`);
  for (const [kind, pairs] of Object.entries(known)) for (const [from, to] of [[0, 12], [12, 30], [30, 60], [60, 1000], [0, 1000]]) {
    const errors = pairs.filter(([mapped]) => mapped >= from && mapped < to).map(([mapped, height]) => height - mapped);
    if (errors.length < 5) continue;
    const sizes = errors.map(Math.abs).sort((a, b) => a - b), mean = (list) => (list.reduce((sum, v) => sum + v, 0) / list.length).toFixed(1);
    console.log(`  by ${kind}, ${from}-${to} m: ${errors.length} buildings, off by ${mean(sizes)} m on average, ${sizes[sizes.length >> 1].toFixed(1)} m in the middle, ${mean(errors)} m too tall`);
  }
}
if (process.argv[1] === import.meta.filename) await main();
