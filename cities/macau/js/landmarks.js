import * as THREE from 'three/webgpu';
import { beam, box, cylinder, lathe, mesh, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { prism, round, towerSkin } from '../../open-city/towers.js';

function lisboa(g, p) {
  lathe(g, p.gold, [[40, 0], [52, 16], [54, 28], [48, 41], [33, 51], [0, 54]], 48);
  for (let i = 0; i < 36; i++) {
    const at = (r, y, angle) => [r * Math.cos(angle), y, r * Math.sin(angle)];
    for (const s of [-1, 1]) {
      const a = i * Math.PI / 18;
      tube(g, p.trim, [at(41, 0, a), at(54.5, 24, a + s * 0.32), at(49, 41, a + s * 0.53), at(33, 52, a + s * 0.74)], 0.38, 14);
    }
  }
  const levels = [[42, 17], [84, 19], [135, 32], [174, 39], [200, 31], [211, 18]];
  const oval = (r) => round(48, r).map(([x, z]) => [x, z * 0.46]);
  prism(g, p.amber, levels.map(([y, r]) => [y, oval(r)]), { smooth: true, roof: p.gold });
  // The staggered gold wings flare out beyond the hotel floors, then split into pointed petals.
  for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) {
    const a = i / 4, edge = Math.abs(a), tip = 258 - 58 * edge;
    const bands = [[49, 13, 3, 7], [99, 25, 5, 12], [161, 43, 7, 19], [tip - 21, 51, 6, 15], [tip, 56, 0.2, 8]];
    const outline = bands.map(([y, spread, w, depth]) => {
      const x = spread * a, z = s * depth * (1 - 0.63 * edge ** 2);
      return [y, [[x - w, z], [x, z + 3 * s], [x + w, z], [x, z - 4 * s]]];
    });
    prism(g, p.gold, outline, { roof: p.trim });
    for (let j = 1; j < outline.length; j++) {
      const apex = ([y, ring]) => [ring[1][0], y, ring[1][1]];
      beam(g, p.trim, apex(outline[j - 1]), apex(outline[j]), 0.48);
    }
  }
}

function parisian(g, p) {
  const levels = [[0, 26, 4], [29, 16, 3.6], [58, 9, 2.4], [81, 5, 1.5], [140, 2.1, 0.6]];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    for (let i = 1; i < levels.length; i++) {
      const [y, r, w] = levels[i - 1], [h, top, half] = levels[i];
      const point = (t, u, v) => {
        const d = r + (top - r) * t, b = w + (half - w) * t;
        return [x * (d + u * b), y + (h - y) * t, z * (d + v * b)];
      };
      for (const u of [-1, 1]) for (const v of [-1, 1]) beam(g, p.iron, point(0, u, v), point(1, u, v), 0.43);
      for (let j = 0; j < 6; j++) for (const u of [-1, 1]) {
        beam(g, p.trim, point(j / 6, u, 1), point((j + 1) / 6, -u, 1), 0.17);
        beam(g, p.iron, point(j / 6, 1, u), point((j + 1) / 6, 1, -u), 0.22);
      }
    }
    const arc = Array.from({ length: 17 }, (_, i) => [x * (i * 1.45), 23 * Math.sqrt(1 - (i / 17) ** 2), z * (19 + i * i * 0.021)]);
    tube(g, p.iron, arc, 0.72);
    tube(g, p.iron, arc.map(([a, b, c]) => [c, b, a]), 0.72);
  }
  for (const [y, w] of [[28, 43], [57, 25], [138, 10]]) {
    box(g, p.iron, 0, y, 0, w, 3, w);
    box(g, p.trim, 0, y + 3, 0, w + 1, 0.6, w + 1);
  }
  cylinder(g, p.iron, 0, 141, 0, 0.45, 2.3, 24);
}

function tower(g, p) {
  lathe(g, p.stone, [[16, 0], [10, 73], [8, 190], [20, 205], [20, 208], [8, 225], [5, 240]]);
  cylinder(g, p.glass, 0, 208, 0, 16, 20, 11, 48);
  cylinder(g, p.light, 0, 219, 0, 18, 22, 4, 48);
  for (const y of [208, 213.5, 218.6]) {
    const r = 20.4 - (y - 208) * 4 / 11;
    cylinder(g, p.light, 0, y, 0, r, r, 0.4, 48);
  }
  cylinder(g, p.glass, 0, 223, 0, 12, 16, 9, 48);
  cylinder(g, p.light, 0, 232, 0, 14, 14, 1, 48);
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, x = Math.cos(a), z = Math.sin(a);
    beam(g, p.light, [20 * x, 208, 20 * z], [16 * x, 219, 16 * z], 0.16);
    beam(g, p.light, [13.8 * x, 233, 13.8 * z], [13.8 * x, 234.2, 13.8 * z], 0.08);
  }
  mesh(g, new THREE.TorusGeometry(13.8, 0.1, 6, 72).rotateX(Math.PI / 2), p.light, 0, 234.2, 0);
  for (let i = 0; i < 7; i++) cylinder(g, i % 2 ? p.red : p.stone, 0, 240 + i * 14, 0, 3 - i * 0.42, 3.4 - i * 0.42, 14);
}

