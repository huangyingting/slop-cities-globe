import { cityVehicles } from '../../engine/city/liveries.js';
import { signalPhase, walkSignal } from '../../engine/city/signals.js';
import { findTracks } from './tracks.js';
import { unpackTerrain } from '../../engine/shared/terrain.js';
import { createGroundAccess } from '../../engine/shared/ground-access.js';

// The configuration of a city built from OpenStreetMap (tools/city/build.mjs writes its geodata), as engine/city/ reads
// it (active-city.js): its land, blocks and roads, the bounds the player and the traffic keep to and where to start.
// Adapted from zz85/slop-singapore (MIT).

const toPoints = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[i * 2], z: flat[i * 2 + 1] }));

function inside(polygon, x, z) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}

function segmentDistance(a, b, x, z) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + t * dx - x, a.z + t * dz - z);
}

function boundsOf(points) {
  const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const { x, z } of points) {
    b.minX = Math.min(b.minX, x); b.maxX = Math.max(b.maxX, x);
    b.minZ = Math.min(b.minZ, z); b.maxZ = Math.max(b.maxZ, z);
  }
  return b;
}

// Cells of a grid -> the items whose bounds reach into them
function createGrid(cell) {
  const cells = new Map();
  const key = (ix, iz) => ix * 100000 + iz;
  return {
    add(item, b) {
      for (let ix = Math.floor(b.minX / cell); ix <= Math.floor(b.maxX / cell); ix++) {
        for (let iz = Math.floor(b.minZ / cell); iz <= Math.floor(b.maxZ / cell); iz++) {
          const k = key(ix, iz);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(item);
        }
      }
    },
    at: (x, z) => cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? [],
    *around(x, z, r) {
      for (let ix = Math.floor((x - r) / cell); ix <= Math.floor((x + r) / cell); ix++) {
        for (let iz = Math.floor((z - r) / cell); iz <= Math.floor((z + r) / cell); iz++) yield* cells.get(key(ix, iz)) ?? [];
      }
    }
  };
}

/** lat, lon -> x (grid east), z (grid south) in the city's frame, as tools/city/frame.mjs */
function createProjection({ lat0, lon0, bearingDeg = 0 }) {
  const A = 6378137.0, E2 = 6.69437999014e-3;
  const s0 = Math.sin((lat0 * Math.PI) / 180);
  const kx = (Math.PI / 180) * (A / Math.sqrt(1 - E2 * s0 * s0)) * Math.cos((lat0 * Math.PI) / 180);
  const ky = (Math.PI / 180) * ((A * (1 - E2)) / Math.pow(1 - E2 * s0 * s0, 1.5));
  const c = Math.cos((bearingDeg * Math.PI) / 180), s = Math.sin((bearingDeg * Math.PI) / 180);
  return (lat, lon) => {
    const e = (lon - lon0) * kx, n = (lat - lat0) * ky;
    return { x: e * c - n * s, z: -(e * s + n * c) };
  };
}

const HIGHWAYS = new Set(['motorway', 'trunk', 'motorway_link', 'trunk_link']);

// The street graph's links chained per name into polylines: { name, w, lanes, highway, pts }
function chainRoads(graph, linkPoints) {
  const byName = new Map();
  for (const l of graph.links) {
    const name = graph.names[l[2]];
    if (!name) continue;
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(l);
  }
  const roads = [];
  for (const [name, links] of byName) {
    const at = new Map();
    for (const l of links) for (const n of [l[0], l[1]]) {
      if (!at.has(n)) at.set(n, []);
      at.get(n).push(l);
    }
    const used = new Set();
    for (const first of links) {
      if (used.has(first)) continue;
      used.add(first);
      let pts = linkPoints(first);
      for (const forward of [true, false]) {
        let end = forward ? first[1] : first[0];
        for (;;) {
          const next = at.get(end).find((l) => !used.has(l));
          if (!next) break;
          used.add(next);
          const reversed = next[1] === end;
          const more = (reversed ? linkPoints(next).reverse() : linkPoints(next)).slice(1);
          pts = forward ? pts.concat(more) : more.reverse().concat(pts);
          end = reversed ? next[0] : next[1];
        }
      }
      roads.push({ name, w: first[3], lanes: first[4], highway: HIGHWAYS.has(graph.classes[first[7]]), pts });
    }
  }
  return roads;
}

/** `GEO`: a city's geodata; `vehicles`, `shops`: its liveries and shop names; `cameras`: its camera presets;
 * `tracks`: its street railways (tracks.js) */
