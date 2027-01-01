import * as THREE from 'three/webgpu';
import { beam, box, cylinder, mesh, tube } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function canton(g, p) {
  cylinder(g, p.core, 0, 0, 0, 7, 10, 447, 32);
  // Straight steel legs join two rotated ellipses. Their interpolation forms the narrow waist.
  const point = (i, t) => {
    const a = i * Math.PI / 12, b = a + 3 * Math.PI / 4;
    return [35 * Math.cos(a) * (1 - t) + 27 * Math.cos(b) * t, (456 + 6.7 * Math.sin(b)) * t, 26 * Math.sin(a) * (1 - t) + 20 * Math.sin(b) * t];
  };
  for (let i = 0; i < 24; i++) {
    beam(g, p.silver, point(i, 0), point(i, 1), 0.74);
    for (let j = 1; j <= 46; j++) {
      const a = point(i, j / 46);
      beam(g, p.lights[Math.floor((j - 1) / 12)], a, point(i + 1, j / 46), 0.38);
      beam(g, p.silver, a, point(i + 1, (j - 1) / 46), 0.23);
    }
  }
  for (const [y, r, h] of [[0, 22, 32], [78, 16, 18], [165, 11, 12], [345, 10, 15], [398, 13, 35], [440, 16, 10]])
    cylinder(g, p.core, 0, y, 0, r, r, h, 40);
  const deck = (r) => round(48, r).map(([x, z]) => [x, z * 0.74]);
  prism(g, p.glass, [[375, deck(16)], [423, deck(21)], [448, deck(24)]], { smooth: true, roof: p.silver });
  const track = (a) => [24 * Math.cos(a), 452 + 4 * Math.sin(a), 17 * Math.sin(a)];
  tube(g, p.silver, Array.from({ length: 65 }, (_, i) => track(i * Math.PI / 32)), 0.54, 80);
  for (let i = 0; i < 16; i++) {
    const [x, y, z] = track(i * Math.PI / 8);
    mesh(g, new THREE.SphereGeometry(1.85, 12, 8), p.core, x, y + 2, z);
    cylinder(g, p.lights[0], x, y + 1.9, z, 1.9, 1.9, 0.24);
  }
  for (let y = 466; y < 530; y += 8) cylinder(g, p.silver, 0, y, 0, 5, 5, 1);
  cylinder(g, p.silver, 0, 450, 0, 2, 5.5, 80);
  cylinder(g, p.lights[1], 0, 530, 0, 0.45, 2, 70);
}

function opera(g, p) {
  // The two river stones share a plinth but have different faceted envelopes.
  const plaza = [[-99, -36], [-60, -76], [72, -64], [103, -22], [88, 43], [-13, 77], [-90, 52]];
  prism(g, p.paving, [[-0.3, plaza], [0.12, plaza]], { roof: p.paving });
  for (let i = 0; i < 5; i++) {
    const x = 12 + i * 2;
    beam(g, p.granite, [x, 0.14, 2], [x + i * 9, 0.14, 67 - i * 4], 0.09);
  }
  for (const [x, z, w, d, h] of [[-34, -3, 61, 67, 43], [57, -9, 38, 43, 28]]) {
    const plan = [[-1, -0.35], [-0.82, -0.89], [-0.23, -1], [0.67, -0.81], [1, -0.33], [0.75, 0.48], [0.3, 1], [-0.57, 0.78], [-0.94, 0.28]];
    const base = plan.map(([u, v]) => [u * w * 0.83, v * d * 0.84]);
    const edge = plan.map(([u, v]) => [u * w, v * d]);
    const cap = plan.map(([u, v]) => [(u * 0.42 - 0.17) * w, (v * 0.48 - 0.16) * d]);
    prism(g, p.glass, [[0, base], [h * 0.48, edge]], { x, z });
    prism(g, x < 0 ? p.granite : p.silver, [[h * 0.48, edge], [h, cap]], { x, z, roof: p.granite });
    for (const [i, [u, v]] of edge.entries()) {
      const a = [x + u, h * 0.48, z + v];
      for (const j of [i, (i + 1) % edge.length]) {
        beam(g, p.silver, a, [x + base[j][0], 0, z + base[j][1]], 0.44);
        beam(g, p.silver, a, [x + cap[j][0], h, z + cap[j][1]], 0.25);
      }
    }
  }
}

function museum(g, p) {
  box(g, p.paving, 0, -0.2, 0, 114, 0.28, 115);
  box(g, p.glass, 0, 0, 0, 74, 12, 75);
  box(g, p.granite, 0, 12, 0, 106, 31, 107);
  const openings = [[-44, 17, 12, 6], [-36, 23, 8, 12], [-25, 30, 14, 5], [-17, 15, 16, 8],
    [-5, 20, 8, 9], [4, 33, 12, 6], [13, 24, 6, 15], [24, 20, 16, 8], [37, 15, 10, 10], [43, 31, 12, 6]];
  for (const s of [-1, 1]) for (const [u, y, w, h] of openings) {
    box(g, p.core, s * u, y, s * 53.6, w, h, 0.6);
    box(g, p.red, s * u, y, s * 54, w, 0.8, 1);
    box(g, p.red, s * (u - w / 2 + 0.4), y, s * 54, 0.8, h, 1);
    box(g, p.core, s * 53.1, y, -s * u, 0.6, h, w);
    box(g, p.red, s * 53.5, y, -s * u, 1, 0.8, w);
    box(g, p.red, s * 53.5, y, -s * (u - w / 2 + 0.4), 1, h, 0.8);
  }
  for (const s of [-1, 1]) for (const u of [-33, -11, 11, 33]) {
    box(g, p.granite, u, 0, s * 38, 1.1, 12, 1.1);
    box(g, p.granite, s * 38, 0, u, 1.1, 12, 1.1);
  }
  box(g, p.core, 0, 43, 0, 42, 0.5, 37);
  for (let i = -4; i <= 4; i++) box(g, p.silver, i * 4.6, 43.5, 0, 0.36, 0.34, 37);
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
    [east, 23.120201, 113.320562, 0, [[0, 0, 32, 31, 530]]],
    [opera, 23.117781, 113.317111, 0, [[-34, -3, 49, 54, 43], [57, -9, 31, 35, 28]]],
    [museum, 23.117415, 113.321423, 0, [[0, 0, 37, 37, 12], [0, 0, 53, 54, 43, 12]]]
  ], {
    silver: surface(0xc5d1d7, 0.48, { floodlit: 0.22, glow: 0xc4ddff }),
    paving: surface(0xb3afa6, 0, { grain: 0.28 }),
    core: surface(0x193143, 0.4, { roughness: 0.18 }),
    granite: surface(0x686c70, 0.28, { floodlit: 0.22 }), red: surface(0xad281c, 0.2, { floodlit: 0.8, glow: 0xff3914 }),
    glass: towerSkin({ glass: 0x41657b, frame: 0xadbfc7, height: 4.3, crown: { from: 503, glow: 0xbbdfff } }),
    lights: [0x51beff, 0x9750ff, 0xff4394, 0xffac47].map((glow) => surface(0xc7ccd0, 0.2, { floodlit: 1.7, glow }))
  });
}
