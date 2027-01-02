import * as THREE from 'three/webgpu';
import { createPreWarBuildingMaterial, createCurtainWallMaterial, createStorefrontMaterial } from '../../engine/city/tsl-materials.js';
import { createBuildingFootprints } from '../../engine/city/building-footprints.js';
import { createFacadeRelief } from '../../engine/city/facade-relief.js';
import { addBuildingDetails } from '../../engine/city/building-details.js';
import { createBuildingDetails } from '../../engine/city/building-stream.js';
import { polygonContains } from '../../engine/shared/building-collision.js';
import { mulberry32 } from '../../engine/shared/random.js';
import { footingOf, groundAt, hasTerrain } from '../../engine/shared/terrain.js';
import { createReader } from './decode.js';
import { buildRoofs, boxOf } from './roofs.js';
import { buildMansards } from './mansards.js';
import { buildNeonSigns } from './neon-signs.js';
import { buildGables } from './gables.js';

// OpenStreetMap's buildings in the shared facades: walls take the colour and finish they are mapped with, or those of
// their neighbourhood, storeys and windows follow what each is used for, shops open where the map has shops

const STONE = 0, BRICK = 1, RENDER = 2, TILE = 3; // wallPaint's finishes
const FACADES = {
  glassBlue: [createCurtainWallMaterial, { glassTint: 0x1d3f57, frameTint: 0x4d5b67, windowWidth: 2.7, floorHeight: 3.9, litProbability: 0.6, warmth: 0.5, reflectivity: 0.92, seed: 13.1 }],
  glassSilver: [createCurtainWallMaterial, { glassTint: 0x2b4f6c, frameTint: 0xb4c0cb, windowWidth: 2.9, floorHeight: 4.1, litProbability: 0.58, warmth: 0.46, reflectivity: 0.95, seed: 31.7 }],
  glassDark: [createCurtainWallMaterial, { glassTint: 0x1c2327, frameTint: 0x363d42, windowWidth: 2.5, floorHeight: 3.8, litProbability: 0.62, warmth: 0.6, reflectivity: 0.88, seed: 52.3 }],
  glassGreen: [createCurtainWallMaterial, { glassTint: 0x27453f, frameTint: 0x8a9691, windowWidth: 3.0, floorHeight: 3.9, litProbability: 0.6, warmth: 0.55, reflectivity: 0.9, seed: 71.9 }],
  glassBronze: [createCurtainWallMaterial, { glassTint: 0x3b3126, frameTint: 0x8a7d6c, windowWidth: 2.6, floorHeight: 3.7, litProbability: 0.62, warmth: 0.72, reflectivity: 0.9, seed: 89.3 }],
  // House fronts and shophouses, flats, offices and hotels, older commercial blocks
  house: [createPreWarBuildingMaterial, { windowWidth: 1.8, floorHeight: 3.3, windowRatioX: 0.5, windowRatioY: 0.6, litProbability: 0.52, warmth: 0.88, seed: 19.3, cornerPier: 0.5 }],
  shophouse: [createPreWarBuildingMaterial, { windowWidth: 1.9, floorHeight: 3.6, windowRatioX: 0.44, windowRatioY: 0.62, litProbability: 0.5, warmth: 0.88, seed: 23.9, cornerPier: 0.35, shutters: true }],
  flat: [createPreWarBuildingMaterial, { windowWidth: 2.7, floorHeight: 3.0, windowRatioX: 0.62, windowRatioY: 0.52, litProbability: 0.6, warmth: 0.82, seed: 7.9, cornerPier: 0.7 }],
  office: [createPreWarBuildingMaterial, { windowWidth: 3.1, floorHeight: 3.7, windowRatioX: 0.78, windowRatioY: 0.56, litProbability: 0.56, warmth: 0.62, seed: 43.3, cornerPier: 0.8 }],
  block: [createPreWarBuildingMaterial, { windowWidth: 2.5, floorHeight: 3.9, windowRatioX: 0.54, windowRatioY: 0.62, litProbability: 0.5, warmth: 0.84, seed: 61.1 }],
  // Colonnaded retail arcades (Park Lane Shopper's Boulevard and similar glazed low-rise galleries)
  arcade: [createPreWarBuildingMaterial, { windowWidth: 3.6, floorHeight: 4.1, windowRatioX: 0.74, windowRatioY: 0.68, litProbability: 0.72, warmth: 0.74, seed: 79.3, cornerPier: 0.65, airConditioners: 0 }],
  // Of one city or another: Hong Kong's tenements and residential estates, Paris before and after Haussmann, San Francisco's row houses, Tokyo's stacks of
  // bars and shops, Sydney's iron lace and sandstone, Amsterdam's
  // canal houses and brick blocks, London's terraces
  tenement: [createPreWarBuildingMaterial, { windowWidth: 2.1, floorHeight: 3.0, windowRatioX: 0.68, windowRatioY: 0.5, litProbability: 0.64, warmth: 0.6, seed: 37.7, cornerPier: 0.3, ledges: true }],
  hkEstate: [createPreWarBuildingMaterial, { windowWidth: 2.25, floorHeight: 2.95, windowRatioX: 0.64, windowRatioY: 0.48, litProbability: 0.62, warmth: 0.76, seed: 59.7, cornerPier: 0.45, ledges: true, airConditioners: 0.22 }],
  haussmann: [createPreWarBuildingMaterial, { windowWidth: 2.3, floorHeight: 3.3, windowRatioX: 0.46, windowRatioY: 0.74, litProbability: 0.5, warmth: 0.9, seed: 83.1, cornerPier: 0.5, balconies: [2, 5] }],
  oldtown: [createPreWarBuildingMaterial, { windowWidth: 2.0, floorHeight: 3.1, windowRatioX: 0.44, windowRatioY: 0.66, litProbability: 0.5, warmth: 0.9, seed: 29.3, cornerPier: 0.4, shutters: [0xe6e4dc, 0xb9c0c0, 0xd5d8d4, 0x8f9da3, 0xf0eee6, 0xa9b4ae] }],
  victorian: [createPreWarBuildingMaterial, { windowWidth: 1.45, floorHeight: 3.4, windowRatioX: 0.56, windowRatioY: 0.66, litProbability: 0.5, warmth: 0.88, seed: 57.3, cornerPier: 0.25 }],
  zakkyo: [createPreWarBuildingMaterial, { windowWidth: 2.5, floorHeight: 3.5, windowRatioX: 0.82, windowRatioY: 0.52, litProbability: 0.8, warmth: 0.45, seed: 91.3, cornerPier: 0.45 }],
  filigree: [createPreWarBuildingMaterial, { windowWidth: 2.1, floorHeight: 3.5, windowRatioX: 0.46, windowRatioY: 0.68, litProbability: 0.5, warmth: 0.88, seed: 73.7, cornerPier: 0.35, balconies: [1] }],
  sandstone: [createPreWarBuildingMaterial, { windowWidth: 2.4, floorHeight: 3.7, windowRatioX: 0.42, windowRatioY: 0.62, litProbability: 0.5, warmth: 0.9, seed: 67.9, cornerPier: 0.6 }],
  canalhouse: [createPreWarBuildingMaterial, { windowWidth: 1.75, floorHeight: 3.3, windowRatioX: 0.62, windowRatioY: 0.7, litProbability: 0.55, warmth: 0.88, seed: 97.1, cornerPier: 0.25 }],
  schoolbrick: [createPreWarBuildingMaterial, { windowWidth: 2.0, floorHeight: 3.1, windowRatioX: 0.66, windowRatioY: 0.58, litProbability: 0.55, warmth: 0.86, seed: 41.3, cornerPier: 0.4 }],
  georgian: [createPreWarBuildingMaterial, { windowWidth: 2.2, floorHeight: 3.4, windowRatioX: 0.46, windowRatioY: 0.62, litProbability: 0.5, warmth: 0.86, seed: 47.9, cornerPier: 0.5 }],
  // Shanghai's lane houses and the banks of the Bund, the broad windows of Chicago's first skyscrapers, Istanbul's wooden houses and
  // the flats of Beyoğlu, Rio's blocks of balconies and its hillside houses
  lilong: [createPreWarBuildingMaterial, { windowWidth: 1.9, floorHeight: 3.2, windowRatioX: 0.5, windowRatioY: 0.58, litProbability: 0.52, warmth: 0.88, seed: 33.7, cornerPier: 0.35 }],
  bund: [createPreWarBuildingMaterial, { windowWidth: 2.7, floorHeight: 4.3, windowRatioX: 0.44, windowRatioY: 0.68, litProbability: 0.52, warmth: 0.9, seed: 77.3, cornerPier: 0.8 }],
  chicagoschool: [createPreWarBuildingMaterial, { windowWidth: 3.5, floorHeight: 3.9, windowRatioX: 0.8, windowRatioY: 0.64, litProbability: 0.54, warmth: 0.76, seed: 21.1, cornerPier: 0.6 }],
  ottoman: [createPreWarBuildingMaterial, { windowWidth: 1.6, floorHeight: 3.0, windowRatioX: 0.5, windowRatioY: 0.64, litProbability: 0.5, warmth: 0.92, seed: 87.7, cornerPier: 0.3 }],
  beyoglu: [createPreWarBuildingMaterial, { windowWidth: 1.95, floorHeight: 3.2, windowRatioX: 0.48, windowRatioY: 0.68, litProbability: 0.56, warmth: 0.9, seed: 63.1, cornerPier: 0.35, balconies: [2] }],
  carioca: [createPreWarBuildingMaterial, { windowWidth: 3.0, floorHeight: 3.0, windowRatioX: 0.8, windowRatioY: 0.56, litProbability: 0.6, warmth: 0.8, seed: 53.9, cornerPier: 0.4, balconies: [2, 4, 6, 8, 10] }],
  favela: [createPreWarBuildingMaterial, { windowWidth: 2.7, floorHeight: 2.8, windowRatioX: 0.38, windowRatioY: 0.42, litProbability: 0.7, warmth: 0.72, seed: 11.9, cornerPier: 0.4 }],
  // City walls: loopholes
  rampart: [createPreWarBuildingMaterial, { windowWidth: 9, floorHeight: 7, windowRatioX: 0.035, windowRatioY: 0.2, litProbability: 0, warmth: 0.8, seed: 5.3 }]
};
// The facade that a neighbourhood's buildings have up to some height, whatever they are used for
const LOCAL = { tenements: ['tenement', 62], haussmann: ['haussmann', 36], oldtown: ['oldtown', 30], terraces: ['georgian', 24], victorian: ['victorian', 17], neon: ['zakkyo', 48], filigree: ['filigree', 13], sandstone: ['sandstone', 20], canal: ['canalhouse', 21], amsterdamschool: ['schoolbrick', 22],
  lilong: ['lilong', 14], bund: ['bund', 58], chicagoschool: ['chicagoschool', 78], ottoman: ['ottoman', 13], beyoglu: ['beyoglu', 28], carioca: ['carioca', 80], favela: ['favela', 17] };
