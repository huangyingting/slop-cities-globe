import { box, cylinder } from '../../open-city/modelling.js';
import { facing, placeLandmarks, surface } from '../../open-city/landmarks.js';
import { prism, rectangle } from '../../open-city/towers.js';

function obelisco(g, p) {
  prism(g, p.white, [[0, rectangle(6.8, 6.8)], [63, rectangle(3.5, 3.5)], [67.5, rectangle(0.05, 0.05)]]);
  for (const s of [-1, 1]) {
    box(g, p.dark, 0, 60, s * 1.85, 0.72, 1.45, 0.2);
    box(g, p.dark, s * 1.85, 60, 0, 0.2, 1.45, 0.72);
  }
  box(g, p.dark, 0, 0, 3.4, 1.6, 3, 0.2);
}

function palace(g, p, wall) {
  box(g, wall, 0, 0, 0, 99, 24, 76);
  for (const y of [8, 17, 24]) box(g, p.trim, 0, y, 0, 101, 1, 78);
  for (const s of [-1, 1]) {
    for (let x = -45; x <= 45; x += 5) {
      for (const y of [1, 10, 18]) box(g, p.dark, x, y, 38 * s, 2.6, 4.6, 0.5);
      cylinder(g, p.trim, x + 2.5, 8, 38.4 * s, 0.45, 0.58, 9, 8);
    }
    for (let z = -34; z <= 34; z += 5) for (const y of [2, 10, 18])
      box(g, p.dark, 49.5 * s, y, z, 0.5, 4.3, 2.5);
  }
}

function rosada(g, p) {
  palace(g, p, p.pink);
  box(g, p.pink, 0, 0, 38, 22, 27, 6);
  box(g, p.dark, 0, 0, 41.1, 9, 12, 0.4);
  cylinder(g, p.dark, 0, 12, 41.1, 4.5, 4.5, 0.4).rotation.x = Math.PI / 2;
  for (const x of [-9, -6, 6, 9]) cylinder(g, p.trim, x, 0, 41.5, 0.76, 0.86, 21);
  box(g, p.trim, 0, 21, 41, 23, 1.6, 4);
  for (const s of [-1, 1]) {
    box(g, p.trim, s * 30, 9, 39, 36, 0.6, 3);
    box(g, p.trim, s * 30, 11, 40.3, 36, 0.24, 0.3);
    for (let x = 12; x <= 48; x++) cylinder(g, p.trim, s * x, 9.6, 40.3, 0.11, 0.16, 1.4, 8);
    for (let x = 15; x <= 45; x += 5) {
      cylinder(g, p.dark, s * x, 5.4, 38, 1.3, 1.3, 0.5).rotation.x = Math.PI / 2;
      box(g, p.trim, s * x, 17.7, 38.3, 3.4, 0.4, 0.7);
    }
  }
  for (let x = -8; x <= 8; x += 4) box(g, p.dark, x, 23, 41, 2, 2.8, 0.3);
  box(g, p.trim, 0, 26.6, 38, 23, 0.6, 7);
  cylinder(g, p.trim, 0, 27, 39, 0.13, 0.16, 13);
  for (let i = 0; i < 3; i++) box(g, i === 1 ? p.white : p.blue, 3, 37 + i, 39, 6, 1, 0.1);
}

function congress(g, p) {
  palace(g, p, p.stone);
  for (let x = -14; x <= 14; x += 4) cylinder(g, p.trim, x, 4, 44, 1, 1.3, 22);
  box(g, p.trim, 0, 26, 41, 36, 3, 12);
  for (let i = 0; i < 7; i++) box(g, p.stone, 0, 29 + i, 41, 36 - i * 5, 1, 12);
  cylinder(g, p.stone, 0, 25, 0, 12, 15, 22, 40);
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    cylinder(g, p.trim, Math.sin(a) * 13, 29, Math.cos(a) * 13, 0.7, 0.9, 18);
  }
  for (const [y, h, base, top] of [[47, 5, 14, 13], [52, 8, 13, 12], [60, 9, 12, 8], [69, 5, 8, 3], [74, 6, 3, 2], [80, 11, 1.5, 0.1]])
    cylinder(g, p.copper, 0, y, 0, top, base, h, 40);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [obelisco, -34.603709, -58.38163, 0.1, [[0, 0, 3.4, 3.4, 67.5]]],
    [rosada, -34.60817, -58.370269, facing(-34.60835, -58.3735), [[0, 0, 50, 39, 27]]],
    [congress, -34.609771, -58.392558, facing(-34.6094, -58.389), [[0, 0, 50, 39, 26], [0, 42, 18, 5, 35], [0, 0, 14, 14, 91, 26]]]
  ], {
    white: surface(0xeee9dc, 0, { floodlit: 0.77 }), blue: surface(0x6bb4eb),
    pink: surface(0xea9d90, 0, { floodlit: 0.61, glow: 0xff8878 }),
    trim: surface(0xe7d4b5, 0, { floodlit: 0.42 }), stone: surface(0xb5ac9e, 0, { floodlit: 0.31 }),
    copper: surface(0x538978, 0.32, { floodlit: 0.4, glow: 0x87ffe5 }), dark: surface(0x2b3239, 0.18)
  });
}
