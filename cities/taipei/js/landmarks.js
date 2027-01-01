import * as THREE from 'three/webgpu';
import { beam, box, cylinder, mesh, tube } from '../../open-city/modelling.js';
import { facing, placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, towerSkin } from '../../open-city/towers.js';

function taipei101(g, p) {
  const plan = (w) => chamfered(w, w, w * 0.09);
  prism(g, p.jade, [[0, plan(76)], [95, plan(49)]], { roof: p.trim });
  for (let i = 0; i < 8; i++) {
    const y = 95 + 40 * i;
    prism(g, p.jade, [[y, plan(48)], [y + 38, plan(59)]]);
    prism(g, p.trim, [[y + 38, plan(60)], [y + 40, plan(60)]], { roof: p.trim });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      beam(g, p.trim, [x * 21, y, z * 21], [x * 27, y + 40, z * 27], 1.3);
      tube(g, p.trim, [[x * 26, y + 36, z * 26], [x * 29, y + 39, z * 29], [x * 30, y + 43, z * 30]], 0.9, 6);
    }
  }
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Group();
    face.rotation.y = i * Math.PI / 2;
    g.add(face);
    mesh(face, new THREE.TorusGeometry(6, 0.85, 8, 40), p.gold, 0, 90, 26.5);
    for (const s of [-1, 1]) {
      box(face, p.gold, s * 2, 88, 26.5, 0.6, 4, 0.6);
      box(face, p.gold, 0, 89.7 + s * 2, 26.5, 4.6, 0.6, 0.6);
    }
  }
  prism(g, p.jade, [[415, plan(29)], [445, plan(24)]], { roof: p.trim });
  for (let y = 445; y < 469; y += 6) cylinder(g, p.trim, 0, y, 0, 9, 7, 6, 8);
  cylinder(g, p.gold, 0, 469, 0, 0.5, 3, 39);
}

function hall(g, p) {
  for (let i = 0; i < 7; i++) box(g, p.marble, 0, 2 * i, 0, 105 - 7 * i, 2, 105 - 7 * i);
  for (let i = 0; i < 89; i++) box(g, p.marble, 0, i * 14 / 89, 62 - i * 0.34, 32, 0.17, 0.68);
  for (const x of [-16, -2, 2, 16]) beam(g, p.marble, [x, 0.9, 62], [x, 14.9, 32], 0.45);
  box(g, p.marble, 0, 14, 0, 50, 25, 50);
  box(g, p.door, 0, 14, 25.1, 13, 18, 0.5);
  for (const x of [-21, -15, -9, 9, 15, 21]) cylinder(g, p.marble, x, 14, 26, 1.1, 1.3, 25);
  const ring = (r) => Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * Math.PI / 4;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  for (const [y, h, r, top] of [[39, 8, 38, 22], [50, 17, 29, 2]]) {
    const middle = (r + top) / 2;
    prism(g, p.tile, [[y, ring(r)], [y + h * 0.32, ring(middle)], [y + h, ring(top)]], { roof: p.tile });
    for (const [x, z] of ring(1)) {
      tube(g, p.tile, [[x * (r + 1), y + 1.8, z * (r + 1)], [x * (r - 2), y + 0.9, z * (r - 2)],
        [x * middle, y + h * 0.32 + 0.5, z * middle], [x * top, y + h, z * top]], 0.55, 10);
    }
  }
  cylinder(g, p.marble, 0, 47, 0, 22, 22, 3, 8).rotation.y = Math.PI / 8;
  cylinder(g, p.gold, 0, 67, 0, 0.4, 2, 3);
}

const piers = [-38, -25, -11, 11, 25, 38];
function gate(g, p) {
  for (const x of piers) box(g, p.marble, x, 0, 0, 3, Math.abs(x) === 11 ? 17 : 16, 5);
  for (const x of [-32, -18, 0, 18, 32]) {
    const y = x ? 12 : 17, w = x ? 16 : 27;
    box(g, p.marble, x, y, 0, w, 4, 5);
    for (let i = 0; i < 4; i++) box(g, p.tile, x, y + 4 + i, 0, w + 3 - i * 2, 1, 10 - 2 * i);
  }
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [taipei101, 25.033668, 121.56481, 0.22, [[0, 0, 38, 38, 95], [0, 0, 29, 29, 415, 95], [0, 0, 14, 14, 508, 415]]],
    [hall, 25.034637, 121.52182, facing(25.036653, 121.517717), [[0, 0, 52.5, 52.5, 14], [0, 57, 16, 5.5, 5], [0, 0, 26, 26, 70, 14]]],
    [gate, 25.036653, 121.517717, facing(25.034637, 121.52182), [...piers.map((x) => [x, 0, 1.5, 2.5, 16]), [0, 0, 41, 5, 25, 12]]]
  ], {
    jade: towerSkin({ glass: 0x267876, frame: 0x67a59d, height: 4.5, crown: { from: 415, glow: 0x6fffe2 } }),
    trim: surface(0x639b93, 0.45, { floodlit: 0.48, glow: 0x66ebcc }),
    gold: surface(0xe5ae40, 0.5, { floodlit: 0.9, glow: 0xffbf50 }),
    marble: surface(0xebe8dc, 0, { floodlit: 0.55 }), tile: surface(0x183e78, 0.2, { floodlit: 0.24, glow: 0x668bff }),
    door: surface(0x422724)
  });
}
