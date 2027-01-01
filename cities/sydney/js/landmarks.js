import * as THREE from 'three/webgpu';
import { mesh, box, cylinder, beam } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';
import { groundAt } from '../../../engine/shared/terrain.js';

// Sydney's landmarks at their mapped places (tools/city/cities/sydney.mjs leaves out what stands there)

const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });
const createPalette = () => ({
  tiles: doubleSided(surface(0xf2ede0, 0, { roughness: 0.34, grain: 0.07, floodlit: 0.42, glow: 0xfff4e2 })),
  rib: surface(0xd8cfbf, 0, { floodlit: 0.2 }),
  glass: doubleSided(surface(0x3a3128, 0.2, { roughness: 0.2, floodlit: 0.55, glow: 0xffc27a })),
  podium: surface(0xb99c80, 0, { floodlit: 0.05 }),
  steel: surface(0x5f6a6e, 0.35, { roughness: 0.6, floodlit: 0.2 }),
  granite: surface(0xb9ab94, 0, { floodlit: 0.3 }),
  asphalt: surface(0x47494b),
  gold: surface(0xc09a3c, 0.75, { roughness: 0.3, floodlit: 0.5 }),
  shaft: surface(0xc9c6bd, 0.1, { floodlit: 0.12 }),
  lamp: surface(0xf6f1e4, 0, { floodlit: 1.5, glow: 0xffe9c4 })
});

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// One of the Opera House's sails: two pieces of one and the same sphere of 75 m, leaning on each other. It opens towards
// `way` (1 or -1 along z); `at`: its feet, `h`: its height, `w`: half its width, `back`: how far behind its ridge comes down
function sail(g, p, { x = 0, z, y, h, w, back, lean, way = 1 }) {
  const R = 75, foot = V(w, 0, 0), tip = V(0, h, lean), heel = V(0, 0.5, -back);
  // The sphere's centre: on the far side of the sail, at R from its three corners
  const a = tip.clone().sub(foot), b = heel.clone().sub(foot), n = a.clone().cross(b);
  const middle = foot.clone().add(n.clone().cross(a).multiplyScalar(b.lengthSq()).add(b.clone().cross(n).multiplyScalar(a.lengthSq())).divideScalar(2 * n.lengthSq()));
  const rest = Math.sqrt(Math.max(1, R * R - middle.distanceToSquared(foot)));
  n.normalize();
  if (n.x > 0) n.negate();
  const centre = middle.clone().addScaledVector(n, rest);
  const onSphere = (q) => q.sub(centre).setLength(R).add(centre);
  // The ridge: where the sphere meets the plane between the halves
  const r = Math.sqrt(R * R - centre.x * centre.x), angle = (q) => Math.atan2(q.y - centre.y, q.z - centre.z);
  const from = angle(heel);
  let turn = angle(tip) - from;
  turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
  const ridge = (s) => V(0, centre.y + r * Math.sin(from + turn * s), centre.z + r * Math.cos(from + turn * s));
  const N = 12, grid = [];
  for (let i = 0; i <= N; i++) {
    const top = ridge(i / N), row = [];
    for (let j = 0; j <= N; j++) row.push(j ? onSphere(top.clone().lerp(foot, j / N)) : top);
    grid.push(row);
  }
  const shell = [], glass = [], put = (list, q, s) => list.push(q.x * s, q.y, q.z);
  for (const s of [1, -1]) {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const q of [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j], grid[i + 1][j + 1], grid[i][j + 1]]) put(shell, q, s);
    // Glass hangs in its mouth, a little way in
    for (let j = 0; j < N; j++) {
      const [q, t] = [grid[N][j], grid[N][j + 1]];
      const inset = (v) => V(v.x * 0.96, v.y * 0.96, v.z - 2.2);
      const world = (v) => [x + way * s * v.x, y + v.y, z + way * v.z];
      beam(g, p.rib, world(q), world(t), 0.26);
      if (j && j % 2 === 0) {
        const edge = inset(q);
        beam(g, p.steel, world(edge), world(V(0, edge.y, edge.z + 1.6)), 0.11);
      }
      put(glass, inset(q), s); put(glass, inset(t), s); put(glass, V(0, inset(t).y, inset(t).z + 1.6), s);
      put(glass, inset(q), s); put(glass, V(0, inset(t).y, inset(t).z + 1.6), s); put(glass, V(0, inset(q).y, inset(q).z + 1.6 * (j ? 1 : 0)), s);
    }
  }
  for (const [list, material] of [[shell, p.tiles], [glass, p.glass]]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    geometry.computeVertexNormals();
    const m = mesh(g, geometry, material, x, y, z);
    m.rotation.y = way > 0 ? 0 : Math.PI;
  }
}

