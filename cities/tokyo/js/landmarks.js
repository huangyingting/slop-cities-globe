import * as THREE from 'three/webgpu';
import { createCurtainWallMaterial } from '../../../engine/city/tsl-materials.js';
import { drapeSurface } from '../../../engine/shared/terrain.js';
import { mesh, box, cylinder, beam, tube, canvasMaterial } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';
import { buildScreens } from '../../open-city/screens.js';

// Tokyo's landmarks at their mapped places (tools/city/cities/tokyo.mjs leaves out what stands there), Shibuya's
// crossing and screens, and the two towers beyond the edge of the map

const createPalette = () => ({
  granite: surface(0xb9bbba, 0, { floodlit: 0.06 }),
  dark: surface(0x23282d, 0.2, { roughness: 0.3, floodlit: 0.2, glow: 0xffe0b0 }),
  concrete: surface(0xa8a59d),
  steel: surface(0xc4cace, 0.5, { roughness: 0.35, floodlit: 0.15 }),
  roof: surface(0x8d949a, 0.45, { roughness: 0.45 }),
  copper: surface(0x6f9a86, 0.15, { roughness: 0.7, floodlit: 0.05 }),
  cypress: surface(0x7a4a30, 0, { planks: true, floodlit: 0.12, glow: 0xffc27a }),
  white: surface(0xeeeae0, 0, { floodlit: 0.25 }),
  orange: surface(0xd2451e, 0.1, { roughness: 0.5, floodlit: 0.9, glow: 0xff9a4a }),
  tree: surface(0xd3dbe2, 0.3, { roughness: 0.45, floodlit: 0.55, glow: 0xb9c8ff }),
  lamp: surface(0xf6f1e4, 0, { floodlit: 1.6, glow: 0xfff1d8 }),
  stripes: createCurtainWallMaterial({ glassTint: 0x2f3b44, frameTint: 0xb6b9ba, windowWidth: 1.6, floorHeight: 4.0, litProbability: 0.6, warmth: 0.5, reflectivity: 0.6, seed: 8.3 }),
  cocoon: createCurtainWallMaterial({ glassTint: 0x2b4258, frameTint: 0x44525e, windowWidth: 1.7, floorHeight: 4.0, litProbability: 0.6, warmth: 0.5, reflectivity: 0.9, seed: 19.7 })
});

// The surface through curves of the same number of points
function skin(g, material, curves) {
  const position = [];
  for (let k = 0; k + 1 < curves.length; k++) for (let i = 0; i + 1 < curves[k].length; i++) {
    const [a, b, c, d] = [curves[k][i], curves[k][i + 1], curves[k + 1][i + 1], curves[k + 1][i]];
    position.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return mesh(g, geometry, material);
}
const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });

// Kenzo Tange's gymnasium of 1964: a roof of steel hung from a cable between two masts, sweeping down to either side
function gymnasium(g, p) {
  const MAST = 40, HALF = 58, roof = doubleSided(p.roof);
  const spine = (t) => [t * HALF, 40 - 13 * (1 - t * t), 0];
  for (const side of [-1, 1]) {
    const curves = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * 2 - 1, [x, y] = spine(t), curve = [];
      const out = 60 * Math.sqrt(Math.max(0, 1 - ((t * side + 0.12) / 1.18) ** 2)) + 3, sweep = side * 16 * t * t;
      for (let i = 0; i <= 10; i++) {
        const s = i / 10;
        curve.push([x + sweep * s, 11 + (y - 11) * (1 - s) ** 1.9, side * (1.2 + out * s)]);
      }
      curves.push(curve);
      if (k % 2 === 0) tube(g, p.steel, curve, 0.18, 14);
    }
    skin(g, roof, curves);
    tube(g, p.steel, curves.map((c) => c.at(-1)), 0.45, 36);
    for (const curve of curves) {
      const [x, y, z] = curve.at(-1);
      beam(g, p.concrete, [x, y, z], [x * 0.97, 0, z * 0.95], 0.5);
    }
    skin(g, doubleSided(p.concrete), curves.map((c) => { const [x, y, z] = c[c.length - 1]; return [[x, y, z], [x * 0.97, 0, z * 0.95]]; }));
  }
  for (const s of [-1, 1]) {
    box(g, p.concrete, s * HALF, 0, 0, 5, MAST + 2, 3.2);
    beam(g, p.steel, [s * HALF, MAST, 0], [s * (HALF + 42), 2, 0], 0.7);
    box(g, p.concrete, s * (HALF + 42), 0, 0, 9, 3.5, 8);
  }
  for (let k = 0; k < 20; k++) beam(g, p.steel, spine(k / 10 - 1), spine((k + 1) / 10 - 1), 0.65);
}