const PITCHED = { lilong: ['gabled', 14], ottoman: ['hipped', 14], beyoglu: ['hipped', 24] }; // the roofs of these where nobody has mapped them
const BRICKWORK = new Set(['block', 'georgian', 'canalhouse', 'schoolbrick', 'lilong', 'chicagoschool']);
const MANSARD = { haussmann: 3.4, oldtown: 2.9 }; // how high the roofs of these rise (m)
const HOMES = new Set(['house', 'terrace', 'detached', 'semidetached_house', 'bungalow', 'residential', 'shed', 'garage', 'garages']);
const FLATS = new Set(['apartments', 'dormitory', 'hotel']);
const WORK = new Set(['office', 'commercial', 'retail', 'hospital', 'university', 'parking', 'train_station', 'transportation', 'school', 'college']);
const CIVIC = new Set(['public', 'civic', 'government', 'church', 'cathedral', 'chapel', 'mosque', 'temple', 'religious', 'museum', 'library', 'palace', 'castle']);
const SHEDS = new Set(['industrial', 'warehouse', 'service', 'garage', 'garages', 'shed']);

const linear = (hex) => new THREE.Color(hex);

/** The geodata's buildings: { polygons, base, top (m), type, colour, finish, roof, roofColour, year, shop, bounds } */
function decodeBuildings({ types, colours, roofs, data }) {
  const reader = createReader(data), out = [];
  while (!reader.done()) {
    const rings = reader.next();
    const [top, base, type, colour, finish, roof, roofColour, year, shop] = Array.from({ length: 9 }, reader.next);
    const [outer, ...holes] = Array.from({ length: rings }, reader.ring);
    const xs = outer.map((p) => p.x), zs = outer.map((p) => p.z);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    out.push({
      polygons: [{ outer, holes }], top: top / 10, base: base / 10, type: types[type], colour: colours[colour], finish,
      roof: roofs[roof], roofColour: colours[roofColour], year, shop: !!shop,
      minX, maxX, minZ, maxZ, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2
    });
  }
  return out;
}

