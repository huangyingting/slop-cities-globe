import * as THREE from 'three/webgpu';
import { beam, box, cylinder, mesh } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';

function cn(g, p) {
  cylinder(g, p.concrete, 0, 0, 0, 6, 11, 347, 36);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, x = Math.cos(a), z = Math.sin(a);
    beam(g, p.concrete, [x * 21, 0, z * 21], [x * 5, 335, z * 5], 4.3);
    beam(g, p.glass, [-x * 11, 0, -z * 11], [-x * 6, 335, -z * 6], 1.45);
  }
  for (const [y, h, base, top, mat] of [
    [330, 12, 10, 21, p.concrete], [342, 5, 21, 21, p.glass], [347, 3, 22, 22, p.red],
    [350, 9, 21, 21, p.glass], [359, 6, 21, 14, p.concrete], [365, 3, 15, 15, p.red],
    [368, 76, 7, 5, p.concrete], [444, 4, 5, 9, p.concrete], [448, 4, 9, 9, p.glass],
    [452, 5, 9, 4, p.red], [457, 43, 3.2, 2, p.white], [500, 53, 2, 0.4, p.red]
  ]) cylinder(g, mat, 0, y, 0, top, base, h, 48);
}

function dome(g, p) {
  cylinder(g, p.concrete, 0, 0, 0, 115, 111, 32, 64);
  cylinder(g, p.glass, 0, 32, 0, 114, 115, 9, 64);
  const roof = new THREE.SphereGeometry(1, 64, 20, 0, 2 * Math.PI, 0, Math.PI / 2);
  mesh(g, roof.scale(115, 45, 115), p.white, 0, 41, 0);
  for (const x of [-66, -22, 22, 66]) {
    const r = Math.sqrt(1 - (x / 115) ** 2);
    const arc = new THREE.TorusGeometry(115 * r, 1.35, 6, 40, Math.PI).scale(1, 45 / 115, 1);
    mesh(g, arc, p.concrete, x, 41, 0).rotation.y = Math.PI / 2;
  }
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    box(g, p.white, 114 * Math.sin(a), 0, 114 * Math.cos(a), 3.4, 42, 5).rotation.y = a;
  }
}

function cityHall(g, p) {
  box(g, p.concrete, 0, 0, 0, 110, 8, 88);
  cylinder(g, p.glass, 0, 8, 0, 22, 11, 11, 40);
  cylinder(g, p.white, 0, 19, 0, 6, 24, 6, 40);
  for (const s of [-1, 1]) {
    const h = s === 1 ? 99 : 79;
    for (let i = -9; i <= 9; i++) {
      const a = i * 0.1;
      for (const [r, mat, d] of [[40, p.concrete, 13], [33, p.glass, 1]]) {
        box(g, mat, s * r * Math.cos(a), 8, r * Math.sin(a), r * 0.11, h - 8, d).rotation.y = s * (Math.PI / 2 - a);
      }
      const turn = s * (Math.PI / 2 - a);
      box(g, p.white, s * 46.6 * Math.cos(a), 8, 46.6 * Math.sin(a), 0.48, h - 8, 0.7).rotation.y = turn;
      for (let y = 11; y < h; y += 3.75) {
        box(g, p.white, s * 32.4 * Math.cos(a), y, 32.4 * Math.sin(a), 3.3, 0.36, 0.42).rotation.y = turn;
      }
    }
  }
}

export function buildLandmarks(scene, config) {
  const stadium = Array.from({ length: 9 }, (_, i) => {
    const z = 25 * (i - 4);
    return [0, z, Math.sqrt(115 ** 2 - z ** 2), 12.5, 86];
  });
  return placeLandmarks(scene, config, [
    [cn, 43.642565, -79.38712, 0, [[0, 0, 21, 21, 90], [0, 0, 13, 13, 330, 90], [0, 0, 22, 22, 368, 330], [0, 0, 7, 7, 553, 368]]],
    [dome, 43.641647, -79.389235, 0, stadium],
    [cityHall, 43.653492, -79.383962, -0.28, [[0, 0, 55, 44, 8], [-35, 0, 12, 33, 79, 8], [35, 0, 12, 33, 99, 8], [0, 0, 22, 22, 25, 8]]]
  ], {
    concrete: surface(0xbab8af, 0, { floodlit: 0.26, glow: 0xc1d4ff }),
    red: surface(0xc62b38, 0.2, { floodlit: 1.4, glow: 0xff2136 }),
    glass: surface(0x274960, 0.5, { roughness: 0.18, floodlit: 0.18 }),
    white: surface(0xe6e9ed, 0.15, { floodlit: 0.3, glow: 0x799eff })
  });
}