const clockFace = () => canvasMaterial(256, 256, (c, w) => {
  c.fillStyle = '#eef0ea';
  c.fillRect(0, 0, w, w);
  c.fillStyle = c.strokeStyle = '#1b1d20';
  for (let i = 0; i < 12; i++) {
    c.save();
    c.translate(w / 2, w / 2);
    c.rotate((i * Math.PI) / 6);
    c.fillRect(-5, -116, 10, i % 3 ? 18 : 32);
    c.restore();
  }
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(w / 2 + 40, w / 2 + 34);
  c.lineTo(w / 2, w / 2);
  c.lineTo(w / 2 + 6, w / 2 - 92);
  c.stroke();
}, { glow: true });

// Yoyogi's clock tower, 240 m, stepping in to a spire
function docomo(g, p) {
  const steps = [[0, 27, 26], [110, 25, 24], [140, 21, 20], [158, 17, 17], [174, 13, 13], [188, 9, 9], [200, 5, 5]];
  steps.forEach(([y, w, d], i) => {
    const top = steps[i + 1]?.[0] ?? 212;
    box(g, i < 5 ? p.stripes : p.granite, 0, y, 0, w * 2, top - y, d * 2);
    for (const x of [-w, w]) for (const z of [-d, d]) box(g, p.granite, x * 0.97, y, z * 0.97, w * 0.16, top - y + 1.5, d * 0.16);
    box(g, p.granite, 0, top - 0.8, 0, w * 2 + 0.8, 1.2, d * 2 + 0.8);
  });
  const face = clockFace();
  for (let i = 0; i < 4; i++) {
    const clock = mesh(g, new THREE.CircleGeometry(7.5, 40), face, Math.sin((i * Math.PI) / 2) * 21.4, 149, Math.cos((i * Math.PI) / 2) * 21.4);
    clock.rotation.y = (i * Math.PI) / 2;
  }
  mesh(g, new THREE.ConeGeometry(2.4, 28, 8), p.steel, 0, 226, 0);
}

// The Metropolitan Government Building, 243 m: one broad shaft up to the 33rd floor, then two towers turned to each other
function tocho(g, p) {
  box(g, p.granite, 0, 0, 0, 108, 28, 42);
  box(g, p.stripes, 0, 28, 0, 104, 112, 34);
  for (const x of [-52, -30, -9, 9, 30, 52]) box(g, p.granite, x, 0, 0, 5, 146, 36);
  for (const y of [30, 66, 102, 138]) box(g, p.granite, 0, y, 0, 106, 2.4, 36.5);
  for (const s of [-1, 1]) {
    const tower = new THREE.Group();
    tower.position.set(s * 33, 140, 0);
    tower.rotation.y = Math.PI / 4;
    g.add(tower);
    box(tower, p.stripes, 0, 0, 0, 25, 88, 25);
    for (const x of [-12.5, 12.5]) for (const z of [-12.5, 12.5]) box(tower, p.granite, x, 0, z, 6, 96, 6);
    for (const y of [20, 44, 66, 86]) box(tower, p.granite, 0, y, 0, 27, 2.4, 27);
    box(tower, p.dark, 0, 88, 0, 21, 8, 21);
    box(tower, p.granite, 0, 96, 0, 23, 2, 23);
    for (const [r, y] of [[8, 98], [5, 101]]) cylinder(tower, p.steel, 0, y, 0, r, r, 3, 20);
  }
}