// Pick a curtain-wall tint from a mapped/calibrated glass colour when present, otherwise vary by seed.
function glassOf(b, r) {
  if (b.colour) {
    const hsl = {};
    linear(b.colour).getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.l < 0.27 && (hsl.h < 0.05 || hsl.h > 0.16)) return 'glassDark';
    if ((hsl.h < 0.16 || hsl.h > 0.88) && hsl.s > 0.07) return 'glassBronze';
    if (hsl.h >= 0.26 && hsl.h <= 0.52 && hsl.s > 0.1) return 'glassGreen';
    if (hsl.l > 0.45 || hsl.s < 0.13) return 'glassSilver';
    return 'glassBlue';
  }
  return ['glassBlue', 'glassSilver', 'glassDark', 'glassGreen'][Math.floor(r * 4)];
}

// Which facade a building gets, before terraces of `house` fronts become shophouses: glass for the towers of the last fifty years, masonry for the rest
function facadeOf(b, style, r, palettes) {
  const height = b.top;
  const glass = () => glassOf(b, r);
  if (b.type === 'city_wall') return 'rampart';
  if (b.finish === 7) return 'arcade';
  if (b.finish === 4) return glass();
  if ((b.finish === 1 || b.finish === 2) && b.year && b.year < 1945) return 'block';
  if (b.finish === 1 && (b.type === 'hotel' || b.type === 'commercial') && height >= 16) return 'block';
  if (style === 'housing' && palettes.hkEstate && height >= 16) return 'hkEstate';
  const local = LOCAL[style];
  if (local && height < local[1] && height > 6.5 && b.finish !== 4 && !CIVIC.has(b.type) && !SHEDS.has(b.type) && b.type !== 'roof') return local[0];
  if (HOMES.has(b.type) && height < 16) return 'house';
  if (b.year && b.year < 1950) return height < 13 && style !== 'brick' ? 'house' : 'block';
  if (FLATS.has(b.type) || b.type === 'residential') return height > 90 && r < 0.45 ? glass() : height < 11 ? 'house' : 'flat';
  if (CIVIC.has(b.type)) return height > 45 ? 'office' : 'block';
  if (height >= 70) return r < 0.72 ? glass() : 'office';
  if (style === 'glass-towers') return height > 26 && r < 0.62 ? glass() : height > 14 ? 'office' : 'block';
  if (style === 'shophouses' || style === 'houses') return height < 17 ? 'house' : 'flat';
  if (style === 'housing') return height < 11 ? 'house' : 'flat';
  if (style === 'brick' || style === 'warehouses') return 'block';
  if (style === 'offices') return height > 18 && r < 0.45 ? glass() : 'office';
  if (WORK.has(b.type)) return height > 30 && r < 0.35 ? glass() : 'office';
  return height < 10 ? 'house' : r < 0.5 ? 'flat' : 'office';
}

