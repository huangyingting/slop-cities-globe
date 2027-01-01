import * as THREE from 'three/webgpu';
import { beam, cylinder, mesh } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function canton(g, p) {
  cylinder(g, p.core, 0, 0, 0, 7, 10, 447, 32);
  // Straight steel legs join two rotated ellipses. Their interpolation forms the narrow waist.
  const point = (i, t) => {
    const a = i * Math.PI / 12, b = a + 2.42;
    return [35 * Math.cos(a) * (1 - t) + 24 * Math.cos(b) * t, 450 * t, 26 * Math.sin(a) * (1 - t) + 18 * Math.sin(b) * t];
  };
  for (let i = 0; i < 24; i++) {
    beam(g, p.silver, point(i, 0), point(i, 1), 0.74);
    for (let j = 0; j <= 36; j++) {
      const a = point(i, j / 36);
      beam(g, p.lights[Math.floor(j / 9) % 4], a, point(i + 1, j / 36), 0.38);
      if (j < 36) beam(g, p.silver, a, point(i + 1, (j + 1) / 36), 0.23);
    }
  }
  for (const [y, r, h] of [[0, 22, 32], [78, 16, 18], [165, 11, 12], [345, 10, 15], [398, 13, 35], [440, 16, 10]])
    cylinder(g, p.core, 0, y, 0, r, r, h, 40);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    mesh(g, new THREE.SphereGeometry(1.8, 10, 8), p.silver, 18 * Math.cos(a), 453, 15 * Math.sin(a));
  }
  cylinder(g, p.silver, 0, 450, 0, 2, 5.5, 80);
  cylinder(g, p.lights[1], 0, 530, 0, 0.45, 2, 70);
}

function west(g, p) {
  const plan = (r) => round(30, (a) => r * (1 + Math.sin(3 * a) * 0.11));
  prism(g, p.glass, [[0, plan(31)], [142, plan(34)], [330, plan(29)], [440, plan(25)]], { smooth: true, roof: p.silver });
  for (let i = 0; i < 15; i++) for (let j = 0; j < 11; j++) {
    const at = (k, n) => {
      const a = k * Math.PI / 15, r = (n < 4 ? 31 + n * 0.9 : 34.6 - (n - 4) * 1.31) * (1 + Math.sin(3 * a) * 0.11);
      return [r * Math.cos(a), n * 40, r * Math.sin(a)];
    };
    for (const s of [-1, 1]) beam(g, p.silver, at(i * 2 + j % 2, j), at(i * 2 + j % 2 + s, j + 1), 0.33);
  }
}

function east(g, p) {
  for (const [y, top, w, d] of [[0, 272, 64, 63], [272, 355, 58, 62], [355, 455, 56, 54], [455, 530, 49, 52]]) {
    const plan = chamfered(w, d, 4);
    prism(g, p.glass, [[y, plan], [top, plan]], { roof: p.silver });
    for (const [x, z] of plan) cylinder(g, p.silver, x, y, z, 0.85, 0.85, top - y, 8);
  }
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [canton, 23.109018, 113.319145, 0, [[0, 0, 33, 25, 120], [0, 0, 20, 18, 452, 120], [0, 0, 5, 5, 600, 452]]],
    [west, 23.120252, 113.317856, 0, [[0, 0, 30, 30, 440]]],
    [east, 23.120201, 113.320562, 0, [[0, 0, 32, 31, 530]]]
  ], {
    silver: surface(0xc5d1d7, 0.48, { floodlit: 0.22, glow: 0xc4ddff }),
    core: surface(0x385466, 0.4, { roughness: 0.18 }),
    glass: towerSkin({ glass: 0x41657b, frame: 0xadbfc7, height: 4.3, crown: { from: 503, glow: 0xbbdfff } }),
    lights: [0x51beff, 0x9750ff, 0xff4394, 0xffac47].map((glow) => surface(0xc7ccd0, 0.2, { floodlit: 1.7, glow }))
  });
}
