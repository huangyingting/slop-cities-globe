import { box, cylinder } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, towerSkin } from '../../open-city/towers.js';

function baiyoke(g, p) {
  for (const [y, top, w] of [[0, 60, 68], [60, 180, 42], [180, 260, 36], [260, 285, 32]]) {
    const plan = chamfered(w, w, w * 0.19);
    prism(g, p.glass, [[y, plan], [top, plan]], { roof: p.white });
    for (const [x, z] of plan) box(g, p.white, x, y, z, 1.3, top - y, 1.3);
    box(g, p.white, 0, top - 2, 0, w + 1, 2, w + 1);
  }
  cylinder(g, p.white, 0, 285, 0, 19, 15, 5, 32);
  cylinder(g, p.blue, 0, 290, 0, 18, 19, 6, 32);
  cylinder(g, p.white, 0, 296, 0, 12, 19, 8, 32);
  for (let i = 0; i < 6; i++) cylinder(g, i % 2 ? p.red : p.white, 0, 304 + i * 4, 0, 0.45, 0.7, 4);
}

function shrine(g, p) {
  box(g, p.white, 0, 0, 0, 5, 0.55, 5);
  for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) cylinder(g, p.gold, x, 0.55, z, 0.12, 0.17, 3.2);
  cylinder(g, p.gold, 0, 0.55, 0, 0.42, 0.87, 1.8);
  for (let i = 0; i < 5; i++) cylinder(g, p.gold, 0, 3.7 + i * 0.5, 0, 2.4 - i * 0.5, 3.6 - i * 0.65, 0.5, 4).rotation.y = Math.PI / 4;
  cylinder(g, p.gold, 0, 6.2, 0, 0.02, 0.45, 2.2);
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [baiyoke, 13.754552, 100.540399, -0.21, [[0, 0, 34, 34, 60], [0, 0, 20, 20, 304, 60], [0, 0, 1, 1, 328, 304]]],
    [shrine, 13.74429, 100.54039, 0, [[0, 0, 2.5, 2.5, 8.4]]]
  ], {
    glass: towerSkin({ glass: 0x395365, frame: 0xd3d5d1, height: 3.4, slab: 0.42 }),
    white: surface(0xdeddd8, 0.12, { floodlit: 0.31 }), blue: surface(0x224665, 0.35, { floodlit: 1.1, glow: 0x6bbcff }),
    red: surface(0xb43d2b), gold: surface(0xf4bc46, 0.52, { floodlit: 1.1, glow: 0xffc247 })
  });
}