// Cocoon Tower, 204 m: glass bulging out in three curves, wrapped in white bands
function cocoon(g, p) {
  const radius = (y) => 20.5 * Math.sqrt(Math.max(0.02, 1 - ((y - 74) / 142) ** 2));
  const ring = (y, extra = 0) => Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2, r = (radius(y) + extra) * (1 + 0.075 * Math.cos(a * 3));
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const levels = Array.from({ length: 27 }, (_, k) => Math.min(203, k * 7.85));
  skin(g, doubleSided(p.cocoon), levels.map((y) => ring(y)));
  for (let k = 0; k < 24; k++) for (const s of [-1, 1]) {
    let last = null;
    for (let j = 0; j <= 20; j++) {
      const y = j * 10.1, a = (k / 24) * Math.PI * 2 + s * j * 0.115, r = (radius(y) + 0.25) * (1 + 0.075 * Math.cos(a * 3)), at = [Math.cos(a) * r, y, Math.sin(a) * r];
      if (last && (k + j) % 5) beam(g, p.white, last, at, 0.42);
      last = at;
    }
  }
}

// A curved roof with its ridge along x
function shrineRoof(g, p, x, y, z, w, d, h) {
  const roof = doubleSided(p.copper);
  for (const s of [-1, 1]) skin(g, roof, Array.from({ length: 9 }, (_, k) => {
    const u = (k / 8) * 2 - 1, lift = 0.5 * u * u;
    return Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [x + u * (w / 2) * (0.8 + 0.2 * t), y + h * (1 - t) ** 1.55 + lift * t, z + s * (d / 2) * t]; });
  }));
  box(g, p.copper, x, y + h - 0.2, z, w * 0.82, 0.7, 0.9);
  for (const s of [-0.36, -0.18, 0, 0.18, 0.36]) box(g, p.cypress, x + s * w, y + h + 0.4, z, 0.45, 0.45, 2.2);
}

// Meiji Shrine's halls round their court
function shrine(g, p) {
  box(g, p.concrete, 0, 0, 0, 62, 0.5, 66);
  const hall = (x, z, w, d, high, rise) => {
    box(g, p.concrete, x, 0, z, w + 2, 1, d + 2);
    for (let k = 0; k <= 6; k++) for (const s of [-1, 1]) cylinder(g, p.cypress, x - w / 2 + (k * w) / 6, 1, z + (s * d) / 2, 0.24, 0.26, high, 10);
    box(g, p.cypress, x, 1, z, w - 1.6, high - 0.3, d - 2.4);
    box(g, p.white, x, 2, z, w - 1.4, high - 2.2, d - 2.6);
    shrineRoof(g, p, x, high + 0.8, z, w + 6, d + 7, rise);
  };
  hall(0, -20, 24, 14, 5.4, 6.4);
  hall(0, 26, 15, 6, 5, 5);
  for (const s of [-1, 1]) { hall(s * 27, 4, 7, 22, 3.6, 3.2); box(g, p.cypress, s * 17, 1, 26, 19, 3.2, 3); shrineRoof(g, p, s * 17, 4.2, 26, 20, 6, 2); }
}

// A great torii of cypress logs
function torii(g, p) {
  for (const s of [-1, 1]) {
    const post = mesh(g, new THREE.CylinderGeometry(0.55, 0.62, 11, 16), p.cypress, s * 4.7, 5.5, 0);
    post.rotation.z = s * 0.035;
  }
  box(g, p.cypress, 0, 10.6, 0, 16.5, 0.9, 1.3);
  box(g, p.copper, 0, 11.5, 0, 17.4, 0.3, 1.7);
  box(g, p.cypress, 0, 8.1, 0, 12.4, 0.85, 0.6);
  box(g, p.cypress, 0, 8.9, 0, 0.8, 1.7, 0.5);
}

