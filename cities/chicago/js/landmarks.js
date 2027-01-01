import * as THREE from 'three/webgpu';
import { mesh, box, cylinder, beam, tube, canvasMaterial } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';
import { towerSkin, prism, rectangle, round } from '../../open-city/towers.js';

// Chicago's landmarks at their mapped places (tools/city/cities/chicago.mjs leaves out what stands there)

const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });
const createPalette = () => ({
  black: surface(0x16181a, 0.45, { roughness: 0.42, floodlit: 0.05 }),
  steel: surface(0x8f979b, 0.6, { roughness: 0.4, floodlit: 0.2 }),
  white: surface(0xe9e5da, 0, { roughness: 0.55, floodlit: 0.75, glow: 0xfff0d2 }),
  terracotta: surface(0xd8d2c2, 0, { roughness: 0.6, floodlit: 0.7, glow: 0xfff0d2 }),
  concrete: surface(0xb9b2a4, 0, { floodlit: 0.08 }),
  dark: surface(0x20262b, 0.25, { roughness: 0.25, floodlit: 0.35, glow: 0xffd79a }),
  granite: surface(0xb98f80, 0, { floodlit: 0.2 }),
  mirror: Object.assign(new THREE.MeshStandardNodeMaterial({ color: 0xe6eaee, metalness: 1, roughness: 0.045 })),
  water: Object.assign(surface(0xeaf4fa, 0, { roughness: 0.2, floodlit: 0.9, glow: 0x9ac8ff }), { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  pool: surface(0x35646f, 0.2, { roughness: 0.08 }),
  red: surface(0xc22a26, 0, { floodlit: 1.0, glow: 0xff5a3a }),
  lamp: surface(0xfff0c8, 0, { floodlit: 2.4, glow: 0xffd070 }),
  beacon: surface(0xffffff, 0, { floodlit: 3, glow: 0xffffff }),
  tubes: towerSkin({ glass: 0x23282c, frame: 0x15171a, width: 1.52, height: 3.95, mullion: 0.3, slab: 0.4, lit: 0.44, metalness: 0.4, seed: 3 }),
  braced: towerSkin({ glass: 0x2a2b2c, frame: 0x17191b, width: 1.9, height: 3.45, mullion: 0.3, slab: 0.34, lit: 0.46, metalness: 0.4, crown: { from: 326, glow: 0xfff4e0, strength: 1.6 }, seed: 5 }),
  cob: towerSkin({ glass: 0x24282a, frame: 0xc6bfb0, width: 2.4, height: 2.75, mullion: 0.12, slab: 0.62, lit: 0.6, metalness: 0.1, roughness: 0.4, seed: 9 }),
  ramp: towerSkin({ glass: 0x1a1c1d, frame: 0xc6bfb0, width: 6, height: 2.75, mullion: 0.1, slab: 0.5, lit: 0.5, metalness: 0, roughness: 0.8, seed: 13 }),
  glazed: towerSkin({ glass: 0x2b3336, frame: 0xe4dfd2, width: 2.7, height: 3.9, mullion: 0.58, slab: 0.5, lit: 0.4, metalness: 0.1, seed: 15 })
});

// Willis (once Sears) Tower, 442 m: nine square tubes, all but two of which stop on the way up
function willis(g, p) {
  const T = 22.9, tops = [[205, 368, 270], [442, 442, 368], [270, 368, 205]];
  tops.forEach((row, j) => row.forEach((h, i) => {
    const x = (i - 1) * T, z = (j - 1) * T;
    prism(g, p.tubes, [[0, rectangle(T, T, x, z)], [h, rectangle(T, T, x, z)]], { roof: p.black });
    for (const y of [116, 119, 262, 265, 360, 363]) if (y < h) box(g, p.black, x, y, z, T + 0.3, 3, T + 0.3);
    box(g, p.black, x, h - 6, z, T + 0.3, 6.4, T + 0.3);
  }));
  for (const x of [-7.5, 7.5]) {
    cylinder(g, p.steel, x - T / 2, 442, 0, 2.2, 2.8, 26, 14);
    cylinder(g, p.beacon, x - T / 2, 468, 0, 0.7, 1.5, 40, 10);
    cylinder(g, p.steel, x - T / 2, 508, 0, 0.2, 0.6, 19, 8);
  }
  box(g, p.dark, 0, 0, 0, 78, 9, 74);
  box(g, p.black, 0, 9, 0, 79, 1, 75);
}

// The Hancock, 344 m: tapering, with five storeys of crosses over it
function hancock(g, p) {
  const at = (y) => { const t = y / 344; return [(80 - 31 * t) / 2, (50 - 20 * t) / 2]; };
  prism(g, p.braced, [[0, rectangle(80, 50)], [344, rectangle(49, 30)]], { roof: p.black });
  const levels = [0, 74, 142, 204, 260, 312];
  const edge = (y, sx, sz) => { const [w, d] = at(y); return [sx * (w + 0.25), y, sz * (d + 0.25)]; };
  for (let k = 0; k < 5; k++) {
    const [a, b] = [levels[k], levels[k + 1]];
    for (const s of [-1, 1]) {
      beam(g, p.black, edge(a, -1, s), edge(b, 1, s), 0.95); beam(g, p.black, edge(a, 1, s), edge(b, -1, s), 0.95);
      beam(g, p.black, edge(a, s, -1), edge(b, s, 1), 0.95); beam(g, p.black, edge(a, s, 1), edge(b, s, -1), 0.95);
      beam(g, p.black, edge(b, -1, s), edge(b, 1, s), 0.8); beam(g, p.black, edge(b, s, -1), edge(b, s, 1), 0.8);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(g, p.black, edge(0, sx, sz), edge(344, sx, sz), 1.1);
  for (const y of [146, 314, 334]) { const [w, d] = at(y); box(g, p.black, 0, y, 0, w * 2 + 0.6, 5, d * 2 + 0.6); }
  for (const x of [-10, 10]) { cylinder(g, p.steel, x, 344, 0, 2.6, 3, 18, 14); cylinder(g, p.beacon, x, 362, 0, 1, 1.8, 48, 10); cylinder(g, p.steel, x, 410, 0, 0.3, 0.8, 46, 8); }
}

// Marina City, 179 m: two cobs of corn, a spiral of parked cars below their flats
function marina(g, p) {
  const petals = (r) => round(96, (a) => r * (0.875 + 0.125 * Math.abs(Math.cos(8 * a)) ** 0.7));
  for (const [x, z] of [[-26, 14], [26, -14]]) {
    prism(g, p.ramp, [[0, round(40, 16.2)], [55, round(40, 16.2)]], { x, z });
    cylinder(g, p.dark, x, 55, z, 11, 11, 7, 28);
    prism(g, p.cob, [[62, petals(17.4)], [172, petals(17.4)]], { x, z, roof: p.concrete });
    for (let k = 0; k < 16; k++) { const a = ((k + 0.5) / 16) * Math.PI * 2; cylinder(g, p.concrete, x + Math.cos(a) * 14.6, 55, z + Math.sin(a) * 14.6, 0.5, 0.5, 8, 8); }
    cylinder(g, p.concrete, x, 172, z, 5.3, 5.3, 12, 24);
    cylinder(g, p.concrete, x, 184, z, 6.4, 6.4, 1.4, 24);
  }
  box(g, p.concrete, 0, 0, 0, 40, 7, 26);
  box(g, p.dark, 0, 1, 0, 40.4, 4.4, 26.4);
  // The theatre's saddle
  mesh(g, new THREE.SphereGeometry(17, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.1, 0.8, 0.8), p.steel, 4, 6, 30);
}

const clockFace = () => canvasMaterial(256, 256, (c, w) => {
  c.fillStyle = '#f4f1e4';
  c.fillRect(0, 0, w, w);
  c.strokeStyle = c.fillStyle = '#7a2018';
  c.lineWidth = 6;
  c.beginPath(); c.arc(w / 2, w / 2, 120, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate((i * Math.PI) / 6); c.fillRect(-5, -112, 10, 24); c.restore(); }
  c.lineWidth = 11;
  c.beginPath(); c.moveTo(w / 2 + 50, w / 2 + 22); c.lineTo(w / 2, w / 2); c.lineTo(w / 2 - 20, w / 2 - 86); c.stroke();
}, { glow: true });

// The Wrigley Building, white terracotta brightening towards its clock tower of 130 m; +z looks over the river
function wrigley(g, p) {
  prism(g, p.glazed, [[0, [[-17, -15], [19, -15], [19, 13], [-3, 20], [-17, 13]]], [72, [[-17, -15], [19, -15], [19, 13], [-3, 20], [-17, 13]]]], { roof: p.concrete });
  prism(g, p.glazed, [[0, rectangle(36, 32, 0, -40)], [78, rectangle(36, 32, 0, -40)]], { roof: p.concrete });
  box(g, p.white, 0, 50, -20, 7, 4, 12);
  for (const y of [11, 60, 71]) box(g, p.white, 1, y, -1.4, 37, 1.2, 28);
  let y = 72;
  for (const [w, h] of [[15, 24], [13, 10], [10, 9], [7.4, 7]]) { box(g, p.white, 1, y, 1, w, h, w); box(g, p.white, 1, y + h - 0.7, 1, w + 1.1, 1, w + 1.1); y += h; }
  const face = clockFace();
  for (let k = 0; k < 4; k++) { const dial = mesh(g, new THREE.CircleGeometry(3.4, 32), face, 1 + Math.sin((k * Math.PI) / 2) * 6.6, 101, 1 + Math.cos((k * Math.PI) / 2) * 6.6); dial.rotation.y = (k * Math.PI) / 2; }
  cylinder(g, p.white, 1, y, 1, 0.3, 2.6, 9, 12);
}

// Cloud Gate, 20 m of polished steel without a seam: an arch to walk under
function bean(g, p) {
  const s = new THREE.SphereGeometry(1, 72, 48), v = s.attributes.position;
  for (let i = 0; i < v.count; i++) {
    let [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)];
    const along = 1 - x * x;
    // Hollowed from below, its ends curling down to the ground
    y = y * 0.62 + 0.3 * along - 0.02;
    if (v.getY(i) < 0) {
      const arch = Math.max(0, 1 - (x * 1.75) ** 2);
      y += (0.55 * arch * (1 - 0.55 * z * z) - 0.36 * (1 - arch)) * -v.getY(i);
    }
    v.setXYZ(i, x * 10, 3.9 + y * 6.3, z * 6.4);
  }
  s.computeVertexNormals();
  mesh(g, s, p.mirror);
  box(g, p.granite, 0, -0.12, 0, 46, 0.2, 34);
}

// The Chicago Theatre's front, +z to State Street: a terracotta arch, its marquee and the upright sign
function theatre(g, p) {
  box(g, p.concrete, 0, 0, -26, 46, 26, 48);
  box(g, p.terracotta, 0, 0, -1.5, 22, 29, 5);
  mesh(g, new THREE.CircleGeometry(7, 32, 0, Math.PI), p.dark, 0, 14, 1.1);
  box(g, p.dark, 0, 7, 1.05, 14, 7, 0.1);
  for (let k = -1; k <= 1; k++) box(g, p.terracotta, k * 4, 7, 1.2, 0.5, k ? 12.6 : 14, 0.3);
  mesh(g, new THREE.TorusGeometry(7.4, 0.55, 8, 32, Math.PI), p.terracotta, 0, 14, 1.2);
  for (const x of [-10, 10]) box(g, p.terracotta, x, 0, 1.2, 1.5, 28, 0.8);
  box(g, p.terracotta, 0, 28.4, 1, 24, 1.4, 6);
  box(g, p.red, 0, 4.4, 4.2, 18, 2.6, 6);
  const marquee = canvasMaterial(1024, 160, (c, w, h) => { c.fillStyle = '#fff6dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#b01f1c'; c.font = '900 104px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CHICAGO  TONIGHT', w / 2, h / 2, w - 60); }, { glow: true });
  mesh(g, new THREE.PlaneGeometry(16.4, 2), marquee, 0, 5.7, 7.26);
  const upright = canvasMaterial(160, 1120, (c, w, h) => {
    c.fillStyle = '#a81c1a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd98a'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = '#fff3d2'; c.font = '900 128px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    [...'CHICAGO'].forEach((letter, i) => c.fillText(letter, w / 2, 100 + i * 153));
  }, { glow: true });
  box(g, p.red, 0, 11, 4.2, 0.7, 21.4, 3.2);
  for (const s of [-1, 1]) { const m = mesh(g, new THREE.PlaneGeometry(3, 21), upright, s * 0.37, 21.7, 4.2); m.rotation.y = (s * Math.PI) / 2; }
}

// The wheel on Navy Pier, 60 m
function wheel(g, p, animations) {
  const R = 27, spin = new THREE.Group(), cabins = [];
  spin.position.y = 31.5;
  spin.userData.dynamic = true;
  g.add(spin);
  for (const z of [-2.2, 2.2]) {
    mesh(spin, new THREE.TorusGeometry(R, 0.28, 8, 84), p.steel, 0, 0, z);
    mesh(spin, new THREE.TorusGeometry(R - 3, 0.16, 6, 84), p.steel, 0, 0, z);
    for (let k = 0; k < 21; k++) { const a = (k / 21) * Math.PI * 2; beam(spin, p.steel, [0, 0, z * 1.5], [Math.cos(a) * R, Math.sin(a) * R, z], 0.09); }
    for (const x of [-15, 15]) beam(g, p.steel, [x, 0, z * 3.4], [0, 31.5, z * 1.6], 0.7);
  }
  mesh(spin, new THREE.CylinderGeometry(1.3, 1.3, 7.6, 20).rotateX(Math.PI / 2), p.lamp);
  const cabin = new THREE.CapsuleGeometry(1.25, 1.1, 4, 12).rotateX(Math.PI / 2);
  for (let k = 0; k < 42; k++) {
    const m = mesh(spin, cabin, k % 7 ? p.dark : p.red);
    m.userData.angle = (k / 42) * Math.PI * 2;
    m.position.set(Math.cos(m.userData.angle) * (R + 1.6), Math.sin(m.userData.angle) * (R + 1.6), 0);
    cabins.push(m);
  }
  box(g, p.concrete, 0, 0, 0, 40, 1, 18);
  animations.push((elapsed) => { spin.rotation.z = elapsed * 0.04; for (const c of cabins) c.rotation.z = -spin.rotation.z; spin.updateMatrixWorld(true); });
}

// Buckingham Fountain: basins like a wedding cake, sea horses, and a jet of 45 m
function fountain(g, p) {
  cylinder(g, p.granite, 0, 0, 0, 42.5, 43, 0.9, 72);
  cylinder(g, p.pool, 0, 0.62, 0, 41.6, 41.6, 0.32, 72);
  for (const [r, y] of [[15.5, 1], [9, 4.4], [3.7, 7.4]]) {
    cylinder(g, p.granite, 0, 0.6, 0, r * 0.45, r * 0.55, y, 32);
    cylinder(g, p.granite, 0, y, 0, r, r * 0.72, 1.4, 48);
    cylinder(g, p.pool, 0, y + 1.25, 0, r * 0.95, r * 0.95, 0.2, 48);
  }
  mesh(g, new THREE.CylinderGeometry(0.5, 0.3, 34, 12, 1, true), p.water, 0, 26, 0);
  mesh(g, new THREE.ConeGeometry(4.2, 26, 18, 1, true), p.water, 0, 26, 0);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), arc = (from, to, high) => tube(g, p.water, [0, 0.25, 0.5, 0.75, 1].map((t) => [c * (from + (to - from) * t), 1 + high * 4 * t * (1 - t), s * (from + (to - from) * t)]), 0.16, 14);
    arc(38, 17, 8);
    if (k % 2) arc(14, 5, 6);
  }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; const horse = new THREE.Group(); horse.position.set(Math.cos(a) * 25, 0.9, Math.sin(a) * 25); horse.rotation.y = -a; g.add(horse); for (const z of [-1.6, 1.6]) { beam(horse, p.dark, [2, 0, z], [0, 3.4, z], 0.5); beam(horse, p.dark, [0, 3.4, z], [-1.4, 4, z], 0.34); } }
}

const SITES = [
  [willis, 41.87873, -87.63596, 0, [[0, 0, 39, 37, 9], [0, 0, 34.4, 34.4, 442]]],
  [hancock, 41.89880, -87.62290, 0, [[0, 0, 40, 25, 344]]],
  [marina, 41.88808, -87.62882, 0, [[-26, 14, 16, 16, 180], [26, -14, 16, 16, 180], [0, 0, 20, 13, 7]]],
  [wrigley, 41.88956, -87.62478, 0.05, [[1, 0, 18, 16, 72], [0, -40, 18, 16, 78]]],
  [bean, 41.88266, -87.62330, Math.PI / 2, [[-8, 0, 2, 5, 8], [8, 0, 2, 5, 8]]],
  [theatre, 41.88530, -87.62772, -Math.PI / 2, [[0, -26, 23, 24, 26], [0, -1.5, 11, 2.6, 29]]],
  [wheel, 41.89170, -87.60747, 0, []],
  [fountain, 41.87579, -87.61894, 0, [[0, 0, 40, 40, 0.9]]]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());