// The Sydney Opera House: +z is the harbour end
function opera(g, p) {
  const TOP = 11.5;
  const podium = new THREE.Shape([[-46, -92], [46, -92], [58, -20], [52, 60], [30, 92], [-30, 92], [-52, 60], [-58, -20]].map(([x, z]) => new THREE.Vector2(x, z)));
  mesh(g, new THREE.ExtrudeGeometry(podium, { depth: TOP, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1, 1, -1), doubleSided(p.podium));
  for (let k = 0; k < 14; k++) box(g, p.podium, 0, 0, -92 - 13 + k * 0.95, 84, 0.8 * (k + 1), 0.95); // the great steps
  for (const [x, turn, scale] of [[21, -0.07, 1], [-22, 0.09, 0.84]]) {
    const hall = new THREE.Group();
    hall.position.set(x, TOP, 0);
    hall.rotation.y = turn;
    hall.scale.setScalar(scale);
    g.add(hall);
    sail(hall, p, { z: -32, y: 0, h: 33, w: 17, back: 26, lean: 12, way: -1 });
    sail(hall, p, { z: 0, y: 0, h: 54, w: 23, back: 38, lean: 20 });
    sail(hall, p, { z: 30, y: 0, h: 38, w: 18, back: 27, lean: 15 });
    sail(hall, p, { z: 54, y: 0, h: 24, w: 13, back: 18, lean: 11 });
    box(hall, p.podium, 0, 0, 8, 30, 5, 88);
  }
  const small = new THREE.Group();
  small.position.set(-37, TOP, -66);
  small.rotation.y = 0.25;
  g.add(small);
  sail(small, p, { z: -4, y: 0, h: 14, w: 8, back: 12, lean: 5, way: -1 });
  sail(small, p, { z: 5, y: 0, h: 18, w: 9, back: 15, lean: 7 });
}

// The Harbour Bridge: an arch of 503 m between pairs of granite pylons; z runs along it
const DECK = 54, SPAN = 251.5, HALF = 24, LONG = SPAN + 320;
const archTop = (t) => 68 + 66 * (1 - Math.abs(t) ** 2.2);
function harbourBridge(g, p) {
  const N = 28, low = (t) => 12 + 106 * (1 - t * t), high = archTop;
  for (const x of [-15, 15]) {
    for (let k = 0; k < N; k++) {
      const t0 = (k / N) * 2 - 1, t1 = ((k + 1) / N) * 2 - 1, z0 = t0 * SPAN, z1 = t1 * SPAN;
      beam(g, p.steel, [x, low(t0), z0], [x, low(t1), z1], 1.05);
      beam(g, p.steel, [x, high(t0), z0], [x, high(t1), z1], 0.95);
      beam(g, p.steel, [x, low(t0), z0], [x, high(t0), z0], 0.55);
      if (t0 < 0) beam(g, p.steel, [x, high(t0), z0], [x, low(t1), z1], 0.5);
      else beam(g, p.steel, [x, low(t0), z0], [x, high(t1), z1], 0.5);
      // Hangers under the arch, posts over it
      if (Math.abs(low(t0) - DECK) > 3) beam(g, p.steel, [x, low(t0), z0], [x, DECK, z0], 0.32);
    }
    beam(g, p.steel, [x, low(1), SPAN], [x, high(1), SPAN], 0.6);
  }
  for (let k = 0; k <= N; k++) {
    const t = (k / N) * 2 - 1, z = t * SPAN;
    beam(g, p.steel, [-15, high(t), z], [15, high(t), z], 0.5);
    if (k < N) { const u = ((k + 1) / N) * 2 - 1; beam(g, p.steel, [-15, high(t), z], [15, high(u), u * SPAN], 0.35); beam(g, p.steel, [15, high(t), z], [-15, high(u), u * SPAN], 0.35); }
    if (low(t) > DECK + 8 || low(t) < DECK - 3) beam(g, p.steel, [-15, low(t), z], [15, low(t), z], 0.45);
  }
  box(g, p.asphalt, 0, DECK - 0.6, 0, HALF * 2, 0.6, LONG * 2);
  box(g, p.steel, 0, DECK - 3, 0, HALF * 2 - 3, 2.4, LONG * 2);
  for (const x of [-HALF, -15.8, 15.8, HALF]) box(g, p.steel, x, DECK, 0, 0.3, 1.4, LONG * 2);
  for (const s of [-1, 1]) for (let k = 1; k <= 5; k++) {
    const z = s * (SPAN + 40 + k * 52);
    for (const x of [-15, 15]) box(g, p.granite, x, -12, z, 5, DECK + 9, 3.4);
    for (const x of [-15, 15]) for (let q = 0; q < 6; q++) beam(g, p.steel, [x, DECK - 3, z - s * 56 + (q * 56) / 6 * s], [x, DECK - (q % 2 ? 3 : 9), z - s * 56 + ((q + 1) * 56) / 6 * s], 0.4);
  }
  for (const s of [-1, 1]) for (const x of [-29, 29]) {
    const z = s * (SPAN + 31);
    box(g, p.granite, x, -10, z, 15, DECK + 12, 21);
    box(g, p.granite, x, DECK + 2, z, 12.5, 24, 17);
    box(g, p.granite, x, DECK + 26, z, 11, 6, 15);
    box(g, p.granite, x, DECK + 32, z, 9, 2.5, 12.5);
    box(g, p.granite, x * 0.52, -10, z, 16, DECK + 7, 19);
  }
  cylinder(g, p.steel, 0, 134, 0, 0.12, 0.2, 14, 6);
}

// Sydney Tower, 309 m: a golden turret on a shaft held by a net of cables
function sydneyTower(g, p) {
  cylinder(g, p.shaft, 0, 0, 0, 3.4, 3.4, 252, 20);
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    for (const s of [-1, 1]) beam(g, p.steel, [Math.cos(a) * 9, 50, Math.sin(a) * 9], [Math.cos(a + s * 2.2) * 8, 250, Math.sin(a + s * 2.2) * 8], 0.13);
  }
  cylinder(g, p.gold, 0, 250, 0, 13.5, 8, 7, 40);
  cylinder(g, p.gold, 0, 257, 0, 14.2, 14.2, 12, 40);
  for (const y of [259, 264]) cylinder(g, p.lamp, 0, y, 0, 14.35, 14.35, 1.8, 40);
  cylinder(g, p.gold, 0, 269, 0, 10, 14, 5, 40);
  cylinder(g, p.shaft, 0, 274, 0, 6.5, 6.5, 6, 24);
  cylinder(g, p.steel, 0, 280, 0, 0.5, 1.6, 29, 10);
}

