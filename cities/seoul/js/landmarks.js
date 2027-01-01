import * as THREE from 'three/webgpu';
import { beam, cylinder, mesh } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function lotte(g, p) {
  const sections = [[0, 41], [145, 35], [300, 28], [430, 21], [498, 17], [520, 15]];
  const plan = (r) => round(40, (a) => r * (1 - 0.075 * Math.cos(4 * a)));
  prism(g, p.glass, sections.map(([y, r]) => [y, plan(r)]), { smooth: true, roof: p.steel });
  for (let i = 1; i < sections.length; i++) {
    const [y, r] = sections[i - 1], [top, next] = sections[i];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, point = (h, radius) => [1.08 * radius * Math.cos(a), h, 1.08 * radius * Math.sin(a)];
      beam(g, p.steel, point(y, r), point(top, next), 0.75);
    }
  }
  for (const s of [-1, 1]) {
    const crown = new THREE.CylinderGeometry(11, 15, 35, 24, 1, true, s * Math.PI / 2 - 1.35, 2.7);
    mesh(g, crown, p.light, 0, 537.5, 0);
  }
}

function trade(g, p) {
  for (let i = 0; i < 6; i++) {
    const x = i * 3, plan = chamfered(59 - i * 6, 47, 6);
    prism(g, p.blue, [[i * 38, plan], [(i + 1) * 38, plan]], { x, roof: p.steel });
    for (const [u, v] of plan) cylinder(g, p.steel, x + u, i * 38, v, 0.46, 0.46, 38, 8);
  }
}

function stadium(g, p) {
  const ellipse = (r) => round(80, r).map(([x, z]) => [x * 0.92, z]);
  prism(g, p.steel, [[0, ellipse(110)], [29, ellipse(132)]], { smooth: true });
  prism(g, p.seats, [[2, ellipse(72).reverse()], [29, ellipse(131).reverse()]], { smooth: true });
  cylinder(g, p.track, 0, 0, 0, 73, 73, 2, 64).scale.x = 0.92;
  cylinder(g, p.grass, 0, 2, 0, 59, 59, 0.3, 64).scale.x = 0.72;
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
    glass: towerSkin({ glass: 0x748d9e, frame: 0xced7dc, height: 4.4, mullion: 0.19 }),
    blue: towerSkin({ glass: 0x285670, frame: 0x99adbe, height: 4.1, seed: 3 }),
    steel: surface(0xb6c0c6, 0.44, { floodlit: 0.35 }),
    light: Object.assign(surface(0xe8eaed, 0.45, { floodlit: 1.1, glow: 0xaacaff }), { side: THREE.DoubleSide }),
    white: Object.assign(surface(0xe6e4da, 0.1, { floodlit: 0.36 }), { side: THREE.DoubleSide }),
    seats: Object.assign(surface(0x6488a4), { side: THREE.DoubleSide }), grass: surface(0x568340), track: surface(0xab5c48)
  });
}
