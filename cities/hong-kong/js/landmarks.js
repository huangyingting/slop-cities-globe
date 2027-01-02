import * as THREE from 'three/webgpu';
import { createCurtainWallMaterial } from '../../../engine/city/tsl-materials.js';
import { mesh, box, cylinder, beam, canvasMaterial } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';

// Hong Kong's landmarks at their mapped places (tools/city/cities/hong-kong.mjs leaves out what stands there)

const createPalette = () => ({
  granite: surface(0xc9c2b4),
  marble: surface(0xf0eee8, 0.05, { roughness: 0.42, grain: 0.08, floodlit: 0.55, glow: 0xf7f8ff }),
  mosaic: surface(0xe9ecee, 0.12, { roughness: 0.3, grain: 0.1, floodlit: 0.65, glow: 0xffffff }),
  gold: surface(0xd4a63a, 0.72, { roughness: 0.32, floodlit: 0.45, glow: 0xffcf60 }),
  shade: surface(0x283238, 0.15, { roughness: 0.35 }),
  brick: surface(0x9a4a38, 0, { grain: 0.24, floodlit: 0.2, glow: 0xffc890 }),
  steel: surface(0xc3cace, 0.5, { roughness: 0.35 }),
  edge: surface(0xe6ebee, 0.3, { roughness: 0.35, floodlit: 0.9, glow: 0xf4f8ff }),
  blueGlass: createCurtainWallMaterial({ glassTint: 0x3c5d74, frameTint: 0x9fb0ba, windowWidth: 1.6, floorHeight: 4, litProbability: 0.55, warmth: 0.4, reflectivity: 0.95, seed: 5.3 }),
  paleGlass: createCurtainWallMaterial({ glassTint: 0x5b7486, frameTint: 0xc4ced4, windowWidth: 1.5, floorHeight: 4.2, litProbability: 0.6, warmth: 0.45, reflectivity: 0.95, seed: 17.9 })
});

// A prism over a plan, its top at a height for each of its corners
function prism(g, material, corners, tops) {
  const position = [], n = corners.length;
  const face = (...points) => { for (let i = 2; i < points.length; i++) position.push(...points[0], ...points[i - 1], ...points[i]); };
  const low = corners.map(([x, z]) => [x, 0, z]), high = corners.map(([x, z], i) => [x, tops[i], z]);
  corners.forEach((_, i) => face(low[i], high[i], high[(i + 1) % n], low[(i + 1) % n]));
  face(...high.slice().reverse());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return mesh(g, geometry, material);
}

// Bank of China: four triangular shafts, each ending at another height, in a frame of white diagonals
function bankOfChina(g, p) {
  const R = 26.65, tops = [110, 210, 310, 160], M = 50;
  const corners = [[-R, -R], [R, -R], [R, R], [-R, R]];
  box(g, p.granite, 0, 0, 0, 56, 11, 56);
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4], h = tops[i] - 17, lean = 17;
    prism(g, p.blueGlass, [a, b, [0, 0]], [h, h, h + lean]);
    for (let y = 11; y < h; y += M) {
      const y1 = Math.min(y + M, h);
      const t = (y1 - y) / M;
      const at = (from, to, k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
      const [c, d] = [at(a, b, t), at(b, a, t)];
      beam(g, p.edge, [a[0], y, a[1]], [c[0], y1, c[1]], 0.55);
      beam(g, p.edge, [b[0], y, b[1]], [d[0], y1, d[1]], 0.55);
    }
    beam(g, p.edge, [a[0], 11, a[1]], [a[0], Math.max(h, tops[(i + 3) % 4] - lean), a[1]], 0.65);
    beam(g, p.edge, [a[0], h, a[1]], [b[0], h, b[1]], 0.5);
    beam(g, p.edge, [a[0], h, a[1]], [0, h + lean, 0], 0.5);
    beam(g, p.edge, [b[0], h, b[1]], [0, h + lean, 0], 0.5);
    for (let j = 1; j < 8; j++) {
      const x = a[0] + (b[0] - a[0]) * j / 8, z = a[1] + (b[1] - a[1]) * j / 8;
      beam(g, p.steel, [x, h, z], [0, h + lean, 0], 0.16);
    }
  });
  for (const x of [-3, 3]) cylinder(g, p.edge, x, 305, 4, 0.5, 0.8, 62.4, 8);
}