// A mapped colour made a paint: no fluorescent walls, no walls brighter than whitewash
function wallColour(hex) {
  const c = linear(hex), hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return c.setHSL(hsl.h, Math.min(hsl.s, 0.5), THREE.MathUtils.clamp(hsl.l, 0.16, 0.86), THREE.SRGBColorSpace);
}

function paintOf(b, facade, style, palettes, r) {
  const brick = b.finish === 2 || (!b.finish && !b.colour && (BRICKWORK.has(facade) || (b.year && b.year < 1935 && !MANSARD[facade] && facade !== 'victorian')) && r < palettes.brickShare);
  const tile = b.finish === 6 || (!b.finish && (facade === 'tenement' || facade === 'hkEstate'));
  const finish = b.finish === 1 || b.finish === 7 ? STONE : brick ? BRICK : tile ? TILE
    : (facade === 'block' || facade === 'haussmann' || facade === 'sandstone' || facade === 'bund' || facade === 'rampart') && b.finish !== 3 ? STONE : RENDER;
  let colour;
  if (b.colour) colour = wallColour(b.colour);
  else {
    const palette = brick ? palettes.brick : palettes[facade] ?? (facade === 'hkEstate' ? palettes.flat : facade === 'rampart' ? palettes.block : null) ?? palettes.office;
    colour = linear(palette[Math.floor(((r * 7.31) % 1) * palette.length)]);
    colour.multiplyScalar(0.92 + ((r * 13.7) % 1) * 0.16);
  }
  return [colour.r, colour.g, colour.b, finish];
}

