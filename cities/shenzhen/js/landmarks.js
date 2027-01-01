import { beam, box, cylinder } from '../../open-city/modelling.js';
import { placeLandmarks, surface } from '../../open-city/landmarks.js';
import { chamfered, prism, round, towerSkin } from '../../open-city/towers.js';

function pingAn(g, p) {
  const levels = [[0, 70], [380, 55], [535, 43], [563, 31], [599, 3]];
  const sections = levels.map(([y, w]) => [y, chamfered(w, w, w * 0.16)]);
  prism(g, p.glass, sections);
  for (let i = 1; i < sections.length; i++) {
    const [y, lower] = sections[i - 1], [top, upper] = sections[i];
    lower.forEach(([x, z], k) => beam(g, p.silver, [x, y, z], [upper[k][0], top, upper[k][1]], i < 3 ? 1.6 : 0.8));
  }
  for (const y of [90, 180, 270, 360, 448, 530]) {
    const w = y < 380 ? 71 - y * 15 / 380 : 56 - (y - 380) * 12 / 155;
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
  for (const s of [-1, 1]) {
    box(g, p.stone, s * 148, 0, 0, 188, 28, 96);
    for (let y = 4; y < 28; y += 4) box(g, p.blue, s * 148, y, 0, 189, 2.6, 97);
    for (let x = 60; x <= 240; x += 12) cylinder(g, p.silver, s * x, 0, 51, 1, 1, 31);
  }
  cylinder(g, p.red, -28, 0, 0, 25, 25, 54, 40);
  box(g, p.gold, 28, 0, 0, 45, 50, 48);
  const roof = (x) => 34 + 22 * Math.exp(-((x / 65) ** 2)) + 14 * (x / 250) ** 6;
  for (let x = -250; x < 250; x += 10) {
    const rise = roof(x + 10) - roof(x);
    box(g, p.silver, x + 5, roof(x) + rise / 2, 0, Math.hypot(10, rise) + 0.4, 3, 125).rotation.z = Math.atan2(rise, 10);
  }
}

export function buildLandmarks(scene, config) {
  return placeLandmarks(scene, config, [
    [pingAn, 22.53664, 114.050355, 0, [[0, 0, 35, 35, 599]]],
    [bamboo, 22.517785, 113.94161, 0, [[0, 0, 33, 33, 392]]],
    [civic, 22.5463, 114.05452, 0, [[-148, 0, 94, 52, 33], [148, 0, 94, 52, 33], [0, 0, 53, 25, 54], [0, 0, 250, 62, 59, 34]]]
  ], {
    glass: towerSkin({ glass: 0x537387, frame: 0xc5ced2, height: 4.5, crown: { from: 535, glow: 0xb0dcff } }),
    blue: towerSkin({ glass: 0x40748a, frame: 0x8db3bd, height: 4.2, seed: 8 }),
    silver: surface(0xd6dde1, 0.6, { roughness: 0.28, floodlit: 0.42, glow: 0xbceaff }),
    stone: surface(0xc5c1ae), red: surface(0xc43621, 0.1, { floodlit: 0.55, glow: 0xff4220 }),
    gold: surface(0xe7ac37, 0.25, { floodlit: 0.6, glow: 0xffbe42 })
  });
}