// Two International Finance Centre: a slim tower stepping in towards a crown of blades
function ifc(g, p) {
  const steps = [[0, 27, 5], [150, 25.6, 6], [250, 24, 7], [330, 22, 7.5]];
  steps.forEach(([y, r, cut], i) => {
    const top = steps[i + 1]?.[0] ?? 388;
    const plan = [[-r + cut, -r], [r - cut, -r], [r, -r + cut], [r, r - cut], [r - cut, r], [-r + cut, r], [-r, r - cut], [-r, -r + cut]];
    const tower = prism(g, p.paleGlass, plan, plan.map(() => top - y));
    tower.position.y = y;
    for (const [x, z] of plan) beam(g, p.steel, [x, y, z], [x, top, z], 0.4);
  });
  for (let i = 0; i < 40; i++) {
    const side = Math.floor(i / 10), t = ((i % 10) + 0.5) / 10 * 2 - 1, r = 20.6;
    const [x, z] = [[t * 15, -r], [r, t * 15], [-t * 15, r], [-r, -t * 15]][side];
    const height = 29.9 - 12 * t * t;
    const blade = box(g, p.edge, x, 386, z, 0.5, height, 2.6);
    blade.rotation.y = side % 2 ? Math.PI / 2 : 0;
  }
  box(g, p.steel, 0, 388, 0, 32, 6, 32);
  box(g, p.paleGlass, 0, 0, 0, 62, 16, 62);
}

// International Commerce Centre, 484 m: glass shingles splayed out at the foot, notched corners, open at the top
function icc(g, p) {
  const R = 30.5;
  for (const [x, z, w, d] of [[0, 0, R * 2 - 12, R * 2], [0, 0, R * 2, R * 2 - 12]]) box(g, p.paleGlass, x, 0, z, w, 470, d);
  box(g, p.steel, 0, 470, 0, 46, 5, 46);
  for (const [x, z, turn] of [[0, R, 0], [R, 0, Math.PI / 2], [0, -R, Math.PI], [-R, 0, -Math.PI / 2]]) {
    const crown = box(g, p.paleGlass, x, 466, z, 50, 18, 0.8);
    crown.rotation.y = turn;
    const skirt = mesh(g, new THREE.CylinderGeometry(R * 1.02, R * 1.42, 16, 4, 1, true, Math.PI / 4 + turn, Math.PI / 2).translate(0, 8, 0), p.paleGlass);
    skirt.scale.set(1.36, 1, 1.36);
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    beam(g, p.edge, [x * (R - 6), 0, z * R], [x * (R - 6), 484, z * R], 0.3);
    beam(g, p.edge, [x * R, 0, z * (R - 6)], [x * R, 484, z * (R - 6)], 0.3);
  }
}

