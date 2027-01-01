import * as THREE from 'three/webgpu';
import { box, cylinder, mesh, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { prism, round, towerSkin } from '../../open-city/towers.js';

function theatre(g, p) {
  const shell = (r) => round(64, r).map(([x, z]) => [x, z * 1.73]);
  prism(g, p.glass, [[0, shell(37)], [23, shell(43)]], { smooth: true, roof: p.steel });
  for (let i = 0; i < 7; i++) {
    const rim = shell(44 - i * 0.95);
    tube(g, p.steel, [...rim, rim[0]].map(([x, z]) => [x, 16 + 2 * i + 6 * Math.sin(z / 24) - Math.abs(z) * 0.09, z]), 1.25, 80);
  }
  box(g, p.steel, 0, 23, -19, 36, 9, 43);
  for (let i = 0; i < 8; i++) box(g, p.stone, 0, i * 0.24, 68 - i, 45, 0.24, 21 - i);
}

function museum(g, p) {
  for (const s of [-1, 1]) {
    box(g, p.stone, s * 42, 0, 0, 38, 20, 49);
    for (let i = -3; i <= 3; i++) box(g, p.blue, s * 42 + i * 4, 3, 24.5, 2, 14, 0.4);
    box(g, p.red, s * 42, 20, 0, 40, 2, 51);
  }
  box(g, p.blue, 0, 0, -4, 48, 25, 42);
  for (let i = -4; i <= 4; i++) cylinder(g, p.stone, i * 5, 0, 22, 1, 1, 24);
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
    [theatre, 36.645881, 101.717026, 0, [[0, 0, 36, 65, 32]]],
    [museum, 36.630325, 101.75399, 0.89, [[0, 0, 61, 25, 28]]],
    [science, 36.646979, 101.711723, 0.44, [[0, 0, 74, 29, 21], [25, 0, 19, 19, 39, 21]]]
  ], {
    glass: towerSkin({ glass: 0x497085, frame: 0xadbdc0, height: 6, slab: 0.07 }),
    steel: surface(0xd8d8cd, 0.38, { floodlit: 0.55 }), stone: surface(0xd7bb96, 0, { floodlit: 0.34 }),
    red: surface(0x983c2a), blue: surface(0x25475a, 0.35)
  });
}