export function createOpenCityConfig(GEO, { vehicles, shops, cameras, tracks, crowds, scooters }) {
  const land = GEO.land.map(([outer, ...holes]) => ({ outer: toPoints(outer), holes: holes.map(toPoints) }));
  const extent = toPoints(GEO.extent); // clockwise seen from above, from its north-west corner
  const bounds = { ...boundsOf(land.flatMap((l) => l.outer)), sidewalkHeight: 0.22, waterLevel: -2.2 };

  // The westernmost and easternmost land every 2 m of z
  const rows = Math.max(2, Math.floor((bounds.maxZ - bounds.minZ) / 2) + 1);
  const west = new Float32Array(rows).fill(Infinity), east = new Float32Array(rows).fill(-Infinity);
  for (const { outer } of land) {
    for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
      const [a, b] = outer[i].z < outer[j].z ? [outer[i], outer[j]] : [outer[j], outer[i]];
      for (let k = Math.max(0, Math.ceil((a.z - bounds.minZ) / 2)); k < rows && bounds.minZ + k * 2 < b.z; k++) {
        const x = a.x + ((bounds.minZ + k * 2 - a.z) * (b.x - a.x)) / (b.z - a.z);
        west[k] = Math.min(west[k], x);
        east[k] = Math.max(east[k], x);
      }
    }
  }
  for (let k = 1; k < rows; k++) if (west[k] === Infinity) { west[k] = west[k - 1]; east[k] = east[k - 1]; }
  const getIslandBoundsAtZ = (z) => {
    const k = Math.max(0, Math.min(rows - 1, Math.round((z - bounds.minZ) / 2)));
    return { westX: west[k], eastX: east[k] };
  };

  // Curb islands: { poly, minX.., cx, cz, park (share), parkName, district }
  const districtAt = (x, z) => {
    let best = null, nearest = Infinity;
    for (const d of GEO.districts) {
      const distance = Math.hypot(x - d.x, z - d.z);
      if (distance < d.r && distance < nearest) { nearest = distance; best = d; }
    }
    return best;
  };
  const blockGrid = createGrid(64);
  const blocks = GEO.blocks.map(([flat, park, parkName]) => {
    const poly = toPoints(flat), b = boundsOf(poly);
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    const block = { poly, ...b, cx, cz, park, parkName, rects: [], median: false, style: districtAt(cx, cz)?.style ?? 'generic' };
    blockGrid.add(block, b);
    return block;
  });
  const blockAt = (x, z) => blockGrid.at(x, z).find((b) =>
    x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && inside(b.poly, x, z)) ?? null;

  // Streets
  const graph = GEO.roadGraph;
  const nodeAt = (i) => ({ x: graph.nodes[i * 2], z: graph.nodes[i * 2 + 1] });
  const linkPoints = (l) => [nodeAt(l[0]), ...toPoints(l[6]), nodeAt(l[1])];
  const links = graph.links.map((l) => ({
    pts: linkPoints(l), name: graph.names[l[2]], w: l[3], lanes: l[4], dir: l[5], class: graph.classes[l[7]], level: l[8],
    bridge: l[9] === 1, from: l[0], to: l[1], highway: HIGHWAYS.has(graph.classes[l[7]])
  }));
  const bridgeDecks = [];
  for (const link of links) {
    if (!link.bridge) continue;
    for (let i = 1; i < link.pts.length; i++) {
      const a = link.pts[i - 1], b = link.pts[i];
      const span = Math.hypot(b.x - a.x, b.z - a.z);
      if (span < 0.5) continue;
      bridgeDecks.push({
        x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, angle: Math.atan2(b.z - a.z, b.x - a.x),
        span, length: span + link.w * 0.5, width: link.w + 4
      });
    }
  }
  const roads = chainRoads(graph, linkPoints);
  const roadGrid = createGrid(64);
  for (const road of roads) {
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const a = road.pts[i], b = road.pts[i + 1];
      roadGrid.add({ road, a, b }, boundsOf([a, b]));
    }
  }
  const nearestRoads = (x, z, radius) => {
    const best = new Map();
    for (const { road, a, b } of roadGrid.around(x, z, radius)) {
      const distance = segmentDistance(a, b, x, z);
      if (distance <= radius && distance < (best.get(road.name) ?? Infinity)) best.set(road.name, distance);
    }
    return [...best].sort((a, b) => a[1] - b[1]);
  };

  // The direction of the street nearest to a place, as a unit vector
  function streetDirection(x, z) {
    let best = null, nearest = 90;
    for (const { a, b } of roadGrid.around(x, z, 90)) {
      const distance = segmentDistance(a, b, x, z), length = Math.hypot(b.x - a.x, b.z - a.z);
      if (distance < nearest && length > 1) { nearest = distance; best = [(b.x - a.x) / length, (b.z - a.z) / length]; }
    }
    return best;
  }

  // Where to arrive for a place: in a lane of the street nearest to it or, with `face`, of one nearby that heads there
  const side = GEO.frame.driveSide === 'left' ? -1 : 1;
  function streetNear(x, z, face = null, radius = 320) {
    let best = null;
    for (const l of links) {
      if (l.level !== 0 || l.bridge || l.highway) continue;
      for (let k = 0; k + 1 < l.pts.length; k++) {
        const a = l.pts[k], b = l.pts[k + 1];
        const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
        if (length < 12) continue;
        const t = Math.max(6 / length, Math.min(1 - 6 / length, ((x - a.x) * dx + (z - a.z) * dz) / (length * length)));
        const px = a.x + dx * t, pz = a.z + dz * t;
        const distance = Math.hypot(px - x, pz - z);
        const towards = face ? (dx * (face.x - px) + dz * (face.z - pz)) / (length * Math.hypot(face.x - px, face.z - pz) || 1) : 0;
        const way = l.dir || (towards < 0 ? -1 : 1);
        const score = distance + (face ? 130 * (1 - towards * way) : 0);
        if (distance > radius || (best && score >= best.score)) continue;
        const ux = (dx / length) * way, uz = (dz / length) * way;
        const lane = l.dir ? 0 : 1.8 * side;
        best = { score, x: px - uz * lane, z: pz + ux * lane, heading: Math.atan2(ux, uz) };
      }
    }
    return best;
  }
  const places = GEO.places.map((p) => {
    const from = p.view ?? p; // where to see it from
    return { ...p, arrival: streetNear(from.x, from.z, p.view && p) };
  }).filter((p) => p.arrival);

  function getLocationLabel(x, z) {
    const near = nearestRoads(x, z, 120);
    const streets = near.length > 1 && near[1][1] < 60 ? `${near[0][0]} & ${near[1][0]}` : near[0]?.[0] ?? '';
    const place = places.find((p) => Math.hypot(x - p.x, z - p.z) < 80);
    if (place) return place.name;
    return streets || GEO.name;
  }

  const project = createProjection(GEO.frame);
  // Railway tracks (railways.js) keep people, trees and street furniture off them
  const railGrid = createGrid(32);
  if (GEO.rails) {
    const [nodes, tracks] = GEO.rails, at = (i) => ({ x: nodes[i * 2] / 10, z: nodes[i * 2 + 1] / 10 });
    for (const [from, to, , inner] of tracks) {
      const pts = [at(from), ...toPoints(inner.map((v) => v / 10)), at(to)];
      for (let i = 0; i + 1 < pts.length; i++) railGrid.add({ a: pts[i], b: pts[i + 1] }, boundsOf([pts[i], pts[i + 1]]));
    }
  }
  const onRails = (x, z, reach = 2.6) => {
    for (const { a, b } of railGrid.around(x, z, reach)) if (segmentDistance(a, b, x, z) < reach) return true;
    return false;
  };

  // People gather at the places to visit, unless the city says where
  const gatherings = (crowds ?? GEO.places.map((p) => [p, 130, 1.8])).map((c) => {
    const { x, z } = crowds ? project(c[0], c[1]) : c[0], [reach, weight] = c.slice(-2);
    return [x, z, x, z, reach, weight];
  });
  const railways = tracks ? findTracks({ links, project }, tracks) : null;
  return {
    // What engine/city/ reads
    GEO,
    CITY: { id: GEO.city, open: true, driveSide: GEO.frame.driveSide, whiteCentreLines: GEO.frame.driveSide === 'left', vehicles: cityVehicles(vehicles), shops, tracks: railways, crowds: gatherings, scooters },
    ISLAND_BOUNDS: bounds,
    getIslandBoundsAtZ,
    bridgeDecks, onGround: createGroundAccess(land, bridgeDecks),
    BLOCKS: blocks,
    blockAt,
    ALL_AVENUES: [],
    ALL_STREETS: [],
    signalPhase,
    walkSignal,
    isTypingInField: (e) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e?.target?.tagName),
    CENTRAL_PARK_BOUNDS: { minX: 1e6, maxX: 1e6, minZ: 1e6, maxZ: 1e6 },
    NJ_SHORELINE_POLYGON: [],
    LONG_ISLAND_POLYGONS: [],
    streetZ: () => 1e6,
    // Lawns fill the parks (engine/city/controllers.js keeps parks off the sidewalks)
    raisedGroundAt: (x, z) => (blockAt(x, z)?.park > 0.6 ? 0.235 : null),
    PLAYER_START: { x: places[0].arrival.x, z: places[0].arrival.z },
    CAMERA_PRESETS: cameras(project),
    // What the kit itself uses
    terrain: unpackTerrain(GEO.terrain), onRails, land, extent, links, roads, places, districtAt, streetDirection, getLocationLabel, project
  };
}