// Whether a building without a mapped roof has a pitched one
function pitched(b, facade, style, palettes, r) {
  if (b.base > 0.5 || b.polygons[0].holes.length || b.top > (PITCHED[facade]?.[1] ?? 17) || SHEDS.has(b.type) || b.type === 'roof' || facade === 'rampart') return null;
  if (PITCHED[facade]) return b.top < PITCHED[facade][1] && Math.min(b.maxX - b.minX, b.maxZ - b.minZ) < 22 && r < palettes.pitchedShare ? PITCHED[facade][0] : null;
  if (facade !== 'house') return null;
  if (style === 'shophouses') return 'gabled';
  if (HOMES.has(b.type) || style === 'houses') return r < palettes.pitchedShare ? (r < palettes.pitchedShare * 0.7 ? 'gabled' : 'hipped') : null;
  return null;
}

function buildBuildings(scene, config, landmarkColliders, { palettes }) {
  const group = new THREE.Group();
  group.name = 'CityBlocks';
  const records = Object.fromEntries(Object.keys(FACADES).map((k) => [k, []]));
  const colliders = [], allBlocks = [], roofs = [], mansards = [], signWalls = [], toDetail = [];
  const details = createBuildingDetails(group, scene, config.ISLAND_BOUNDS);

  // What stands where, for party walls and for keeping details clear of the neighbours
  const cells = new Map();
  const reserve = (r) => {
    for (let ix = Math.floor(r.x0 / 64); ix <= Math.floor(r.x1 / 64); ix++) {
      for (let iz = Math.floor(r.z0 / 64); iz <= Math.floor(r.z1 / 64); iz++) {
        const key = ix * 100000 + iz;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(r);
      }
    }
  };
  const nearby = (b, padding) => {
    const x0 = b.minX - padding, x1 = b.maxX + padding, z0 = b.minZ - padding, z1 = b.maxZ + padding;
    const found = new Set();
    for (let ix = Math.floor(x0 / 64); ix <= Math.floor(x1 / 64); ix++) {
      for (let iz = Math.floor(z0 / 64); iz <= Math.floor(z1 / 64); iz++) {
        for (const r of cells.get(ix * 100000 + iz) ?? []) if (r.x0 < x1 && r.x1 > x0 && r.z0 < z1 && r.z1 > z0) found.add(r);
      }
    }
    return [...found];
  };

  const buildings = [...decodeBuildings(config.GEO.buildings)];
  const footings = standBuildings(buildings);
  for (const b of buildings) {
    const { outer } = b.polygons[0];
    const seed = Math.round(b.cx * 31 + b.cz * 17);
    const rand = mulberry32(seed), tone = rand(), pick = rand();
    const style = config.districtAt(b.cx, b.cz)?.style ?? 'generic';
    const kind = facadeOf(b, style, pick, palettes);
    const facade = kind === 'house' && style === 'shophouses' ? 'shophouse' : kind;
    const masonry = !facade.startsWith('glass');
    const base = b.base > 0.5 ? b.base : 0;

    // Pitched roofs stand on walls that end lower, within the mapped height
    const box = boxOf(outer);
    const filled = box.fill > (b.roof === 'dome' ? 0.7 : 0.8); // (octagons carry domes)
    const roofKind = b.roof && b.roof !== 'flat' ? b.roof : pitched(b, kind, style, palettes, pick);
    let height = b.top;
    const mansard = MANSARD[facade] && !base && b.roof !== 'flat' && b.top > 9;
    if (mansard) {
      const storey = FACADES[facade][1].floorHeight, rise = MANSARD[facade];
      height = Math.max(2, Math.round((b.top - rise) / storey)) * storey + 0.25;
    } else if (roofKind && filled && b.top - base < 60) {
      const roof = { kind: roofKind, box, base, top: b.top, colour: b.roofColour, street: facade === 'shophouse' ? config.streetDirection(b.cx, b.cz) : null, tone };
      const rise = roofRise(roof);
      height = Math.max(base + 2.4, b.top - rise);
      if (kind === 'house' || PITCHED[kind]) { // whole storeys under the eaves
        const storey = FACADES[facade][1].floorHeight;
        height = Math.max(facade === 'shophouse' ? 2 : 1, Math.round((b.top - rise * 0.5) / storey)) * storey + 0.25;
      }
      roof.eaves = height;
      roof.top = height + rise;
      roofs.push(roof);
    }

    const paint = paintOf(b, facade, style, palettes, tone);
    const heritage = b.year && b.year < 1945 && (b.finish === 1 || b.finish === 2);
    const storefronts = !base && height >= 4.4 && !CIVIC.has(b.type) && (!heritage || b.shop) && (b.shop || b.type === 'retail' || b.type === 'commercial'
      || facade === 'arcade' || facade === 'shophouse' || (facade === 'tenement' && tone < 0.88) || (style === 'neon' && height < 60 && tone < 0.92) || (MANSARD[facade] && tone < 0.6) || (facade === 'georgian' && tone < 0.45) || (facade === 'canalhouse' && tone < 0.3) || (facade === 'bund' && tone < 0.4) || (facade === 'chicagoschool' && tone < 0.85) || (facade === 'beyoglu' && tone < 0.7) || (facade === 'ottoman' && tone < 0.45) || (facade === 'carioca' && tone < 0.35) || (facade === 'lilong' && tone < 0.35) || (style === 'glass-towers' && masonry && tone < 0.6) || (style === 'brick' && tone < 0.7));
    const footing = footings.get(b);
    let { lift, low } = footing;
    // Ground low colonnaded arcades built into park retaining slopes (such as Park Lane along Kowloon Park) to the street edge.
    if (facade === 'arcade' && !base && lift - low > 1.2 && height < 15) {
      const drop = lift - (low + 0.4);
      lift = low + 0.4;
      height = Math.max(height, drop + 7.2);
    }
    const record = { ...b, height, base, tone, seed, storefronts, paint, lift, low: base ? Infinity : low };
    records[facade].push(record);
    if (roofs.length && roofs[roofs.length - 1].box === box) Object.assign(roofs[roofs.length - 1], { paint, lift });
    if (mansard) mansards.push({ ring: outer, holes: b.polygons[0].holes, eaves: height + lift, rise: MANSARD[facade], tone, seed, paint });
    if (palettes.neon && storefronts && masonry && facade !== 'arcade' && !heritage && (palettes.neon.styles?.includes(style) ?? true)) signWalls.push(record);

    const top = height + 0.22;
    if (b.type !== 'roof') colliders.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, minY: base, maxY: top, polygon: b.polygons[0] });
    const detail = {
      cx: b.cx, cz: b.cz, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ,
      cornices: [], waterTowers: [], hvacUnits: [], fireEscapes: [], awnings: [], scaffoldSheds: [],
      footprints: base > 3 ? [] : [{ h: top, pts: outer }]
    };
    allBlocks.push(detail);
    if (!base) {
      record.awnings = detail.awnings;
      reserve({ x0: b.minX, x1: b.maxX, z0: b.minZ, z1: b.maxZ, height: top, lift, polygons: b.polygons });
      toDetail.push({ record, detail, masonry, rand, flat: height === b.top, groundFloor: FACADES[facade][1].floorHeight });
    }

    // Towers end in a plant storey set back from their edges
    if (!b.roof && b.top - base > 45 && box.hx > 9 && box.hz > 9) {
      const share = 0.5 + tone * 0.22;
      const crown = outer.map((p) => ({ x: b.cx + (p.x - b.cx) * share, z: b.cz + (p.z - b.cz) * share }));
      if (crown.every((p) => polygonContains({ outer, holes: b.polygons[0].holes }, p.x, p.z))) {
        records[facade].push({ ...record, polygons: [{ outer: crown, holes: [] }], base: top - 0.22, height: b.top + 4 + tone * 4, storefronts: false, awnings: [], low: Infinity });
      }
    }
  }
  for (const c of landmarkColliders) {
    reserve({ x0: c.minX, x1: c.maxX, z0: c.minZ, z1: c.maxZ, height: c.maxY, lift: groundAt((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2), polygons: [{ outer: [
      { x: c.minX, z: c.minZ }, { x: c.maxX, z: c.minZ }, { x: c.maxX, z: c.maxZ }, { x: c.minX, z: c.maxZ }
    ], holes: [] }] });
  }

  for (const { record, detail, masonry, rand, flat, groundFloor } of toDetail) {
    for (const r of addBuildingDetails(record, detail, { masonry, rand, neighbours: nearby(record, 6), groundFloor })) reserve(r);
    detail.waterTowers.length = 0;
    if (!flat) detail.cornices.length = detail.hvacUnits.length = 0;
    // Awnings and scaffolds hang over sidewalks, not over the roadway
    detail.awnings = keepOnCurb(detail.awnings, config);
    record.awnings = detail.awnings;
    detail.scaffoldSheds = keepOnCurb(detail.scaffoldSheds, config);
    for (const list of [detail.cornices, detail.hvacUnits, detail.fireEscapes, detail.awnings]) for (const item of list) item.y += record.lift;
    for (const shed of detail.scaffoldSheds) shed.y += groundAt(shed.x, shed.z);
    details.add(detail);
  }

  const standsAt = (x, z, height) => (cells.get(Math.floor(x / 64) * 100000 + Math.floor(z / 64)) ?? []).some((r) =>
    r.height + r.lift > height && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && r.polygons.some((p) => polygonContains(p, x, z)));
  records.victorian.push(...records.victorian.flatMap((b) => bayWindows(b, streetWalls(b, config, standsAt))));
  const buckets = Object.entries(records).filter(([, list]) => list.length).map(([name, list]) => {
    const [create, options] = FACADES[name];
    const masonry = create === createPreWarBuildingMaterial;
    const airConditioners = options.airConditioners ?? (name === 'tenement' ? 0.46 : name === 'block' ? palettes.airConditioners * 0.2 : palettes.airConditioners);
    return {
      material: create({ ...options, footprintLocal: true, ...(masonry && { painted: true, airConditioners }) }),
      records: list,
      getNeighbours: masonry ? (b) => nearby(b, 2) : undefined,
      groundFloor: options.floorHeight
    };
  });
  const footprints = createBuildingFootprints(buckets, createStorefrontMaterial());
  const relief = createFacadeRelief(group, [...footprints.children]);
  group.add(footprints);
  buildRoofs(group, roofs, palettes);
  buildMansards(group, mansards, standsAt);
  if (records.canalhouse.length) buildGables(group, records.canalhouse.map((b) => ({ ...b, walls: streetWalls(b, config, standsAt, 3.6) })));
  if (palettes.neon) buildNeonSigns(group, signWalls.flatMap((b) => streetWalls(b, config, standsAt)), (x, z) => !standsAt(x, z, 3 + groundAt(x, z)), palettes.neon === true ? {} : palettes.neon);
  scene.add(group);
  return { group, colliders, allBlocks, update: details.update, updateLights: details.updateLights, updateRelief: relief.update, shopLights: footprints.userData.shopLights };
}

