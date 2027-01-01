import { beam, box, cylinder } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function kicc(g, p) {
  box(g, p.clay, 0, 0, -25, 79, 10, 53);
  cylinder(g, p.dark, 0, 0, 0, 11, 11, 93, 48);
  for (let y = 10; y < 93; y += 3.4) cylinder(g, p.clay, 0, y, 0, 11.8, 11.8, 1.35, 48);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    cylinder(g, p.clay, Math.sin(a) * 11, 0, Math.cos(a) * 11, 0.45, 0.45, 93, 6);
  }
  cylinder(g, p.clay, 0, 93, 0, 16, 11, 4, 48);
  cylinder(g, p.dark, 0, 97, 0, 16, 16, 5, 48);
  cylinder(g, p.stone, 0, 102, 0, 16.5, 16.5, 3, 48);
  cylinder(g, p.clay, -42, 0, 21, 17, 15, 12, 40);
  cylinder(g, p.copper, -42, 12, 21, 1.2, 18, 13, 40);
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    beam(g, p.clay, [-42 + 18 * Math.cos(a), 12, 21 + 18 * Math.sin(a)], [-42, 25, 21], 0.32);
  }
}

function times(g, p) {
  const plan = chamfered(38, 38, 5);
  prism(g, p.glass, [[0, plan], [130, plan]], { roof: p.stone });
  for (const x of [-17, 17]) for (const z of [-17, 17])
    box(g, p.stone, x, 0, z, 5, 135, 5);
  for (let y = 12; y < 130; y += 15) box(g, p.stone, 0, y, 0, 39, 1.1, 39);
  box(g, p.copper, 0, 130, 0, 27, 10, 27);
}

function britam(g, p) {
  const base = round(8, 22), crown = round(8, (a) => 13 + 3 * Math.cos(4 * a));
  prism(g, p.glass, [[0, base], [185, crown]], { roof: p.dark });
  base.forEach(([x, z], i) => beam(g, p.stone, [x, 0, z], [crown[i][0], 185, crown[i][1]], 0.46));
  for (const x of [-8, 0, 8]) beam(g, p.stone, [x, 185, 0], [x + 3, 200, 0], 0.45);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [kicc, -1.288727, 36.82305, 0, [[0, 0, 12, 12, 105], [0, -25, 39.5, 26.5, 10], [-42, 21, 16, 16, 25]]],
    [times, -1.290516, 36.8239, 0.52, [[0, 0, 19, 19, 140]]],
    [britam, -1.300017, 36.813216, 0.36, [[0, 0, 21, 21, 200]]]
  ], {
    glass: towerSkin({ glass: 0x345768, frame: 0x84a7ab, height: 3.8, crown: { from: 175, glow: 0x8ed3fc } }),
    clay: surface(0xb46d48, 0, { floodlit: 0.42, glow: 0xffab52 }),
    copper: surface(0x80503b, 0.3), stone: surface(0xd3c5aa, 0, { floodlit: 0.32 }),
    dark: surface(0x213036, 0.4, { roughness: 0.18, floodlit: 0.16 })
  });
}
