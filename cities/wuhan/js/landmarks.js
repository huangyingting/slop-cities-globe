import { beam, box, cylinder, lathe, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { prism, round } from '../../open-city/towers.js';

function crane(g, p) {
  box(g, p.stone, 0, 0, 0, 40, 2, 40);
  for (let i = 0; i < 5; i++) {
    const r = 14 - i * 1.2, y = 2 + i * 8;
    cylinder(g, p.red, 0, y, 0, r - 1, r - 1, 8, 8).rotation.y = Math.PI / 8;
    const ring = (radius) => round(8, radius).map(([x, z]) => [(x - z * 0.414) * 0.924, (z + x * 0.414) * 0.924]);
    const posts = ring(r), eaves = ring(r + 6);
    for (const [j, [x, z]] of posts.entries()) {
      cylinder(g, p.red, x, y, z, 0.43, 0.43, 6);
      const [u, v] = posts[(j + 1) % 8], [a, b] = eaves[j];
      beam(g, p.gold, [x, y + 1, z], [u, y + 1, v], 0.18);
      tube(g, p.gold, [[x * 0.7, y + 9, z * 0.7], [x, y + 6, z], [a, y + 5, b], [a * 1.12, y + 7, b * 1.12]], 0.32, 10);
    }
    prism(g, p.gold, [[y + 4.5, eaves], [y + 5, eaves], [y + 6, posts], [y + (i === 4 ? 13 : 9), ring(i === 4 ? 1 : r - 3)]], { roof: p.gold });
  }
  cylinder(g, p.gold, 0, 46, 0, 0.1, 1.2, 5.4);
}

function customs(g, p) {
  box(g, p.stone, 0, 0, 0, 38, 21, 33);
  for (const s of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      box(g, p.dark, i * 4, 3, s * 16.5, 2.6, 15, 0.2);
      cylinder(g, p.stone, i * 4, 2, s * 18, 0.75, 0.85, 18);
    }
    for (let i = -3; i <= 3; i++) box(g, p.dark, s * 19, 4, i * 4, 0.3, 14, 2.3);
  }
  box(g, p.stone, 0, 20, 0, 40, 2, 39);
  box(g, p.stone, 0, 22, 0, 10, 17, 10);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, point = (x, y, z) => [Math.sin(a) * z + Math.cos(a) * x, y, Math.cos(a) * z - Math.sin(a) * x];
    cylinder(g, p.clock, ...point(0, 34, 5.2), 2.3, 2.3, 0.2).rotation.set(Math.PI / 2, a, 0, 'YXZ');
    for (const [x, y] of [[-1, 35], [1.6, 35]]) beam(g, p.dark, point(0, 34, 5.4), point(x, y, 5.4), 0.13);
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
    red: surface(0xa4331e, 0, { floodlit: 0.3, glow: 0xff5020 }), dark: surface(0x283d49, 0.3),
    clock: surface(0xf7ebcd, 0, { floodlit: 1.4 })
  });
}
