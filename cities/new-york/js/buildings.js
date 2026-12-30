import * as THREE from 'three/webgpu';
import { addBuildingDetails } from '../../../engine/city/building-details.js';
import { createBuildingDetails } from '../../../engine/city/building-stream.js';
import {
  ALL_AVENUES,
  CENTRAL_PARK_BOUNDS,
  ISLAND_BOUNDS,
  LANDMARK_SITES,
  streetZ,
  avenueX
} from './city-config.js';
import {
  createPreWarBuildingMaterial,
  createCurtainWallMaterial,
  createStorefrontMaterial
} from '../../../engine/city/tsl-materials.js';
import { GEO } from './nyc-geodata.js';
import { REAL_BUILDINGS } from './building-geodata.js';
import { createBuildingFootprints } from '../../../engine/city/building-footprints.js';
import { createFacadeRelief } from '../../../engine/city/facade-relief.js';
import { polygonContains, polygonBoxOverlaps } from '../../../engine/shared/building-collision.js';
import { pavedPlazaRects, parkTreeSites, sidewalkBlocks } from './city-grid.js';
import { mulberry32 } from '../../../engine/shared/random.js';
import { BillboardBuilder, coverWall } from './billboards.js';

// Surveyed footprints define buildings and collisions; architectural details stream around the player.