const BRIDGE = { lat: -33.85228, lon: 151.21070, turn: Math.PI - 0.481 };
const SITES = [
  [opera, -33.85680, 151.21530, Math.PI - 0.12, [[0, 0, 52, 90, 11.7], [21, 7, 23, 59, 45, 11.5], [21, 6, 14, 24, 66, 45], [-22, 6, 20, 50, 40, 11.5], [-22, 5, 12, 21, 57, 40], [-37, -66, 10, 18, 30, 11.5]]],
  [harbourBridge, BRIDGE.lat, BRIDGE.lon, BRIDGE.turn, [
    [0, 0, HALF, LONG, DECK + 1.4, DECK - 3], [0, 0, 0.3, 0.3, 148, 134],
    ...Array.from({ length: 14 }, (_, i) => {
      const t = (i - 6.5) / 7;
      return [0, t * SPAN, 16, SPAN / 14, archTop(Math.abs(t) - 1 / 14) + 1, DECK];
    }),
    ...[-1, 1].flatMap((s) => [-29, 29].map((x) => [x, s * (SPAN + 31), 7.5, 10.5, DECK + 34.5, 0.1]))
  ]],
  [sydneyTower, -33.87045, 151.20893, 0, [[0, 0, 5, 5, 250], [0, 0, 14.5, 14.5, 280, 250], [0, 0, 1.6, 1.6, 309, 280]]]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());

/** The bridge's traffic, four lanes each way on the left */
export function bridgeLanes(config) {
  const { x, z } = config.project(BRIDGE.lat, BRIDGE.lon), sn = Math.sin(BRIDGE.turn), cs = Math.cos(BRIDGE.turn), LONG = SPAN + 315;
  return [-1, 1].flatMap((way) => [0, 1, 2, 3].map((k) => {
    const pts = [];
    for (let s = -LONG; s <= LONG; s += 14) {
      const along = s * way, across = way * (2.2 + k * 3.2); // to the left of the way it goes
      const px = x + across * cs + along * sn, pz = z - across * sn + along * cs;
      pts.push(V(px, DECK + 0.2 - groundAt(px, pz), pz));
    }
    return { pts, speed: 17 + k };
  }));
}