// A lattice tower on four legs: [height, half width] pairs
function lattice(g, paint, white, profile, bands) {
  for (let k = 0; k + 1 < profile.length; k++) {
    const [y0, r0] = profile[k], [y1, r1] = profile[k + 1], material = bands && k % 2 ? white : paint, thick = Math.max(0.35, r0 * 0.05);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4, b = a + Math.PI / 2, at = (r, t, y) => [Math.cos(t) * r * 1.414, y, Math.sin(t) * r * 1.414];
      beam(g, material, at(r0, a, y0), at(r1, a, y1), thick);
      beam(g, material, at(r0, a, y0), at(r1, b, y1), thick * 0.5);
      beam(g, material, at(r0, b, y0), at(r1, a, y1), thick * 0.5);
      beam(g, material, at(r1, a, y1), at(r1, b, y1), thick * 0.6);
    }
  }
}
function tokyoTower(g, p) {
  lattice(g, p.orange, p.white, [[0, 40], [30, 29], [60, 21.5], [90, 16], [120, 12], [142, 10], [156, 8.5], [180, 6.6], [205, 5], [223, 4.2], [240, 3], [255, 2]], true);
  box(g, p.white, 0, 142, 0, 24, 12, 24);
  box(g, p.lamp, 0, 146, 0, 24.4, 4, 24.4);
  cylinder(g, p.white, 0, 223, 0, 6, 6, 6, 16);
  cylinder(g, p.orange, 0, 255, 0, 0.8, 1.6, 78, 8);
}
function skytree(g, p) {
  const profile = Array.from({ length: 25 }, (_, k) => [k * 14.2, 33 - 23.5 * (k / 24) ** 0.62]);
  lattice(g, p.tree, p.tree, profile, false);
  cylinder(g, p.tree, 0, 0, 0, 8, 10, 345, 20);
  for (const [y, r0, r1, h] of [[340, 24, 13, 18], [358, 25, 24, 8], [366, 18, 25, 4], [445, 16, 10, 10], [455, 15, 16, 5]]) cylinder(g, y === 358 || y === 455 ? p.lamp : p.tree, 0, y, 0, r0, r1, h, 32);
  cylinder(g, p.tree, 0, 370, 0, 6.5, 7, 128, 20);
  cylinder(g, p.steel, 0, 497, 0, 2.2, 3.4, 137, 12);
}

const SITES = [
  [gymnasium, 35.66770, 139.70015, 0.35, [[0, -30, 46, 26, 14], [0, 30, 46, 26, 14]]],
  [docomo, 35.68445, 139.70310, 0.12, [[0, 0, 27, 26, 200]]],
  [tocho, 35.68960, 139.69175, Math.PI / 2, [[0, 0, 54, 21, 143], [-33, 0, 13, 13, 243], [33, 0, 13, 13, 243]]],
  [cocoon, 35.69165, 139.69690, 0.3, [[0, 0, 17, 17, 204]]],
  [shrine, 35.67640, 139.69930, 0.12, [[0, -20, 13, 8, 9], [-27, 4, 4, 12, 5], [27, 4, 4, 12, 5], [-17, 26, 9, 2, 5], [17, 26, 9, 2, 5]]],
  [torii, 35.67035, 139.70080, 0.9, [[-4.7, 0, 0.6, 0.6, 11], [4.7, 0, 0.6, 0.6, 11]]],
  [torii, 35.67395, 139.69860, 0.15, [[-4.7, 0, 0.6, 0.6, 11], [4.7, 0, 0.6, 0.6, 11]]],
  [tokyoTower, 35.65858, 139.74543, 0.3, []],
  [skytree, 35.71006, 139.81070, 0.4, []]
];

// The two diagonals of the crossing in front of the station
function scramble(group, config) {
  const { x, z } = config.project(35.65949, 139.700535), position = [];
  for (const angle of [0.77, -0.6]) {
    const ux = Math.cos(angle), uz = Math.sin(angle);
    for (let s = -9.6; s <= 9.7; s += 1.2) {
      if (angle < 0 && Math.abs(s) < 4.6) continue; // where they meet
      const at = (along, across) => [x + ux * (s + along) - uz * across, 0.013, z + uz * (s + along) + ux * across];
      const [a, b, c, d] = [at(-0.3, -2.6), at(0.3, -2.6), at(0.3, 2.6), at(-0.3, 2.6)];
      position.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  }
  const geometry = new THREE.BufferGeometry(), normal = new Float32Array(position.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  const stripes = new THREE.Mesh(drapeSurface(geometry), new THREE.MeshStandardNodeMaterial({ color: 0xdedbd0, roughness: 0.75 }));
  stripes.receiveShadow = true;
  group.add(stripes);
}

export function buildLandmarks(scene, config) {
  const built = placeLandmarks(scene, config, SITES, createPalette());
  const group = scene.getObjectByName('Landmarks');
  scramble(group, config);
  buildScreens(group, config, [[35.65948, 139.70055, 85, 6], [35.69275, 139.70110, 75, 3], [35.69480, 139.70180, 60, 3]]);
  return built;
}
