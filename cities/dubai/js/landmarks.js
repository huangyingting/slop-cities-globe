import * as THREE from 'three/webgpu';
import { beam, box, cylinder, mesh } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { prism, round, towerSkin } from '../../open-city/towers.js';

function burj(g, p) {
  // The three wings step back in turn around the central shaft.
  const levels = [0, 67, 106, 145, 187, 227, 268, 310, 351, 394, 435, 477, 519, 560, 596, 625];
  for (let i = 0; i < levels.length - 1; i++) {
    const y = levels[i], top = levels[i + 1], r = 20 - i * 0.85;
    const plan = round(30, r);
    prism(g, p.glass, [[y, plan], [top, plan]], { smooth: true, roof: p.silver });
    for (let j = 0; j < 3; j++) {
      const a = j * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a);
      const reach = 64 - 10.8 * Math.floor((i + j) / 3), w = r * 0.68;
      const wing = [[0, -w], ...Array.from({ length: 13 }, (_, k) => {
        const t = Math.PI * (k / 12 - 0.5);
        return [reach - w + Math.cos(t) * w, Math.sin(t) * w];
      }), [0, w]].map(([x, z]) => [x * c - z * s, x * s + z * c]);
      prism(g, p.glass, [[y, wing], [top, wing]], { roof: p.silver });
      for (const side of [-1, 1]) {
        const d = reach - w;
        cylinder(g, p.silver, d * c - side * w * s, y, d * s + side * w * c, 0.48, 0.48, top - y, 8);
      }
    }
  }
  for (const [y, h, r] of [[625, 45, 7], [670, 42, 5], [712, 42, 3], [754, 74, 1.5]])
    cylinder(g, p.silver, 0, y, 0, r * 0.58, r, h);
}

function museum(g, p) {
  cylinder(g, p.grass, 0, 0, 0, 38, 56, 12, 48);
  const shell = new THREE.TorusGeometry(22, 11, 24, 80);
  const pos = shell.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), r = Math.hypot(x, y);
    pos.setXYZ(i, x * 1.62 + (33 - r) * 0.36, y + (33 - r) * 0.25, pos.getZ(i) * 2);
  }
  shell.computeVertexNormals();
  mesh(g, shell, p.silver, 0, 44, 0);
  for (let i = 0; i < 36; i++) {
    const a = 2 * Math.PI * i / 36;
    const points = Array.from({ length: 17 }, (_, j) => {
      const t = j * Math.PI / 8, r = 22 + 11.1 * Math.cos(t), u = a + 0.06 * Math.sin(3 * t + i);
      return new THREE.Vector3(r * Math.cos(u) * 1.62 + (33 - r) * 0.36, 44 + r * Math.sin(u) + (33 - r) * 0.25, 22.2 * Math.sin(t));
    });
    mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, 0.42, 5), p.dark);
  }
}

function frame(g, p) {
  box(g, p.gold, 0, 0, 0, 84, 10, 15);
  box(g, p.gold, 0, 140, 0, 84, 10, 15);
  for (const z of [-7.55, 7.55]) {
    box(g, p.dark, 0, 142, z, 72, 5, 0.2);
    for (let x = -36; x <= 36; x += 3) box(g, p.gold, x, 142, z, 0.25, 5, 0.4);
  }
  for (const s of [-1, 1]) {
    box(g, p.gold, s * 36.5, 10, 0, 11, 130, 15);
    for (const z of [-7.55, 7.55]) {
      box(g, p.dark, s * 36.5, 11, z, 7, 128, 0.2);
      for (let y = 11; y < 139; y += 8) for (const k of [-1, 1])
        beam(g, p.gold, [s * 36.5 + k * 3.5, y, z], [s * 36.5 - k * 3.5, y + 8, z], 0.38);
    }
  }
}

export function buildLandmarks(scene, config) {
  const wings = Array.from({ length: 3 }, (_, i) => {
    const a = i * 2 * Math.PI / 3;
    return [36 * Math.cos(a), 36 * Math.sin(a), i ? 22 : 28, i ? 30 : 14, 310];
  });
  return placeLandmarks(scene, config, [
    [burj, 25.19722, 55.274155, 0.23, [...wings, [0, 0, 20, 20, 520], [0, 0, 10, 10, 670, 520], [0, 0, 4, 4, 828, 670]]],
    [museum, 25.219106, 55.2818, 0.9, [[0, 0, 48, 43, 12], [0, 0, 52, 22, 77, 12]]],
    [frame, 25.235456, 55.300367, -0.38, [[0, 0, 42, 7.5, 10], [-36.5, 0, 5.5, 7.5, 150], [36.5, 0, 5.5, 7.5, 150], [0, 0, 42, 7.5, 150, 140]]]
  ], {
    glass: towerSkin({ glass: 0x62879c, frame: 0xc9d6da, height: 3.9, slab: 0.32, crown: { from: 595, glow: 0xd5eeff } }),
    silver: surface(0xd4dde1, 0.55, { roughness: 0.24, floodlit: 0.38, glow: 0xc6deff }),
    gold: surface(0xe3aa45, 0.5, { floodlit: 0.85, glow: 0xffb937 }),
    grass: surface(0x567441), dark: surface(0x203745, 0.4, { floodlit: 0.25 })
  });
}
