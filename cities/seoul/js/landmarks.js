import * as THREE from 'three/webgpu';
import { beam, cylinder, mesh } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function lotte(g, p) {
  const sections = [[0, 42], [105, 40], [205, 37], [320, 32], [435, 24], [478, 20], [498, 18]];
  const point = (y, r, a) => {
    const radius = r * (1 - 0.085 * (1 - y / 555) * Math.cos(4 * a));
    return [radius * Math.cos(a), y, radius * Math.sin(a)];
  };
  prism(g, p.glass, sections.map(([y, r]) => [y, round(48, 1).map((_, i) => {
    const [x, , z] = point(y, r, i * Math.PI / 24);
    return [x, z];
  })]), { smooth: true, roof: p.steel });
  for (let i = 1; i < sections.length; i++) {
    const [y, r] = sections[i - 1], [top, next] = sections[i];
    for (let k = 0; k < 48; k++) {
      const a = k * Math.PI / 24;
      beam(g, p.steel, point(y, r, a), point(top, next, a), 0.19);
    }
    beam(g, p.seam, point(y, r + 0.2, 0), point(top, next + 0.2, 0), 1.4);
  }
  // Split lantern: the central seam opens out through a steel diagrid above the observation floors.
  for (const s of [-1, 1]) {
    const node = (i, j) => {
      const y = 435 + j * 12, gap = 0.05 + 0.36 * (j / 10) ** 3;
      const a = s * (gap + i / 10 * (Math.PI - 2 * gap)), r = 24.4 - 1.2 * j;
      return [r * Math.cos(a), y, r * Math.sin(a)];
    };
    for (let j = 0; j < 10; j++) for (let i = 0; i <= 10; i++) {
      if (i === 0 || i === 10) beam(g, p.light, node(i, j), node(i, j + 1), 0.76);
      if (i === 10) continue;
      beam(g, p.steel, node(i, j), node(i + 1, j + 1), 0.27);
      beam(g, p.steel, node(i + 1, j), node(i, j + 1), 0.27);
      beam(g, p.light, node(i, j + 1), node(i + 1, j + 1), 0.23);
    }
  }
}

function trade(g, p) {
  for (let i = 0; i < 6; i++) {
    const x = i * 3, plan = chamfered(59 - i * 6, 47, 6);
    prism(g, p.blue, [[i * 38, plan], [(i + 1) * 38, plan]], { x, roof: p.steel });
    const lip = chamfered(60 - i * 6, 48, 6), top = (i + 1) * 38;
    prism(g, p.steel, [[top - 1.2, lip], [top, lip]], { x, roof: p.steel });
    for (const [u, v] of plan) cylinder(g, p.steel, x + u, i * 38, v, 0.46, 0.46, 38, 8);
  }
}

function stadium(g, p) {
  const ellipse = (r) => round(80, r).map(([x, z]) => [x * 0.92, z]);
  prism(g, p.steel, [[0, ellipse(110)], [29, ellipse(132)]], { smooth: true });
  const track = (r) => Array.from({ length: 80 }, (_, i) => {
    const k = i % 40, side = i < 40 ? 1 : -1;
    if (k > 24) return [-side * r, side * 42.2 * (1 - (k - 24) / 8)];
    const a = k * Math.PI / 24;
    return [side * r * Math.cos(a), side * (42.2 + r * Math.sin(a))];
  });
  const apron = track(51);
  const rim = apron.map(([x, z]) => {
    const scale = 131 / Math.hypot(x / 0.92, z);
    return [x * scale, z * scale];
  });
  prism(g, p.seats, [[2, apron], [29, rim]]);
  prism(g, p.track, [[0, apron], [2, apron]], { roof: p.track });
  prism(g, p.grass, [[2, track(36.5)], [2.3, track(36.5)]], { roof: p.grass });
  for (let i = 0; i <= 8; i++) {
    const r = 36.5 + i * 1.22;
    prism(g, p.white, [[2.06, track(r)], [2.06, track(r + 0.15)]]);
  }
  const line = (a, b, c, d) => beam(g, p.white, [a, 2.42, b], [c, 2.42, d], 0.13);
  mesh(g, new THREE.RingGeometry(9, 9.25, 36).rotateX(-Math.PI / 2), p.white, 0, 2.43, 0);
  line(-34, 0, 34, 0);
  for (const s of [-1, 1]) {
    line(s * 34, -52.5, s * 34, 52.5);
    line(-34, s * 52.5, 34, s * 52.5);
    line(-20, s * 36, 20, s * 36);
    for (const x of [-20, 20]) line(x, s * 36, x, s * 52.5);
  }
  for (let i = 0; i < 64; i++) {
    const a = i * Math.PI / 32, c = Math.cos(a), s = Math.sin(a);
    beam(g, p.white, [102 * c, 0, 111 * s], [122 * c, 31, 133 * s], 0.95);
  }
  const canopy = new THREE.RingGeometry(94, 134, 80, 4).rotateX(-Math.PI / 2);
  const pos = canopy.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, 32 + 12 * (pos.getX(i) / 134) ** 2);
  canopy.computeVertexNormals();
  mesh(g, canopy, p.white).scale.x = 0.92;
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [lotte, 37.512541, 127.10266, -0.3, [[0, 0, 38, 38, 220], [0, 0, 28, 28, 430, 220], [0, 0, 18, 18, 555, 430]]],
    [trade, 37.510307, 127.06099, -0.33, [[0, 0, 29, 23, 228]]],
    [stadium, 37.515857, 127.07279, 0.27, [[0, 0, 98, 102, 29], [0, 0, 119, 130, 44, 29]]]
  ], {
    glass: towerSkin({ glass: 0x648296, frame: 0xced7dc, height: 4.4, mullion: 0.19, slab: 0.12 }),
    blue: towerSkin({ glass: 0x285670, frame: 0x99adbe, height: 4.1, seed: 3 }),
    steel: surface(0xb6c0c6, 0.44, { floodlit: 0.35 }), seam: surface(0x243c51, 0.39),
    light: Object.assign(surface(0xe8eaed, 0.45, { floodlit: 1.1, glow: 0xaacaff }), { side: THREE.DoubleSide }),
    white: Object.assign(surface(0xe6e4da, 0.1, { floodlit: 0.36 }), { side: THREE.DoubleSide }),
    seats: Object.assign(surface(0x6488a4), { side: THREE.DoubleSide }), grass: surface(0x568340), track: surface(0xab5c48)
  });
}
