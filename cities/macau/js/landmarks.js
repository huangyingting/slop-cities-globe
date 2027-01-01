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
  const levels = [[42, 19], [75, 17], [120, 30], [161, 42], [185, 36], [206, 14]];
  const oval = (r) => round(48, r).map(([x, z]) => [x, z * 0.47]);
  prism(g, p.amber, levels.map(([y, r]) => [y, oval(r)]), { smooth: true, roof: p.gold });
  for (const s of [-1, 1]) for (let i = -6; i <= 6; i++) {
    const a = i * 0.25;
    const rib = levels.map(([y, r]) => [(r + 1) * Math.sin(a), y, s * (r * 0.47 + 1) * Math.cos(a)]);
    rib.push([i * 5, 211 - 4 * Math.abs(i), s * 4]);
    tube(g, p.trim, rib, 0.75, 28);
  }
}

function tower(g, p) {
  lathe(g, p.stone, [[16, 0], [10, 73], [8, 190], [20, 205], [20, 208], [8, 225], [5, 240]]);
  cylinder(g, p.glass, 0, 208, 0, 16, 20, 11, 48);
  cylinder(g, p.light, 0, 219, 0, 18, 22, 4, 48);
  for (let i = 0; i < 7; i++) cylinder(g, i % 2 ? p.red : p.stone, 0, 240 + i * 14, 0, 3 - i * 0.42, 3.4 - i * 0.42, 14);
}

function paul(g, p) {
  for (let i = 0; i < 4; i++) {
    const w = [21, 21, 15, 9][i], y = i * 5.6;
    box(g, p.stone, 0, y, 0, w, 5.6, 1.4);
    box(g, p.limestone, 0, y + 5.1, 0, w + 0.5, 0.6, 2.1);
    for (let x = 0; x <= w - 1; x += (w - 1) / 6) cylinder(g, p.limestone, x - (w - 1) / 2, y, 0.84, 0.23, 0.28, 5.1);
    for (const x of i < 2 ? [-6.5, 0, 6.5] : [0]) {
      box(g, p.dark, x, y + 0.2, 0.74, 2.4, 3.1, 0.14);
      mesh(g, new THREE.CircleGeometry(1.2, 20), p.dark, x, y + 3.3, 0.82);
    }
  }
  for (const s of [-1, 1]) beam(g, p.limestone, [s * 4.8, 22.4, 0], [0, 24.5, 0], 0.41);
  box(g, p.stone, 0, 24, 0, 0.29, 2.2, 0.29);
  box(g, p.stone, 0, 25.3, 0, 1.4, 0.25, 0.29);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [lisboa, 22.190997, 113.543371, 0, [[0, 0, 44, 44, 54], [0, 0, 26, 14, 120, 54], [0, 0, 40, 19, 211, 120]]],
    [tower, 22.179809, 113.536797, 0, [[0, 0, 12, 12, 195], [0, 0, 21, 21, 224, 195], [0, 0, 5, 5, 338, 224]]],
    [paul, 22.197457, 113.54086, 0, [[0, 0, 10.5, 1, 26]]]
  ], {
    amber: towerSkin({ glass: 0xc08a32, frame: 0xf4cb6d, height: 3.7, warmth: 0xffb732, lit: 0.65 }),
    trim: surface(0xffdf83, 0.42, { floodlit: 1.45, glow: 0xffb322 }), gold: surface(0xb77d2b, 0.52, { floodlit: 0.55, glow: 0xff9323 }),
    stone: surface(0xb7a893, 0, { floodlit: 0.4 }), limestone: surface(0xd9c9b2, 0, { floodlit: 0.62 }),
    dark: surface(0x373028), red: surface(0xb84534), glass: surface(0x405668, 0.44), light: surface(0xdedee4, 0.3, { floodlit: 1.1 })
  });
}
