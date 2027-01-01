import * as THREE from 'three/webgpu';
import { beam, box, cylinder, mesh, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { prism, round, towerSkin } from '../../open-city/towers.js';

function theatre(g, p) {
  // CADG's two inward-sloping halls flank an east-west glazed foyer.
  const lobby = round(48, 1).map(([x, z]) => [x * 36, z * 34]);
  prism(g, p.glass, [[0, lobby], [18, lobby]], { roof: p.steel, smooth: true });
  for (const [cx, cz, w, d, h] of [[-3, -43, 48, 42, 30], [7, 43, 39, 39, 25]]) {
    const at = (a, t, offset = 0) => [cx + (w * (1 - t * 0.14) + offset) * Math.cos(a), h * t, cz + (d * (1 - t * 0.14) + offset) * Math.sin(a)];
    const plan = (t) => round(64, 1).map((_, i) => {
      const [x, , z] = at(i * Math.PI / 32, t);
      return [x, z];
    });
    prism(g, p.glass, [[0, plan(0)], [h, plan(1)]], { roof: p.steel, smooth: true });
    for (let i = 0; i < 96; i++) {
      const a = i * Math.PI / 48;
      beam(g, p.steel, at(a, 0), at(a, 1), i % 8 < 5 ? 0.87 : 0.23);
    }
    for (let i = 0; i < 5; i++) {
      const points = Array.from({ length: 65 }, (_, k) => at(k * Math.PI / 32, (i + k / 64) / 5, 0.85));
      tube(g, p.steel, points, 1.12, 64);
    }
    cylinder(g, p.blue, cx, h, cz, 13, 14, 0.8, 40).scale.x = 1.5;
    for (let i = -4; i <= 4; i++) box(g, p.steel, cx + i * 4, h + 0.8, cz, 0.26, 0.3, 26 - i * i * 0.6);
  }
  for (let i = 0; i < 18; i++) box(g, p.stone, -43 + i * 0.5, i * 0.21, 0, 23 - i, 0.22, 36 - i * 0.35);
  box(g, p.blue, -34, 3.78, 0, 5, 4.4, 24);
  box(g, p.steel, -37, 8.18, 0, 12, 0.45, 29);
  for (let z = -12; z <= 12; z += 3) {
    box(g, p.steel, -36.55, 3.78, z, 0.22, 4.4, 0.18);
    if (z % 6 === 0) cylinder(g, p.steel, -41, 3, z, 0.16, 0.16, 5.18);
  }
}

function museum(g, p) {
  for (const s of [-1, 1]) {
    box(g, p.stone, s * 42, 0, 0, 38, 20, 49);
    for (let i = -3; i <= 3; i++) box(g, p.blue, s * 42 + i * 4, 3, 24.5, 2, 14, 0.4);
    box(g, p.red, s * 42, 20, 0, 40, 2, 51);
  }
  box(g, p.blue, 0, 0, -4, 48, 25, 42);
  for (let i = 0; i < 10; i++) box(g, p.stone, 0, 0.1 + i * 0.16, 26 - i * 0.55, 46, 0.17, 2);
  box(g, p.stone, 0, 0, 19, 46, 1.7, 5);
  for (let i = -4; i <= 4; i++) {
    cylinder(g, p.stone, i * 5, 0, 22, 1, 1, 24);
    for (const y of [1.7, 23]) cylinder(g, p.stone, i * 5, y, 22, 1.4, 1.4, 0.8);
    box(g, p.steel, i * 5, 1.7, 17.1, 0.16, 22.3, 0.3);
  }
  for (const y of [6, 12, 18]) box(g, p.steel, 0, y, 17.1, 46, 0.22, 0.3);
  box(g, p.red, 0, 6.2, 19, 21, 0.6, 4);
  box(g, p.stone, 0, 24, 0, 53, 3, 53);
  box(g, p.red, 0, 27, 0, 55, 1.5, 55);
}

function science(g, p) {
  for (const side of [-1, 1]) {
    const ring = (r) => round(40, r).map(([x, z]) => [x * 1.35, z]);
    prism(g, p.glass, [[0, ring(29)], [18, ring(32)]], { x: side * 35, smooth: true, roof: p.steel });
    cylinder(g, p.steel, side * 35, 18, 0, 31, 34, 3, 40).scale.x = 1.35;
  }
  mesh(g, new THREE.SphereGeometry(21, 32, 16), p.steel, 25, 18, 0);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [theatre, 36.645881, 101.717026, 0, [[-3, -43, 42, 37, 31], [7, 43, 34, 34, 26], [0, 0, 36, 12, 18], [-45, 0, 9, 18, 3.8]]],
    [museum, 36.630325, 101.75399, 0.89, [[0, 0, 61, 25, 28]]],
    [science, 36.646979, 101.711723, 0.44, [[0, 0, 74, 29, 21], [25, 0, 19, 19, 39, 21]]]
  ], {
    glass: towerSkin({ glass: 0x497085, frame: 0xadbdc0, height: 6, slab: 0.07 }),
    steel: surface(0xd8d8cd, 0.38, { floodlit: 0.55 }), stone: surface(0xd7bb96, 0, { floodlit: 0.34 }),
    red: surface(0x983c2a), blue: surface(0x25475a, 0.35)
  });
}
