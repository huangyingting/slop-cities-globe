import { beam, box, cylinder } from '../../open-city/modelling.js';
import { facing, placeLandmarks, surface } from '../../open-city/landmarks.js';

function skyTower(g, p) {
  cylinder(g, p.stone, 0, 0, 0, 6, 8, 183);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    beam(g, p.stone, [14 * c, 0, 14 * s], [6 * c, 82, 6 * s], 1.25);
  }
  for (const [y, h, base, top, mat] of [
    [159, 13, 7, 11, p.stone], [172, 10, 11, 12, p.glass], [182, 5, 12, 15, p.stone],
    [187, 7, 15, 17, p.glass], [194, 2, 19, 19, p.light], [196, 6, 16, 8, p.glass],
    [202, 22, 6, 6, p.stone], [224, 12, 8, 6, p.glass], [236, 6, 11, 4, p.light],
    [242, 48, 3, 2, p.steel], [290, 20, 1.6, 1, p.stone], [310, 18, 0.7, 0.35, p.light]
  ]) cylinder(g, mat, 0, y, 0, top, base, h, 40);
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, c = Math.cos(a), s = Math.sin(a);
    beam(g, p.steel, [15 * c, 187, 15 * s], [17 * c, 194, 17 * s], 0.13);
    beam(g, p.steel, [16 * c, 196, 16 * s], [8 * c, 202, 8 * s], 0.15);
    if (i % 2 === 0) beam(g, p.stone, [7 * c, 159, 7 * s], [12 * c, 182, 12 * s], 0.35);
  }
}

function ferryBuilding(g, p) {
  box(g, p.sand, 0, 0, 0, 61, 15, 26);
  box(g, p.tile, 0, 15, 0, 62, 2, 27);
  for (const s of [-1, 1]) {
    for (let i = -7; i <= 7; i++) for (const y of [1, 7, 11])
      box(g, p.glass, i * 4, y, s * 13, 2.25, y === 1 ? 4.7 : 2.7, 0.5);
    box(g, p.sand, 0, 0, 9 * s, 10, 27, 10);
    cylinder(g, p.light, 0, 21, 14.1 * s, 2, 2, 0.4).rotation.x = Math.PI / 2;
    for (const [x, y] of [[-0.98, 21.86], [1.33, 22]]) beam(g, p.steel, [0, 21.2, 14.4 * s], [x, y, 14.4 * s], 0.1);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      box(g, p.steel, 1.72 * Math.sin(a), 21.04 + 1.72 * Math.cos(a), 14.35 * s, 0.14, 0.3, 0.12).rotation.z = -a;
    }
    cylinder(g, p.tile, 0, 27, 9 * s, 1, 8, 8, 4).rotation.y = Math.PI / 4;
  }
}

function museum(g, p) {
  box(g, p.stone, 0, 0, 0, 84, 14, 105);
  box(g, p.stone, 0, 14, 0, 87, 2, 107);
  cylinder(g, p.glass, 0, 16, -26, 24, 27, 5, 40);
  for (let i = -5; i <= 5; i++) cylinder(g, p.stone, i * 4, 0, 58, 1.1, 1.35, 17);
  box(g, p.stone, 0, 17, 53, 47, 3, 17);
  for (const s of [-1, 1]) for (let i = -9; i <= 9; i++)
    box(g, p.glass, s * 42, 5, i * 5, 0.4, 6, 2);
}

// The road graph carries the deck; leave the traffic lanes open below the cross-bracing.
function truss(g, p) {
  const height = (z) => 13 + 46 * Math.exp(-((z / 122) ** 2));
  for (let z = -288; z <= 288; z += 18) {
    const h = height(z);
    beam(g, p.steel, [-9, h, z], [9, h, z], 0.55);
    for (const x of [-9, 9]) {
      beam(g, p.steel, [x, 0, z], [x, h, z], 0.52);
      if (z === 288) continue;
      beam(g, p.steel, [x, h, z], [x, height(z + 18), z + 18], 0.85);
      beam(g, p.steel, [x, h, z], [-x, height(z + 18), z + 18], 0.32);
      beam(g, p.steel, [x, z < 0 ? h : 0, z], [x, z < 0 ? 0 : height(z + 18), z + 18], 0.45);
    }
  }
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [skyTower, -36.84846, 174.76218, 0, [[0, 0, 14, 14, 82], [0, 0, 7, 7, 172, 82], [0, 0, 18, 18, 202, 172], [0, 0, 7, 7, 328, 202]]],
    [ferryBuilding, -36.842996, 174.766885, 0.19, [[0, 0, 31, 14, 17], [0, 0, 5, 14, 35, 17]]],
    [museum, -36.86075, 174.77781, Math.PI, [[0, 0, 42, 53, 21], [0, 57, 23, 5, 20]]],
    [truss, -36.8291785, 174.7466147, facing(-36.8240285, 174.7499916), [[0, 0, 10, 100, 59, 10], [0, 0, 10, 288, 35, 10]]]
  ], {
    stone: surface(0xd1cec6, 0, { floodlit: 0.4, glow: 0xd4dcff }),
    sand: surface(0xd9a364, 0, { floodlit: 0.52, glow: 0xffba77 }),
    light: surface(0xecece4, 0.15, { floodlit: 1.4, glow: 0x75cdff }),
    glass: surface(0x28465c, 0.58, { roughness: 0.16, floodlit: 0.2 }),
    steel: surface(0x69777f, 0.35), tile: surface(0x994531)
  });
}