/** The bay windows of a row house, over its ground floor: records of their own, a storey up on its street front */
function bayWindows(house, walls) {
  const storey = FACADES.victorian[1].floorHeight, top = Math.floor((house.height - 0.2) / storey) * storey;
  if (house.base || top < storey * 2 - 0.1) return [];
  const OUT = 0.95, WIDE = 3.1, SLANT = 0.7; // m
  return walls.flatMap(({ x, z, ux, uz, nx, nz, length }) => {
    const count = Math.max(1, Math.round(length / 7.2));
    return Array.from({ length: count }, (_, i) => {
      // To one side of a narrow front, the door on the other
      const s = (i + (count === 1 && length < 9 ? (house.tone < 0.5 ? 0.36 : 0.64) : 0.5)) * (length / count) - length / 2;
      const at = (along, out) => ({ x: x + ux * (s + along) + nx * out, z: z + uz * (s + along) + nz * out });
      const outer = [at(-WIDE / 2, -0.1), at(-WIDE / 2 + SLANT, OUT), at(WIDE / 2 - SLANT, OUT), at(WIDE / 2, -0.1)];
      const xs = outer.map((p) => p.x), zs = outer.map((p) => p.z);
      return {
        ...house, polygons: [{ outer, holes: [] }], base: storey - 0.22, height: top, storefronts: false, awnings: [], low: Infinity,
        minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs)
      };
    });
  });
}

