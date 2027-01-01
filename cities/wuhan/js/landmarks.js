import * as THREE from 'three/webgpu';
import { beam, box, cylinder, lathe, mesh, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism } from '../../open-city/towers.js';

function crane(g, p) {
  for (let i = 0; i < 5; i++) box(g, p.stone, 0, i * 0.4, 0, 40 - i, 0.4, 40 - i);
  for (let i = 0; i < 5; i++) {
    const r = 15 - i * 1.5, y = 2 + i * 8;
    const ring = (size) => chamfered(size * 2, size * 2, size * 0.43);
    const walls = ring(r - 2.2), deck = ring(r + 0.6);
    prism(g, p.dark, [[y, walls], [y + (i === 4 ? 6.4 : 7.1), walls]]);
    prism(g, p.red, [[y, deck], [y + 0.45, deck]], { roof: p.red });
    const rim = ring(r + 3), cap = ring(i === 4 ? 0.72 : r - 3.9);
    const roof = new THREE.PlaneGeometry(1, 1, 64, 5);
    const pos = roof.attributes.position;
    for (let j = 0; j < 8; j++) {
      const between = (points, t) => points[j].map((v, k) => v + t * (points[(j + 1) % 8][k] - v));
      const edge = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, [x, z] = between(deck, t), [u, v] = between(rim, t), [a, b] = between(cap, t);
        const curl = (2 * t - 1) ** 4;
        for (let n = 0; n <= 5; n++) {
          const f = n / 5, h = y + 5.1 + (i === 4 ? 7.5 : 3.6) * f ** 2 + 2.2 * curl * (1 - f) ** 3;
          const point = [u + (a - u) * f, h, v + (b - v) * f];
          pos.setXYZ(n * 65 + j * 8 + k, ...point);
          if (!n) edge.push(point);
        }
        if (k === 8) continue;
        box(g, p.red, x, y + 0.4, z, 0.13, 1, 0.13);
        if (k % 4 === 0) {
          cylinder(g, p.red, x, y, z, 0.32, 0.38, 5.3);
          box(g, p.gold, x, y + 4.6, z, 1.3, 0.45, 1.3);
        }
        const [wx, wz] = between(walls, t);
        box(g, p.red, wx, y, wz, 0.24, 5, 0.24);
      }
      tube(g, p.gold, edge, 0.17, 12);
      const [x, z] = deck[j], [u, v] = deck[(j + 1) % 8];
      beam(g, p.red, [x, y + 1.45, z], [u, y + 1.45, v], 0.14);
      const [wx, wz] = walls[j], [wu, wv] = walls[(j + 1) % 8];
      for (const h of [1.1, 3.7, 4.3]) beam(g, p.red, [wx, y + h, wz], [wu, y + h, wv], 0.12);
      beam(g, p.gold, [x, y + 4.8, z], [u, y + 4.8, v], 0.1);
      const [a, b] = cap[j];
      tube(g, p.gold, [[a, y + (i === 4 ? 12.6 : 8.7), b], [x, y + 6.1, z], edge[0], [edge[0][0] * 1.07, y + 8.4, edge[0][2] * 1.07]], 0.25, 12);
    }
    roof.computeVertexNormals();
    mesh(g, roof, p.tiles);
  }
  cylinder(g, p.gold, 0, 46, 0, 0.1, 1.2, 5.4);
}

function customs(g, p) {
  box(g, p.stone, 0, 0, 0, 38, 21, 33);
  for (const s of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      for (let j = 0; j < 4; j++) box(g, p.dark, i * 4, 1.2 + j * 4.8, s * 16.5, 2.6, 3.2, 0.2);
      cylinder(g, p.stone, i * 4, 5, s * 18, 0.67, 0.85, 15);
      for (const y of [5, 19.3]) box(g, p.stone, i * 4, y, s * 18, 2.1, 0.7, 2.1);
    }
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) box(g, p.dark, s * 19, 1.2 + j * 4.8, i * 4, 0.3, 3.2, 2.3);
  }
  box(g, p.stone, 0, 4.8, 0, 40, 0.55, 39);
  box(g, p.stone, 0, 20, 0, 40, 2, 39);
  box(g, p.stone, 0, 22, 0, 10, 17, 10);
  for (const y of [23, 30, 38]) box(g, p.stone, 0, y, 0, 11.5, 0.64, 11.5);
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Group();
    face.rotation.y = i * Math.PI / 2;
    g.add(face);
    for (const x of [-2.2, 0, 2.2]) box(face, p.dark, x, 24, 5, 1.23, 5.3, 0.15);
    mesh(face, new THREE.CircleGeometry(2.65, 48), p.clock, 0, 34, 5.1);
    mesh(face, new THREE.TorusGeometry(2.65, 0.19, 8, 48), p.dark, 0, 34, 5.14);
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6;
      beam(face, p.dark, [2.1 * Math.sin(a), 34 + 2.1 * Math.cos(a), 5.2], [2.48 * Math.sin(a), 34 + 2.48 * Math.cos(a), 5.2], 0.09);
    }
    for (const [x, y] of [[-1.25, 34.86], [1.82, 35.05]]) beam(face, p.dark, [0, 34, 5.32], [x, y, 5.32], 0.14);
  }
  cylinder(g, p.dark, 0, 39, 0, 1, 8, 6, 4).rotation.y = Math.PI / 4;
  cylinder(g, p.gold, 0, 45, 0, 0.1, 0.6, 1.3);
}

function tv(g, p) {
  lathe(g, p.stone, [[19, 0], [8, 44], [5, 180], [20, 188], [20, 191], [6, 201], [4, 231]]);
  cylinder(g, p.dark, 0, 191, 0, 17, 20, 8, 48);
  cylinder(g, p.clock, 0, 199, 0, 9, 18, 4, 48);
  for (let i = 0; i < 8; i++) cylinder(g, i % 2 ? p.red : p.stone, 0, 231 + i * 10, 0, 2.7 - i * 0.35, 3 - i * 0.35, 10);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [crane, 30.547078, 114.297047, 0, [[0, 0, 20, 20, 2], [0, 0, 14, 14, 51.4, 2]]],
    [customs, 30.578578, 114.292001, 0.84, [[0, 0, 19, 19, 22], [0, 0, 5, 5, 46, 22]]],
    [tv, 30.558018, 114.275082, 0, [[0, 0, 9, 9, 188], [0, 0, 20, 20, 203, 188], [0, 0, 4, 4, 311, 203]]]
  ], {
    stone: surface(0xcdbfa9, 0, { floodlit: 0.44 }), gold: surface(0xe1a12f, 0.36, { floodlit: 0.8, glow: 0xffab31 }),
    tiles: Object.assign(surface(0xce8020, 0.13, { floodlit: 0.48, glow: 0xffa338 }), { side: THREE.DoubleSide }),
    red: surface(0xa4331e, 0, { floodlit: 0.3, glow: 0xff5020 }), dark: surface(0x283d49, 0.3),
    clock: surface(0xf7ebcd, 0, { floodlit: 1.4 })
  });
}
