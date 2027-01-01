import { beam, box, cylinder } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function pingAn(g, p) {
  const levels = [[0, 76], [380, 55], [535, 43], [563, 31], [599, 3]];
  const sections = levels.map(([y, w]) => [y, chamfered(w, w, w * 0.16)]);
  prism(g, p.glass, sections);
  for (let i = 1; i < sections.length; i++) {
    const [y, lower] = sections[i - 1], [top, upper] = sections[i];
    lower.forEach(([x, z], k) => beam(g, p.silver, [x, y, z], [upper[k][0], top, upper[k][1]], i < 3 ? 1.6 : 0.8));
  }
  for (const y of [90, 180, 270, 360, 448, 530]) {
    const w = y < 380 ? 77 - y * 21 / 380 : 56 - (y - 380) * 12 / 155;
    prism(g, p.silver, [[y, chamfered(w, w, w * 0.16)], [y + 2, chamfered(w, w, w * 0.16)]]);
  }
}

function bamboo(g, p) {
  const sections = [[0, 33], [65, 36], [185, 33], [285, 26], [345, 17], [382, 7], [392, 1]]
    .map(([y, r]) => [y, round(56, r)]);
  prism(g, p.blue, sections, { smooth: true });
  for (let i = 1; i < sections.length; i++) {
    const [y, lower] = sections[i - 1], [top, upper] = sections[i];
    lower.forEach(([x, z], k) => {
      const shift = i === 1 || i >= 5 ? (k % 2 ? 1 : -1) : 0;
      const [u, v] = upper[(k + 56 + shift) % 56];
      beam(g, p.silver, [x, y, z], [u, top, v], 0.36);
    });
  }
}

function civic(g, p) {
  const roof = (x) => 34 + 29 * Math.exp(-((x / 90) ** 2)) + 14 * (x / 250) ** 6;
  for (const s of [-1, 1]) {
    box(g, p.stone, s * 162, 0, 0, 160, 28, 96);
    for (let y = 4; y < 28; y += 4) box(g, p.blue, s * 162, y, 0, 161, 2.6, 97);
    box(g, p.stone, s * 53, 0, 0, 56, 17, 78);
    for (let x = 60; x <= 240; x += 12) {
      for (const z of [-51, 51]) {
        const h = roof(x);
        cylinder(g, p.silver, s * x, 0, z, 1, 1, h);
        for (const k of [-1, 1]) beam(g, p.silver, [s * x, h - 7, z], [s * x + k * 5, roof(x + s * k * 5), z], 0.43);
      }
    }
  }
  cylinder(g, p.red, -54, 17, -12, 22.5, 22.5, 74.5, 48);
  box(g, p.gold, 52, 17, -13, 40, 74.5, 44);
  for (let y = 20; y < 90; y += 4) {
    cylinder(g, p.red, -54, y, -12, 22.9, 22.9, 0.45, 48);
    box(g, p.gold, 52, y, -13, 40.8, 0.45, 44.8);
  }
  for (let x = -250; x < 250; x += 10) {
    const rise = roof(x + 10) - roof(x);
    box(g, p.silver, x + 5, roof(x) + rise / 2, 0, Math.hypot(10, rise) + 0.4, 3, 125).rotation.z = Math.atan2(rise, 10);
  }
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [pingAn, 22.53664, 114.050355, 0, [[0, 0, 38, 38, 380], [0, 0, 27, 27, 535, 380], [0, 0, 21, 21, 599, 535]]],
    [bamboo, 22.517785, 113.94161, 0, [[0, 0, 33, 33, 392]]],
    [civic, 22.5463, 114.05452, 0, [
      [-162, 0, 80, 52, 34], [162, 0, 80, 52, 34], [-53, 0, 28, 39, 17], [53, 0, 28, 39, 17],
      [-54, -12, 22.5, 22.5, 91.5, 17], [52, -13, 20, 22, 91.5, 17], [0, 0, 250, 62, 66, 34]
    ]]
  ], {
    glass: towerSkin({ glass: 0x537387, frame: 0xc5ced2, height: 4.5, crown: { from: 535, glow: 0xb0dcff } }),
    blue: towerSkin({ glass: 0x40748a, frame: 0x8db3bd, height: 4.2, seed: 8 }),
    silver: surface(0xd6dde1, 0.6, { roughness: 0.28, floodlit: 0.42, glow: 0xbceaff }),
    stone: surface(0xc5c1ae), red: surface(0xc43621, 0.1, { floodlit: 0.55, glow: 0xff4220 }),
    gold: surface(0xe7ac37, 0.25, { floodlit: 0.6, glow: 0xffbe42 })
  });
}