// The Clock Tower of the old Kowloon station, 44 m of brick and granite
function clockTower(g, p) {
  box(g, p.granite, 0, 0, 0, 8.4, 4, 8.4);
  box(g, p.brick, 0, 4, 0, 7, 21, 7);
  for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) box(g, p.granite, x, 4, z, 0.9, 21, 0.9);
  for (const y of [11, 18, 25]) box(g, p.granite, 0, y, 0, 7.8, 0.6, 7.8);
  const dark = surface(0x23282b);
  for (const y of [7, 13.5]) for (const [x, z, w, d] of [[0, 3.52, 1.1, 0.1], [0, -3.52, 1.1, 0.1], [3.52, 0, 0.1, 1.1], [-3.52, 0, 0.1, 1.1]]) box(g, dark, x, y, z, w, 2.8, d);
  box(g, p.brick, 0, 25.6, 0, 6.6, 5.6, 6.6);
  const face = canvasMaterial(256, 256, (c, w) => {
    c.fillStyle = '#9a4a38';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#f4f0e2';
    c.beginPath();
    c.arc(w / 2, w / 2, 112, 0, 7);
    c.fill();
    c.strokeStyle = c.fillStyle = '#16181a';
    for (let i = 0; i < 12; i++) {
      c.save();
      c.translate(w / 2, w / 2);
      c.rotate((i * Math.PI) / 6);
      c.fillRect(-5, -106, 10, 24);
      c.restore();
    }
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(w / 2 + 34, w / 2 + 44);
    c.lineTo(w / 2, w / 2);
    c.lineTo(w / 2 - 10, w / 2 - 88);
    c.stroke();
  }, { glow: true });
  for (let i = 0; i < 4; i++) {
    const clock = mesh(g, new THREE.PlaneGeometry(4.2, 4.2), face, Math.sin(i * Math.PI / 2) * 3.34, 28.4, Math.cos(i * Math.PI / 2) * 3.34);
    clock.rotation.y = (i * Math.PI) / 2;
  }
  box(g, p.granite, 0, 31.2, 0, 7.6, 0.7, 7.6);
  for (let i = 0; i < 8; i++) cylinder(g, p.granite, Math.cos((i * Math.PI) / 4) * 2.3, 31.9, Math.sin((i * Math.PI) / 4) * 2.3, 0.32, 0.36, 5.2, 8);
  cylinder(g, p.granite, 0, 37.1, 0, 2.9, 2.9, 0.7, 16);
  mesh(g, new THREE.SphereGeometry(2.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), p.granite, 0, 37.8, 0);
  cylinder(g, p.steel, 0, 40.2, 0, 0.08, 0.14, 4, 6);
}