/** What every building stands at on the hills: { lift, low } (footingOf). Parts over others stand as those do. */
function standBuildings(buildings) {
  const footings = new Map(buildings.map((b) => [b, footingOf(b.polygons[0].outer)]));
  if (!hasTerrain()) return footings;
  const cells = new Map(), key = (x, z) => Math.floor(x / 64) * 100000 + Math.floor(z / 64);
  for (const b of buildings) {
    for (let x = b.minX; x < b.maxX + 64; x += 64) for (let z = b.minZ; z < b.maxZ + 64; z += 64) {
      const k = key(x, z);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(b);
    }
  }
  const holds = (b, { x, z }) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && polygonContains(b.polygons[0], x, z);
  for (const part of buildings.filter((b) => b.base > 0.5).sort((a, b) => a.base - b.base)) {
    const middle = { x: part.cx, z: part.cz };
    let under = null;
    for (const b of cells.get(key(part.cx, part.cz)) ?? []) {
      if (b !== part && b.base < part.base && holds(b, middle) && (!under || Math.abs(b.top - part.base) < Math.abs(under.top - part.base))) under = b;
    }
    if (under) footings.set(part, footings.get(under));
  }
  return footings;
}

/** The walls of a building over a sidewalk: { x, z, ux, uz, nx, nz, length, height, lift, seed } */
function streetWalls({ polygons, height, seed, lift }, config, standsAt, shortest = 5.5) {
  const { outer } = polygons[0], walls = [];
  let area = 0;
  for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) area += outer[j].x * outer[i].z - outer[i].x * outer[j].z;
  outer.forEach((a, i) => {
    const b = outer[(i + 1) % outer.length], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < shortest) return;
    const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
    const nx = uz * Math.sign(area), nz = -ux * Math.sign(area), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const roadway = [5, 7.5, 10].some((d) => !config.blockAt(x + nx * d, z + nz * d));
    if (roadway && !standsAt(x + nx * 2, z + nz * 2, 3 + lift)) walls.push({ x, z, ux, uz, nx, nz, length, height, lift, seed: seed ^ (i * 7919) });
  });
  return walls;
}

const keepOnCurb = (items, config) => items.filter((a) => {
  const nx = Math.cos(a.ry), nz = -Math.sin(a.ry);
  return !!config.blockAt(a.x + nx * a.w * 0.5, a.z + nz * a.w * 0.5);
});

/** How far a pitched roof rises over its eaves (m) */
function roofRise({ kind, box, top, base, street }) {
  const across = street ? 5 : Math.min(box.hx, box.hz);
  if (kind === 'dome') return Math.min(across, (top - base) * 0.75);
  if (kind === 'skillion') return Math.min(across * 0.35, (top - base) * 0.35);
  return Math.min(across * (kind === 'pyramidal' ? 1 : 0.7), street ? 3 : 6, (top - base) * 0.55);
}

export { buildBuildings, decodeBuildings };
