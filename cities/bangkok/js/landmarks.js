import { beam, box, cylinder, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, towerSkin } from '../../open-city/towers.js';

function baiyoke(g, p) {
  for (const [y, top, w] of [[0, 60, 68], [60, 180, 42], [180, 260, 36], [260, 285, 32]]) {
    const plan = chamfered(w, w, w * 0.19);
    prism(g, p.glass, [[y, plan], [top, plan]], { roof: p.white });
    for (const [x, z] of plan) box(g, p.white, x, y, z, 1.3, top - y, 1.3);
    const cornice = chamfered(w + 1, w + 1, w * 0.19);
    prism(g, p.white, [[top - 2, cornice], [top, cornice]], { roof: p.white });
  }
  for (const s of [-1, 1]) for (const x of [-1, 1]) {
    box(g, p.white, x * 13, 60, s * 19, 4, 60, 7);
    box(g, p.white, x * 10, 60, s * 19, 3, 120, 5);
  }
  cylinder(g, p.blue, 0, 263, 0, 19, 19, 7, 48);
  cylinder(g, p.white, 0, 270, 0, 17, 20, 3, 48);
  cylinder(g, p.white, 0, 285, 0, 17, 16, 5, 48);
  cylinder(g, p.blue, 0, 290, 0, 13, 13, 5, 48);
  cylinder(g, p.white, 0, 295, 0, 9, 13, 9, 48);
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    cylinder(g, p.white, Math.cos(a) * 16.5, 290, Math.sin(a) * 16.5, 0.12, 0.12, 2.6, 6);
  }
  tube(g, p.white, Array.from({ length: 41 }, (_, i) => [16.5 * Math.cos(i * Math.PI / 20), 292.6, 16.5 * Math.sin(i * Math.PI / 20)]), 0.14, 50);
  for (let i = 0; i < 6; i++) cylinder(g, i % 2 ? p.red : p.white, 0, 304 + i * 4, 0, 0.45, 0.7, 4);
}

function asok(g, p) {
  // Side platforms flank the two through tracks; keep the road beneath the viaduct open.
  for (const s of [-1, 1]) {
    box(g, p.white, s * 6.7, 5.55, 0, 5.2, 1.45, 145);
    box(g, p.gold, s * 4.4, 7, 0, 0.44, 0.05, 144);
    box(g, p.blue, s * 9.2, 7, 0, 0.25, 1, 145);
    box(g, p.red, s * 9.2, 8, 0, 0.29, 0.2, 145);
    for (let z = -65; z <= 65; z += 5) {
      box(g, p.blue, s * 4.7, 7, z, 0.16, 1.55, 1.7);
      box(g, p.white, s * 4.7, 8.55, z, 0.2, 0.14, 1.85);
    }
    for (const z of [-45, 0, 45]) {
      for (const dz of [-2, 2]) cylinder(g, p.white, s * 6.6, 10.8, z + dz, 0.05, 0.05, 2.3, 6);
      box(g, p.blue, s * 6.6, 9.9, z, 0.2, 1, 5);
      box(g, p.red, s * 6.6, 9.9, z, 0.24, 0.14, 5);
    }
    for (let z = -70; z <= 70; z += 10) {
      cylinder(g, p.white, s * 8.4, 7, z, 0.2, 0.28, 5.3, 8);
      beam(g, p.white, [s * 8.4, 10, z], [s * 4.8, 13.3, z], 0.17);
      box(g, p.blue, s * 7.5, 7, z, 0.6, 0.48, 3.2);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) / 6;
      box(g, i === 5 ? p.blue : p.white, s * a * 10, 14 - 2.5 * a * a, 0, 1.92, 0.34, 148).rotation.z = -s * Math.atan(0.5 * a);
    }
  }
}

function shrine(g, p) {
  box(g, p.white, 0, 0, 0, 5, 0.55, 5);
  for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) {
    cylinder(g, p.gold, x, 0.55, z, 0.12, 0.17, 3.2);
    for (const y of [0.55, 0.86, 3.38, 3.58]) cylinder(g, p.gold, x, y, z, 0.23, 0.23, 0.13);
    cylinder(g, p.white, x, 0.55, z, 0.33, 0.42, 0.28);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      cylinder(g, i % 3 ? p.marigold : p.red, x + 0.28 * Math.cos(a), 0.83, z + 0.28 * Math.sin(a), 0.09, 0.07, 0.12, 7);
    }
  }
  cylinder(g, p.gold, 0, 0.55, 0, 0.68, 0.87, 0.65);
  cylinder(g, p.gold, 0, 1.2, 0, 0.36, 0.53, 1.06);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    cylinder(g, p.gold, 0.2 * Math.sin(a), 2.26, 0.2 * Math.cos(a), 0.19, 0.15, 0.35);
    for (const s of [-1, 1]) {
      const angle = a + s * 0.39;
      beam(g, p.gold, [0, 1.99, 0], [0.85 * Math.sin(angle), 2 + s * 0.27, 0.85 * Math.cos(angle)], 0.075);
    }
  }
  cylinder(g, p.gold, 0, 2.61, 0, 0.02, 0.38, 0.51);
  for (let i = 0; i < 5; i++) {
    const r = 3.6 - i * 0.65;
    cylinder(g, p.gold, 0, 3.7 + i * 0.5, 0, r - 0.65, r, 0.5, 4).rotation.y = Math.PI / 4;
    cylinder(g, p.red, 0, 3.7 + i * 0.5, 0, r, r, 0.09, 4).rotation.y = Math.PI / 4;
  }
  for (let i = 0; i < 9; i++) cylinder(g, p.gold, 0, 6.2 + i * 0.19, 0, 0.36 - i * 0.04, 0.46 - i * 0.045, 0.19);
  cylinder(g, p.gold, 0, 7.91, 0, 0.01, 0.08, 0.49);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [asok, 13.737033, 100.560376, 0.938, [[0, 0, 10, 74, 14.5, 5.55]]],
    [baiyoke, 13.754552, 100.540399, -0.21, [[0, 0, 34, 34, 60], [0, 0, 20, 20, 304, 60], [0, 0, 1, 1, 328, 304]]],
    [shrine, 13.74429, 100.54039, 0, [[0, 0, 2.5, 2.5, 8.4]]]
  ], {
    glass: towerSkin({ glass: 0x395365, frame: 0xd3d5d1, height: 3.4, slab: 0.42 }),
    white: surface(0xdeddd8, 0.12, { floodlit: 0.31 }), blue: surface(0x224665, 0.35, { floodlit: 1.1, glow: 0x6bbcff }),
    red: surface(0xb43d2b), marigold: surface(0xff8400), gold: surface(0xf4bc46, 0.52, { floodlit: 1.1, glow: 0xffc247 })
  });
}