// Kowloon Mosque and Islamic Centre (105 Nathan Road): white marble hall, arched arcade, white mosaic domes & four 11 m corner minarets
function kowloonMosque(g, p) {
  const W = 34, D = 34.4, H = 14.2;
  // White marble plinth down to the Nathan Road sidewalk on the east side
  box(g, p.marble, 0, -4.5, 0, W + 1.2, 5.1, D + 1.2);
  box(g, p.marble, 0, 0.6, 0, W, H, D);
  for (const y of [4.8, 9.6, H + 0.4]) box(g, p.marble, 0, y, 0, W + 0.7, 0.55, D + 0.7);
  // Crenellated marble parapet along the roof rim
  for (let i = -7; i <= 7; i++) {
    const u = i * 2.25;
    for (const s of [-1, 1]) {
      box(g, p.marble, u, H + 0.95, s * (D / 2 + 0.05), 1.0, 0.85, 0.45);
      box(g, p.marble, s * (W / 2 + 0.05), H + 0.95, u, 0.45, 0.85, 1.0);
    }
  }
  // Arched marble colonnade and recessed Islamic windows on all four elevations
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const u = i * 4.2;
      // East (+x faces Nathan Road) and west facades
      box(g, p.shade, s * (W / 2 + 0.06), 1.2, u, 0.25, 2.8, 2.4);
      mesh(g, new THREE.CircleGeometry(1.2, 14, 0, Math.PI).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).scale(1, 1.35, 1), p.shade, s * (W / 2 + 0.2), 4.0, u);
      box(g, p.shade, s * (W / 2 + 0.06), 6.2, u, 0.25, 2.5, 2.0);
      mesh(g, new THREE.CircleGeometry(1.0, 12, 0, Math.PI).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).scale(1, 1.2, 1), p.shade, s * (W / 2 + 0.2), 8.7, u);
      box(g, p.shade, s * (W / 2 + 0.06), 10.6, u, 0.25, 2.3, 2.0);
      mesh(g, new THREE.CircleGeometry(1.0, 12, 0, Math.PI).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).scale(1, 1.2, 1), p.shade, s * (W / 2 + 0.2), 12.9, u);
      // North and south facades
      box(g, p.shade, u, 1.2, s * (D / 2 + 0.06), 2.4, 2.8, 0.25);
      mesh(g, new THREE.CircleGeometry(1.2, 14, 0, Math.PI).rotateY(s > 0 ? 0 : Math.PI).scale(1, 1.35, 1), p.shade, u, 4.0, s * (D / 2 + 0.2));
      box(g, p.shade, u, 6.2, s * (D / 2 + 0.06), 2.0, 2.5, 0.25);
      box(g, p.shade, u, 10.6, s * (D / 2 + 0.06), 2.0, 2.3, 0.25);
    }
  }
  // Projecting marble arcade piers along Nathan Road (+x), symmetrically framing the 7 bays
  for (let i = -3; i <= 4; i++) box(g, p.marble, W / 2 + 0.4, 0.6, i * 4.2 - 2.1, 0.9, H, 0.75);
  // Upper prayer-hall terrace
  box(g, p.marble, 0, H + 0.6, 0, 20.4, 3.6, 19.6);
  box(g, p.marble, 0, H + 4.2, 0, 21.0, 0.45, 20.2);
  // Central white mosaic dome (9 m diameter, rising ~9 m above the upper terrace) on an octagonal marble drum
  cylinder(g, p.marble, 0, H + 4.4, 0, 5.2, 5.4, 3.2, 8);
  const mainDome = mesh(g, new THREE.SphereGeometry(5.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), p.mosaic, 0, H + 7.2, 0);
  mainDome.scale.set(1, 1.22, 1);
  cylinder(g, p.gold, 0, H + 13.3, 0, 0.08, 0.14, 2.4, 8);
  mesh(g, new THREE.SphereGeometry(0.32, 10, 8), p.gold, 0, H + 14.7, 0);
  // Three flanking white domes
  for (const [dx, dz] of [[0, -11.2], [0, 11.2], [-11.2, 0]]) {
    cylinder(g, p.marble, dx, H + 0.6, dz, 2.7, 2.9, 1.8, 12);
    const sub = mesh(g, new THREE.SphereGeometry(2.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), p.mosaic, dx, H + 2.2, dz);
    sub.scale.set(1, 1.15, 1);
    cylinder(g, p.gold, dx, H + 5.2, dz, 0.06, 0.1, 1.3, 6);
  }
  // Four slender 11 m corner minarets on the upper corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const mx = sx * 15.2, mz = sz * 15.4;
    box(g, p.marble, mx, H + 0.6, mz, 2.4, 1.8, 2.4);
    cylinder(g, p.marble, mx, H + 2.4, mz, 0.85, 1.0, 7.6, 8);
    cylinder(g, p.marble, mx, H + 9.8, mz, 1.35, 1.15, 0.55, 8);
    cylinder(g, p.marble, mx, H + 10.35, mz, 0.72, 0.72, 1.8, 8);
    const cap = mesh(g, new THREE.SphereGeometry(0.82, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), p.mosaic, mx, H + 12.0, mz);
    cap.scale.set(1, 1.35, 1);
    cylinder(g, p.gold, mx, H + 13.0, mz, 0.05, 0.08, 1.3, 6);
  }
}

const SITES = [
  [bankOfChina, 22.279268, 114.161569, -0.277, [[0, 0, 27, 27, 160], [13, 0, 14, 27, 210, 160], [0, 13, 27, 14, 310, 160], [0, 4, 4, 1, 367.4, 305]]],
  [ifc, 22.285296, 114.159276, -0.516, [[0, 0, 28, 28, 150], [0, 0, 25.6, 25.6, 330, 150], [0, 0, 22, 22, 416, 330]]],
  [icc, 22.303379, 114.160226, -0.738, [[0, 0, 31, 31, 484]]],
  [clockTower, 22.293593, 114.169538, -0.714, [[0, 0, 4.2, 4.2, 44]]],
  [kowloonMosque, 22.29873, 114.17172, 0.068, [[0, 0, 17.4, 17.6, 15.5], [0, 0, 10.5, 10.2, 20, 15.5], [0, 0, 5.4, 5.4, 29, 20]]]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());