function paul(g, p) {
  for (let i = 0; i < 4; i++) {
    const w = [21, 21, 15, 9][i], y = i * 5.6;
    const wall = new THREE.Shape();
    wall.moveTo(-w / 2, 0);
    if (!i) for (const x of [-6.5, 0, 6.5]) {
      wall.lineTo(x - 1.25, 0);
      wall.lineTo(x - 1.25, 3.1);
      wall.absarc(x, 3.1, 1.25, Math.PI, 0, true);
      wall.lineTo(x + 1.25, 0);
    }
    wall.lineTo(w / 2, 0);
    wall.lineTo(w / 2, 5.6);
    wall.lineTo(-w / 2, 5.6);
    if (i === 1) for (const x of [-6.5, 0, 6.5]) {
      const opening = new THREE.Path();
      opening.moveTo(x - 1, 1);
      opening.lineTo(x - 1, 3.1);
      opening.absarc(x, 3.1, 1, Math.PI, 0, true);
      opening.lineTo(x + 1, 1);
      wall.holes.push(opening);
    }
    if (i === 3) {
      const rose = new THREE.Path();
      rose.absarc(0, 2.7, 1.2, 0, 2 * Math.PI, true);
      wall.holes.push(rose);
    }
    mesh(g, new THREE.ExtrudeGeometry(wall, { depth: 1.4, bevelEnabled: false, curveSegments: 10 }), p.stone, 0, y, -0.7);
    box(g, p.limestone, 0, y + 5.1, 0, w + 0.5, 0.6, 2.1);
    for (const s of [-1, 1]) for (const u of i < 2 ? [2, 4.4, 8.6, 10] : [2.1, w / 2 - 0.5]) {
      cylinder(g, p.limestone, s * u, y, 0.84, 0.23, 0.28, 5.1);
      for (const h of [0, 4.8]) box(g, p.limestone, s * u, y + h, 0.86, 0.79, 0.35, 0.84);
    }
    if (i < 2) for (const x of [-6.5, 0, 6.5]) {
      const r = i ? 1.1 : 1.36;
      mesh(g, new THREE.TorusGeometry(r, 0.16, 6, 22, Math.PI), p.limestone, x, y + 3.1, 0.76);
      for (const s of [-1, 1]) box(g, p.limestone, x + s * r, y, 0.8, 0.28, 3.1, 0.3);
    }
    if (i >= 2) for (const s of [-1, 1]) {
      const x = s * w / 2;
      tube(g, p.limestone, [[x + s * 2.9, y, 0], [x + s * 1.6, y + 1, 0], [x, y + 4.7, 0]], 0.44);
      cylinder(g, p.limestone, x, y + 5.6, 0, 0.04, 0.34, 1.45);
    }
  }
  mesh(g, new THREE.TorusGeometry(1.38, 0.22, 8, 32), p.limestone, 0, 19.5, 0.79);
  for (const x of [-4.5, 0, 4.5]) {
    box(g, p.dark, x, 12.1, 0.75, 1.5, 2.9, 0.13);
    cylinder(g, p.iron, x, 12.1, 1, 0.32, 0.48, 1.9);
    mesh(g, new THREE.SphereGeometry(0.32, 12, 8), p.iron, x, 14.2, 1);
  }
  for (const s of [-1, 1]) beam(g, p.limestone, [s * 4.8, 22.4, 0], [0, 24.5, 0], 0.41);
  box(g, p.stone, 0, 24, 0, 0.29, 2.2, 0.29);
  box(g, p.stone, 0, 25.3, 0, 1.4, 0.25, 0.29);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [lisboa, 22.190997, 113.543371, 0, [[0, 0, 44, 44, 54], [0, 0, 26, 14, 120, 54], [0, 0, 49, 19, 210, 120], [0, 0, 26, 15, 258, 210]]],
    [parisian, 22.143582, 113.562831, -0.04, [
      ...[-1, 1].flatMap(x => [-1, 1].map(z => [x * 24, z * 24, 6, 6, 28])),
      [0, 0, 22, 22, 58, 28], [0, 0, 9, 9, 141, 58], [0, 0, 2, 2, 165, 141]
    ]],
    [tower, 22.179809, 113.536797, 0, [[0, 0, 12, 12, 195], [0, 0, 21, 21, 223, 195], [0, 0, 16, 16, 234, 223], [0, 0, 5, 5, 338, 234]]],
    [paul, 22.197457, 113.54086, 0.016, [
      [-9.125, 0, 1.375, 1, 3.1], [-3.25, 0, 2, 1, 3.1], [3.25, 0, 2, 1, 3.1], [9.125, 0, 1.375, 1, 3.1],
      [0, 0, 10.5, 1, 26, 3.1]
    ]]
  ], {
    iron: surface(0x715145, 0.32, { floodlit: 0.42, glow: 0xff9428 }),
    amber: towerSkin({ glass: 0xc08a32, frame: 0xf4cb6d, height: 3.7, warmth: 0xffb732, lit: 0.65 }),
    trim: surface(0xffdf83, 0.42, { floodlit: 1.45, glow: 0xffb322 }), gold: surface(0xb77d2b, 0.52, { floodlit: 0.55, glow: 0xff9323 }),
    stone: surface(0xb7a893, 0, { floodlit: 0.4 }), limestone: surface(0xd9c9b2, 0, { floodlit: 0.62 }),
    dark: surface(0x373028), red: surface(0xb84534), glass: surface(0x405668, 0.44), light: surface(0xdedee4, 0.3, { floodlit: 1.1 })
  });
}