function buildCityBlocks(scene, landmarkColliders = []) {
  const group = new THREE.Group();
  group.name = 'ManhattanCityBlocks';
  const colliders = [];

  const details = createBuildingDetails(group, scene, ISLAND_BOUNDS);
  const allBlocks = [];

  const facades = [
    // 0: Pre-War Limestone & Buff Brick (5th Ave / Madison Ave / Upper East Side style)
    [createPreWarBuildingMaterial, {
      brickShare: 0.55,
      stoneColor: 0xd8cdb8,
      trimColor: 0x9e937f,
      windowGlassColor: 0x1a2836,
      windowWidth: 2.6,
      floorHeight: 3.7,
      litProbability: 0.54,
      warmth: 0.80,
      seed: 12.4
    }],
    // 1: Historic Warm Red/Terracotta Brick (Garment District / Chelsea / SoHo / Upper West Side)
    [createPreWarBuildingMaterial, {
      brickShare: 1.0,
      stoneColor: 0xa45a45,
      trimColor: 0xcab9a0,
      windowGlassColor: 0x16222e,
      windowWidth: 2.4,
      floorHeight: 3.5,
      litProbability: 0.56,
      warmth: 0.86,
      seed: 27.8
    }],
    // 2: Blue-Teal Curtain-Wall Glass (Park Ave / 6th Ave / Financial District modernism)
    [createCurtainWallMaterial, {
      glassTint: 0x1a3a52,
      frameTint: 0x3b4c5b,
      windowWidth: 2.7,
      floorHeight: 3.9,
      litProbability: 0.60,
      warmth: 0.52,
      reflectivity: 0.92,
      seed: 63.5
    }],
    // 3: Dark Bronze / Charcoal Miesian Glass (Avenue of the Americas / Midtown West)
    [createCurtainWallMaterial, {
      glassTint: 0x242220,
      frameTint: 0x3c3631,
      windowWidth: 2.5,
      floorHeight: 3.8,
      litProbability: 0.64,
      warmth: 0.72,
      reflectivity: 0.88,
      seed: 81.9
    }],
    // 4: Silver / Ice-Blue Contemporary Supertall Glass (Billionaires' Row / Hudson Yards / WTC)
    [createCurtainWallMaterial, {
      glassTint: 0x264664,
      frameTint: 0xb0bcc8,
      windowWidth: 2.9,
      floorHeight: 4.1,
      litProbability: 0.58,
      warmth: 0.48,
      reflectivity: 0.95,
      seed: 94.3
    }]
  ];
  const materials = facades.map(([create, opts]) => create({ ...opts, footprintLocal: true }));
  const storeys = facades.map(([, opts]) => opts.floorHeight);

  const SCREENS_FROM = 7.5; // m, above the storefronts

  // Times Square's billboard-facing walls look onto Broadway and 7th Avenue between 42nd and 47th St.
  const TS = (() => {
    const def = (GEO.plazas || []).find((d) => d.name === 'Times Square');
    const ave7 = ALL_AVENUES.find((a) => a.id === '7');
    if (!def || !ave7) return null;
    const [ax, az] = def.a;
    const [bx, bz] = def.b;
    return {
      zN: streetZ(47) - 6,
      zS: streetZ(42) + 6,
      x7: ave7.x,
      half7: ave7.width * 0.5 + 1,
      halfB: def.w * 0.5 + 1,
      xAt: (z) => ax + ((z - az) / (bz - az)) * (bx - ax)
    };
  })();
  const inBowtie = (x, z) => !!TS && z > TS.zN && z < TS.zS && (Math.abs(x - TS.xAt(z)) < TS.halfB || Math.abs(x - TS.x7) < TS.half7);

  // Keep authored landmarks clear of surveyed buildings and architectural details.
  const LANDMARK_RESERVE = [
    ['Empire State Building'], ['Chrysler Building'], ['One Vanderbilt'], ['Grand Central Terminal'], ['MetLife Building'],
    ['Stephen A. Schwarzman Building'], ['One Times Square'], ['30 Rockefeller Plaza'], ['Citigroup Center'],
    ['Seagram Building', { x0: avenueX('park') + 20 }], ['Flatiron Building'], ['One World Trade Center'], ['New York Stock Exchange']
  ].map(([name, o]) => {
    const t = LANDMARK_SITES[name];
    if (!t) return null;
    return { height: Infinity, x: t.x, z: t.z, x0: t.x - t.w / 2 - 3, x1: t.x + t.w / 2 + 3, z0: t.z - t.d / 2 - 3, z1: t.z + t.d / 2 + 3, ...(o || {}) };
  }).filter(Boolean);
  // Keep the authored landmark models; the survey supplies the surrounding buildings.
  const surveyedBuildings = REAL_BUILDINGS.filter((b) => !LANDMARK_RESERVE.some((h) =>
    b.polygons.some((p) => polygonContains({ outer: p.outer, holes: [] }, h.x, h.z)))
    && !landmarkColliders.some((c) => b.minX < c.maxX && b.maxX > c.minX && b.minZ < c.maxZ && b.maxZ > c.minZ
      && b.polygons.some((p) => polygonBoxOverlaps(p, (c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2,
        (c.maxX - c.minX) / 2, (c.maxZ - c.minZ) / 2))));
  const landmarkReserves = [...LANDMARK_RESERVE, ...landmarkColliders.map((c) =>
    ({ x0: c.minX, x1: c.maxX, z0: c.minZ, z1: c.maxZ, height: c.maxY ?? Infinity }))];
  const hitR = (a, x0, x1, z0, z1) => a.x0 < x1 && a.x1 > x0 && a.z0 < z1 && a.z1 > z0;
  const buildingReserves = [];
  const reserveCells = new Map();
  function addReserve(r) {
    const index = buildingReserves.length;
    buildingReserves.push(r);
    for (let ix = Math.floor(r.x0 / 128); ix <= Math.floor(r.x1 / 128); ix++) {
      for (let iz = Math.floor(r.z0 / 128); iz <= Math.floor(r.z1 / 128); iz++) {
        const key = ix + ',' + iz;
        if (!reserveCells.has(key)) reserveCells.set(key, []);
        reserveCells.get(key).push(index);
      }
    }
  }
  for (const b of surveyedBuildings) addReserve({
    x0: b.minX, x1: b.maxX, z0: b.minZ, z1: b.maxZ, height: b.height + 0.22, polygons: b.polygons
  });
  function nearbyReserves(b, padding = 0) {
    const minX = b.minX - padding, maxX = b.maxX + padding;
    const minZ = b.minZ - padding, maxZ = b.maxZ + padding;
    const found = new Set();
    for (let ix = Math.floor(minX / 128); ix <= Math.floor(maxX / 128); ix++) {
      for (let iz = Math.floor(minZ / 128); iz <= Math.floor(maxZ / 128); iz++) {
        for (const index of reserveCells.get(ix + ',' + iz) || []) {
          if (hitR(buildingReserves[index], minX, maxX, minZ, maxZ)) found.add(index);
        }
      }
    }
    return Array.from(found, (index) => buildingReserves[index]);
  }
  function overlapsParkOrLandmark(minX, maxX, minZ, maxZ) {
    const cp = CENTRAL_PARK_BOUNDS;
    if (maxX > cp.minX && minX < cp.maxX && maxZ > cp.minZ && minZ < cp.maxZ) return true;
    return LANDMARK_RESERVE.some((h) => hitR(h, minX, maxX, minZ, maxZ));
  }

  for (const r of landmarkReserves) {
    addReserve({ ...r, polygons: [{ outer: [
      { x: r.x0, z: r.z0 }, { x: r.x1, z: r.z0 }, { x: r.x1, z: r.z1 }, { x: r.x0, z: r.z1 }
    ], holes: [] }] });
  }
  function reserveFireEscape(fe) {
    const cs = Math.cos(fe.facing), sn = Math.sin(fe.facing);
    const outer = [[-1.7, -0.55], [1.7, -0.55], [1.7, 0.57], [-1.7, 0.57]].map(([x, z]) =>
      ({ x: fe.x + x * cs + z * sn, z: fe.z - x * sn + z * cs }));
    const xs = outer.map((p) => p.x), zs = outer.map((p) => p.z);
    const r = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
      height: 0, polygons: [{ outer, holes: [] }] };
    addReserve(r);
    return r;
  }

  function addSurveyedFireEscapes(b, detail, storey, neighbours) {
    if (!b.year || b.year >= 1945 || b.height > 30) return;
    const floors = Math.floor((b.height + 0.22) / storey);
    if (floors < 3) return;
    const landings = Math.min(floors - 1, 7), h = (landings - 1) * storey + 1;
    for (const polygon of b.polygons) {
      for (const ring of [polygon.outer, ...polygon.holes]) {
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], c = ring[(i + 1) % ring.length];
          const dx = c.x - a.x, dz = c.z - a.z, length = Math.hypot(dx, dz);
          if (length < 4.6) continue;
          const nx = dz / length, nz = -dx / length;
          const count = length >= 15 ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const t = (k + 0.5) / count, x = a.x + dx * t, z = a.z + dz * t;
            // The clearance box starts just outside the wall, including on concave footprints.
            const bx = x + nx * 0.75, bz = z + nz * 0.75;
            if (neighbours.some((r) => hitR(r, bx - 2.1, bx + 2.1, bz - 2.1, bz + 2.1) && r.polygons.some((p) =>
              polygonBoxOverlaps(p, bx, bz, 1.9, 0.65, nz, nx)))) continue;
            const fe = {
              x: x + nx * 0.55, y: storey + 0.1, z: z + nz * 0.55, h, storey, landings,
              facing: Math.atan2(nx, nz)
            };
            detail.fireEscapes.push(fe);
            neighbours.push(reserveFireEscape(fe));
            if (detail.fireEscapes.length === 4) return;
          }
        }
      }
    }
  }

  const surveyedBuckets = materials.map(() => []);
  const detailsToPlace = [];
  for (const b of surveyedBuildings) {
    const seed = Math.round(b.cx * 31 + b.cz * 17);
    const rand = mulberry32(seed);
    const tone = rand();
    const mat = b.year && b.year < 1945 ? (tone < 0.8 ? 0 : 1)
      : b.year && b.year < 1980 ? (tone < 0.55 ? 0 : 3)
        : tone < 0.6 ? 2 : 4;
    // The survey has no building-use data; choose retail independently of facade style and roof details.
    const storefronts = b.height >= 6 && mulberry32(seed ^ 0x53544f52)() < 0.55;
    const record = { ...b, tone, storefronts };
    surveyedBuckets[mat].push(record);
    const detail = {
      cx: b.cx, cz: b.cz, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ,
      cornices: [], waterTowers: [], hvacUnits: [], fireEscapes: [], awnings: [], scaffoldSheds: [], footprints: []
    };
    // Filled by addBuildingDetails below: shops under an awning leave the name to it (createBuildingFootprints)
    record.awnings = detail.awnings;
    const top = b.height + 0.22;
    for (const polygon of b.polygons) {
      const xs = polygon.outer.map((p) => p.x), zs = polygon.outer.map((p) => p.z);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
      colliders.push({ minX, maxX, minZ, maxZ, minY: 0, maxY: top, polygon });
      detail.footprints.push({ h: top, pts: polygon.outer, holes: polygon.holes });
    }
    const neighbours = nearbyReserves(b, 6);
    addSurveyedFireEscapes(b, detail, storeys[mat], neighbours);
    detailsToPlace.push({ b: record, detail, masonry: mat < 2, rand, groundFloor: storeys[mat] });
    allBlocks.push(detail);
  }
  // Reserve every fire escape before placing storefronts on neighbouring buildings.
  for (const { b, detail, masonry, rand, groundFloor } of detailsToPlace) {
    const neighbours = nearbyReserves(b, 6);
    for (const reserve of addBuildingDetails(b, detail, { masonry, rand, neighbours, groundFloor })) addReserve(reserve);
    details.add(detail);
  }
  // Shop walls draw their ground floor with the storefront material, at each facade's own storey height
  const footprints = createBuildingFootprints(surveyedBuckets.map((records, i) => ({ material: materials[i], records,
    getNeighbours: i < 2 ? b => nearbyReserves(b, 2) : undefined, groundFloor: storeys[i] })), createStorefrontMaterial());
  const relief = createFacadeRelief(group, [...footprints.children]);
  group.add(footprints);

  // Narrow empty lots become sitting areas with trees.
  {
    const plazas = pavedPlazaRects || [];
    const sites = parkTreeSites;
    const hit = (r, x0, x1, z0, z1) => r.minX < x1 && r.maxX > x0 && r.minZ < z1 && r.maxZ > z0;
    for (const s of (sites && sidewalkBlocks) || []) {
      const x0 = s.cx - s.w / 2;
      const x1 = s.cx + s.w / 2;
      const z0 = s.cz - s.d / 2;
      const z1 = s.cz + s.d / 2;
      if (s.cover || (s.block && (s.block.median || s.block.park > 0.6))) continue;
      const narrow = Math.min(s.w, s.d);
      if (narrow < 8 || narrow > 26 || Math.max(s.w, s.d) < 20) continue;
      if (allBlocks.some((b) => hit(b, x0 + 2, x1 - 2, z0 + 2, z1 - 2)) || plazas.some((r) => hit(r, x0, x1, z0, z1))) continue;
      if (overlapsParkOrLandmark(x0, x1, z0, z1)) continue;
      const alongX = s.w > s.d;
      const len = alongX ? s.w : s.d;
      const n = Math.max(1, Math.floor((len - 6) / 8));
      const lanes = narrow >= 15 ? [-narrow / 4, narrow / 4] : [0];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5;
        for (const [j, o] of lanes.entries()) {
          const u = (len - 6) * t + (j % 2) * 2;
          const x = alongX ? s.cx + u : s.cx + o;
          const z = alongX ? s.cz + o : s.cz + u;
          const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
          sites.push({ x, y: 0.22, z, scale: 0.8 + h * 0.3, species: h < 0.55 ? 1 : 0, tier: 1 });
        }
      }
    }
  }

  // Times Square: advertising screens up every street wall that looks onto the bowtie (podiums and the tower shafts set
  // back above them alike), from above the storefront marquees to ~62 m (billboards.js)
  if (TS) {
    const random = mulberry32(1904); // when Longacre Square became Times Square
    const builder = new BillboardBuilder();
    for (const b of surveyedBuildings) {
      if (b.maxZ < TS.zN - 40 || b.minZ > TS.zS + 40 || Math.abs(b.cx - TS.x7) > 280) continue;
      const top = Math.min(b.height + 0.22 - 2, 62);
      for (const { outer } of b.polygons) {
        for (let i = 0; i < outer.length; i++) {
          const a = outer[i], c = outer[(i + 1) % outer.length];
          const dx = c.x - a.x, dz = c.z - a.z, length = Math.hypot(dx, dz);
          if (length < 8 || top < SCREENS_FROM + 8) continue;
          const at = { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, nx: dz / length, nz: -dx / length };
          const seen = [0.2, 0.5, 0.8].some((t) => [6, 12, 20, 30].some((d) => {
            const u = (t - 0.5) * length;
            return inBowtie(at.x + at.nx * d - at.nz * u, at.z + at.nz * d + at.nx * u);
          }));
          if (seen) coverWall(builder, at, length, SCREENS_FROM, top, random);
        }
      }
    }
    group.add(builder.build('TimesSquare'));
  }

  details.update(0, 62, true); // around 5th Ave & 42nd St

  scene.add(group);
  return {
    group,
    colliders,
    allBlocks,
    update: details.update,
    updateLights: details.updateLights,
    updateRelief: relief.update,
    shopLights: footprints.userData.shopLights
  };
}

export { buildCityBlocks };
