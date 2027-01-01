import * as THREE from 'three/webgpu';
import { mesh, box, cylinder, beam, lathe, canvasMaterial } from '../../open-city/modelling.js';
import { surface, placeLandmarks, alongStreet } from '../../open-city/landmarks.js';
import { towerSkin, prism, rectangle, chamfered } from '../../open-city/towers.js';

// Shanghai's landmarks at their mapped places (tools/city/cities/shanghai.mjs leaves out what stands there)

const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });
const createPalette = () => ({
  granite: surface(0xb9ac95, 0, { floodlit: 0.5, glow: 0xffc070 }),
  pale: surface(0xd3c8b2, 0, { floodlit: 0.55, glow: 0xffc070 }),
  dark: surface(0x23292e, 0.2, { roughness: 0.3, floodlit: 0.4, glow: 0xffd79a }),
  concrete: surface(0xb4b2ac, 0, { floodlit: 0.2, glow: 0xb9a0ff }),
  pearl: surface(0xb04a68, 0.35, { roughness: 0.32, floodlit: 0.36, glow: 0xff4a9a }),
  silver: surface(0xc9d0d4, 0.7, { roughness: 0.28, floodlit: 0.4, glow: 0xcfe0ff }),
  steel: surface(0x4a5358, 0.35, { roughness: 0.6, floodlit: 0.25, glow: 0x9ab8ff }),
  green: surface(0x5a8a74, 0.2, { roughness: 0.6, floodlit: 0.3 }),
  red: surface(0x8e2a20, 0, { floodlit: 0.6, glow: 0xffa050 }),
  tile: doubleSided(surface(0x3b4042, 0.05, { roughness: 0.75, floodlit: 0.05 })),
  gold: surface(0xd9a441, 0.6, { roughness: 0.35, floodlit: 1.3, glow: 0xffc050 }),
  lake: surface(0x35503f, 0.3, { roughness: 0.06, grain: 0.05 }),
  lamp: surface(0xfff1d0, 0, { floodlit: 2.2, glow: 0xffd28a }),
  twist: towerSkin({ glass: 0x5f7f92, frame: 0xb9c4ca, width: 2.1, height: 4.5, mullion: 0.07, slab: 0.14, lit: 0.34, warmth: 0xe9efff, crown: { from: 560, glow: 0x9cc8ff }, seed: 3 }),
  opener: towerSkin({ glass: 0x55748a, frame: 0x9aacb6, width: 1.6, height: 4.2, mullion: 0.08, slab: 0.16, lit: 0.36, warmth: 0xf0f0ff, crown: { from: 440, glow: 0xa8c4ff }, seed: 7 }),
  pagoda: towerSkin({ glass: 0x5a6a70, frame: 0xc4c9c8, width: 1.35, height: 4, mullion: 0.34, slab: 0.24, lit: 0.42, metalness: 0.62, crown: { from: 330, glow: 0xffd08a }, seed: 11 })
});

// The Oriental Pearl, 468 m: spheres strung on three columns that stand on slanting legs
function pearl(g, p) {
  const R = 9.5;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
    cylinder(g, p.concrete, c * R, 0, s * R, 4.5, 4.5, 286, 20);
    beam(g, p.concrete, [c * 45, 0, s * 45], [c * 14, 96, s * 14], 3.5);
    // Small spheres between the great ones
    mesh(g, new THREE.SphereGeometry(6, 20, 14), p.pearl, c * 40, 18, s * 40);
  }
  cylinder(g, p.concrete, 0, 0, 0, 30, 34, 9, 40);
  mesh(g, new THREE.SphereGeometry(25, 40, 28), p.pearl, 0, 93, 0);
  mesh(g, new THREE.SphereGeometry(22.5, 40, 28), p.pearl, 0, 272, 0);
  for (const [y, r] of [[89, 25.3], [97, 25.2], [268, 22.7], [276, 22.6]]) cylinder(g, p.silver, 0, y, 0, r, r, 1.6, 48);
  for (let k = 0; k < 5; k++) { const y = 135 + k * 24; mesh(g, new THREE.SphereGeometry(6.2, 22, 16), p.pearl, 0, y, 0); cylinder(g, p.silver, 0, y - 0.5, 0, 14.5, 14.5, 1, 28); }
  cylinder(g, p.concrete, 0, 292, 0, 4, 5.5, 46, 18);
  mesh(g, new THREE.SphereGeometry(8, 26, 18), p.pearl, 0, 342, 0);
  cylinder(g, p.silver, 0, 348, 0, 1.2, 2.4, 62, 12);
  cylinder(g, p.silver, 0, 410, 0, 0.3, 1.1, 58, 10);
}

// The Shanghai Tower, 632 m: a rounded triangle that turns by a third of a circle on its way up, with a notch in its skin
function shanghaiTower(g, p) {
  const N = 36, plan = (t) => {
    const size = 41 * (1 - 0.45 * t ** 1.15), turn = t * 2.1;
    return Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2, notch = i === 0 ? 0.86 : i === 1 || i === N - 1 ? 0.97 : 1;
      const r = size * (1 + 0.13 * Math.cos(3 * (a - 0.2))) * notch;
      return [Math.cos(a + turn) * r, Math.sin(a + turn) * r];
    });
  };
  const rows = Array.from({ length: 57 }, (_, k) => [(k / 56) * 600, plan(k / 56)]);
  // The parapet rises along the spiral to its full height
  prism(g, p.twist, rows, { roof: p.steel });
  const last = plan(1), low = [], high = [];
  last.forEach(([x, z], i) => { const h = 601 + 31 * ((i + 2) % N) / (N - 1); low.push([x, 600, z]); high.push([x, h, z]); });
  const position = [];
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (const q of [low[i], low[j], high[j], low[i], high[j], high[i]]) position.push(...q); }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  crown.computeVertexNormals();
  mesh(g, crown, doubleSided(surface(0x9fb4c0, 0.6, { roughness: 0.25, floodlit: 0.9, glow: 0x9cc8ff })));
  box(g, p.silver, 0, 0, 0, 96, 24, 78);
  box(g, p.dark, 0, 1, 0, 96.6, 7, 78.6);
}

// The World Financial Center, 492 m: a square that two arcs shave down to an edge, with an opening near the top
function financialCenter(g, p) {
  const D = 41, cut = (y) => { const t = Math.max(0, (y - 60) / 432); return Math.max(5.2, D * 0.985 * (1 - t ** 1.45)); };
  const plan = (y, half = D) => { const d = Math.min(cut(y), half * 0.985); return [[half, 0], [half - d, d], [-(half - d), d], [-half, 0], [-(half - d), -d], [half - d, -d]]; };
  const rows = Array.from({ length: 31 }, (_, k) => [(k / 30) * 424, plan((k / 30) * 424)]);
  prism(g, p.opener, rows, { roof: p.steel });
  // Two horns on either side of the opening and the bridge over it
  for (const s of [-1, 1]) {
    const horn = [];
    for (const y of [424, 472]) {
      const d = cut(y), gap = 15 + ((y - 424) / 48) * 6.5;
      const a = [[s * D, 0], [s * (D - d), d], [s * gap, d], [s * gap, -d], [s * (D - d), -d]];
      horn.push([y, a]);
    }
    prism(g, p.opener, horn, { roof: p.steel });
  }
  prism(g, p.opener, [[472, plan(472)], [492, plan(492)]], { roof: p.steel });
  box(g, p.dark, 0, 0, 0, 76, 14, 62);
}

// Jin Mao, 421 m: a pagoda of steel in thirteen steps, each shorter than the one below
function jinMao(g, p) {
  const tiers = [66, 56, 48, 40, 33, 27, 21, 17, 13, 10, 8, 6, 5], half = [27, 26.6, 26.2, 25.7, 25.2, 24.6, 23.6, 22.2, 20.4, 18.2, 15.6, 12.6, 9.2];
  let y = 0;
  tiers.forEach((h, i) => {
    const w = half[i] * 2;
    prism(g, p.pagoda, [[y, chamfered(w - 1.6, w - 1.6, 5)], [y + h - 3, chamfered(w - 1.6, w - 1.6, 5)], [y + h, chamfered(w + 1.4, w + 1.4, 5)]], { roof: p.silver });
    // A bay on each side, standing a little higher
    for (const [bw, bd] of [[w * 0.42, w + 1.4], [w + 1.4, w * 0.42]]) prism(g, p.pagoda, [[y, rectangle(bw, bd)], [y + h + 2.2, rectangle(bw, bd)]], { roof: p.silver });
    y += h;
  });
  for (let k = 0; k < 4; k++) cylinder(g, p.silver, 0, y + k * 6, 0, 5 - k * 1.3, 7.4 - k * 1.5, 6, 8);
  cylinder(g, p.silver, 0, y + 24, 0, 0.3, 1.4, 421 - y - 24, 8);
  box(g, p.dark, 0, 0, 0, 62, 10, 62);
}

function windows(g, p, { x0, x1, y0, rows, step, high, w, z, side = false, pitch = 1.45 }) {
  const n = Math.max(1, Math.round((x1 - x0) / step)), each = (x1 - x0) / n, out = Math.sign(z) * 0.06;
  for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
    const u = x0 + (k + 0.5) * each, y = y0 + r * high * pitch;
    if (side) box(g, p.dark, z + out, y, u, 0.14, high, w);
    else box(g, p.dark, u, y, z + out, w, high, 0.14);
  }
}
const clockFace = () => canvasMaterial(256, 256, (c, w) => {
  c.fillStyle = '#f3ead2';
  c.fillRect(0, 0, w, w);
  c.fillStyle = c.strokeStyle = '#23201c';
  for (let i = 0; i < 12; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate((i * Math.PI) / 6); c.fillRect(-4, -114, 8, 24); c.restore(); }
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(w / 2 + 44, w / 2 + 30);
  c.lineTo(w / 2, w / 2);
  c.lineTo(w / 2 - 14, w / 2 - 88);
  c.stroke();
}, { glow: true });

// The Custom House of 1927: +z looks over the Bund, Big Ching strikes the hours above it
function customHouse(g, p) {
  box(g, p.granite, 0, 0, 0, 27, 33, 38);
  box(g, p.granite, 0, 0, 4, 22, 41, 30);
  windows(g, p, { x0: -12.5, x1: 12.5, y0: 9, rows: 5, step: 3.6, high: 3, w: 1.5, z: 19 });
  for (const s of [-1, 1]) windows(g, p, { x0: -17, x1: 17, y0: 9, rows: 5, step: 3.8, high: 3, w: 1.6, z: s * 13.5, side: true });
  for (const x of [-7.5, -2.5, 2.5, 7.5]) cylinder(g, p.pale, x, 0, 20.4, 0.9, 1, 8, 14);
  box(g, p.pale, 0, 8, 20, 19, 1.4, 3.4);
  for (const y of [7.6, 26, 33, 41]) box(g, p.pale, 0, y - 0.5, y > 34 ? 4 : 0, y > 34 ? 23 : 28, 0.9, y > 34 ? 31 : 39);
  let y = 41;
  for (const [w, h] of [[14, 13], [12, 17], [9.5, 7], [6.5, 5]]) { box(g, p.granite, 0, y, 8, w, h, w); box(g, p.pale, 0, y + h - 0.6, 8, w + 0.9, 0.9, w + 0.9); y += h; }
  const face = clockFace();
  for (let k = 0; k < 4; k++) { const dial = mesh(g, new THREE.CircleGeometry(3.6, 32), face, Math.sin((k * Math.PI) / 2) * 6.1, 63, 8 + Math.cos((k * Math.PI) / 2) * 6.1); dial.rotation.y = (k * Math.PI) / 2; }
  cylinder(g, p.steel, 0, y, 8, 0.12, 0.2, 10, 6);
}

// The Hongkong and Shanghai Bank of 1923: +z looks over the Bund, a dome over its middle
function bank(g, p) {
  const W = 78, D = 66, H = 27;
  box(g, p.pale, 0, 0, 0, W, H, D);
  box(g, p.pale, 0, 0, 2, 28, H + 7, D);
  windows(g, p, { x0: -W / 2 + 2, x1: -15, y0: 3, rows: 5, step: 4, high: 3.2, w: 1.9, z: D / 2 });
  windows(g, p, { x0: 15, x1: W / 2 - 2, y0: 3, rows: 5, step: 4, high: 3.2, w: 1.9, z: D / 2 });
  for (const s of [-1, 1]) windows(g, p, { x0: -D / 2 + 2, x1: D / 2 - 2, y0: 3, rows: 5, step: 4, high: 3.2, w: 1.9, z: (s * W) / 2, side: true });
  for (const x of [-9, 0, 9]) { box(g, p.dark, x, 0, D / 2 + 2.1, 5, 7, 0.2); mesh(g, new THREE.CircleGeometry(2.5, 20, 0, Math.PI), p.dark, x, 7, D / 2 + 2.21); }
  for (const x of [-11.5, -8.6, -3, 3, 8.6, 11.5]) cylinder(g, p.pale, x, 10.4, D / 2 + 2.6, 0.75, 0.85, 14.6, 14);
  for (const [y, w, d] of [[9.6, W + 0.8, D + 0.8], [25.4, W + 1.6, D + 1.6]]) box(g, p.pale, 0, y, 0, w, 0.9, d);
  box(g, p.pale, 0, 25, 2, 30, 1.1, D + 2.4);
  const gable = new THREE.Shape([new THREE.Vector2(-14.5, 0), new THREE.Vector2(14.5, 0), new THREE.Vector2(0, 5)]);
  mesh(g, new THREE.ExtrudeGeometry(gable, { depth: 3, bevelEnabled: false }).translate(0, H + 6.6, D / 2 + 0.4), p.pale);
  const Z = D / 2 - 15;
  cylinder(g, p.pale, 0, H + 7, Z, 10.4, 10.8, 5, 8);
  for (let k = 0; k < 16; k++) cylinder(g, p.pale, Math.cos((k / 16) * Math.PI * 2) * 9.2, H + 12, Z + Math.sin((k / 16) * Math.PI * 2) * 9.2, 0.5, 0.55, 5, 8);
  cylinder(g, p.dark, 0, H + 12, Z, 8, 8, 5, 24);
  cylinder(g, p.pale, 0, H + 17, Z, 10, 10, 1, 32);
  const dome = lathe(g, p.pale, [[9.4, H + 18], [9.1, H + 20.5], [7.9, H + 23.4], [5.6, H + 25.8], [2.6, H + 27.1], [1.4, H + 27.5], [1.4, H + 29.5], [0.1, H + 32]], 40);
  dome.position.z = Z;
}

// The Garden Bridge, 1907: two camelback trusses of steel over Suzhou Creek; z runs along it
function gardenBridge(g, p) {
  const HALF = 9.6;
  for (const middle of [-26.5, 26.5]) for (const x of [-HALF, HALF]) {
    const N = 10, L = 26, top = (t) => 1.2 + 9.4 * Math.sqrt(Math.max(0, 1 - t ** 4));
    for (let k = 0; k < N; k++) {
      const t0 = (k / N) * 2 - 1, t1 = ((k + 1) / N) * 2 - 1, z0 = middle + t0 * L, z1 = middle + t1 * L;
      beam(g, p.steel, [x, top(t0), z0], [x, top(t1), z1], 0.34);
      beam(g, p.steel, [x, 0.7, z0], [x, 0.7, z1], 0.34);
      if (k) beam(g, p.steel, [x, 0.7, z0], [x, top(t0), z0], 0.2);
      beam(g, p.steel, t0 < -0.01 ? [x, 0.7, z0] : [x, top(t0), z0], t0 < -0.01 ? [x, top(t1), z1] : [x, 0.7, z1], 0.2);
      if (k > 1 && k < N - 1) { beam(g, p.steel, [-HALF, top(t0), z0], [HALF, top(t0), z0], 0.18); for (const s of [-1, 1]) beam(g, p.steel, [s * HALF, top(t0), z0], [-s * HALF, top(t1), z1], 0.1); }
      mesh(g, new THREE.SphereGeometry(0.16, 8, 6), p.lamp, x, top(t0) + 0.4, z0);
    }
  }
  for (const s of [-1, 1]) for (const z of [-53, 0, 53]) box(g, p.granite, s * HALF, -4, z, 2.6, 5.4, 3);
}

// A roof with turned-up corners over a square
function eaves(g, p, y, w, d, rise, lift = 1.3) {
  const N = 8, grid = [], position = [];
  for (let side = 0; side < 4; side++) {
    const strip = [];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1, row = [];
      for (let k = 0; k <= 4; k++) {
        const s = k / 4, out = 1 - s, sag = (1 - s) ** 1.7;
        const a = [t * w * 0.5 * (0.1 + 0.9 * out), y + rise * (1 - sag) + lift * Math.abs(t) ** 5 * out ** 3, d * 0.5 * (0.04 + 0.96 * out)];
        const b = [t * d * 0.5 * (0.1 + 0.9 * out), a[1], w * 0.5 * (0.04 + 0.96 * out)];
        row.push([a, [b[2], b[1], -b[0]], [-a[0], a[1], -a[2]], [-b[2], b[1], b[0]]][side]);
      }
      strip.push(row);
    }
    grid.push(strip);
  }
  for (const strip of grid) for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) for (const q of [strip[i][k], strip[i + 1][k], strip[i + 1][k + 1], strip[i][k], strip[i + 1][k + 1], strip[i][k + 1]]) position.push(...q);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  mesh(g, geometry, p.tile);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.2, 8, 6), p.lamp, (sx * w) / 2, y + lift - 0.4, (sz * d) / 2);
}

// The teahouse in the lake by the Yu Garden, on the zigzag bridge
function teahouse(g, p) {
  const lake = mesh(g, new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(25, 1, 17), p.lake, 6, 0.27, 3);
  lake.castShadow = false;
  cylinder(g, p.granite, 6, -0.2, 3, 1, 1, 0.45, 40).scale.set(26.2, 1, 18.2);
  box(g, p.granite, 0, -2.4, 0, 17, 2.7, 14);
  for (const [y, w, d, h] of [[0.3, 13, 10, 3.6], [4.6, 11, 8, 3.2]]) {
    box(g, p.red, 0, y, 0, w - 1.6, h, d - 1.6);
    for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) box(g, p.red, -w / 2 + 0.4 + (k * (w - 0.8)) / 4, y, (s * d) / 2 - s * 0.3, 0.32, h, 0.32);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(g, p.lamp, -w / 2 + 1.7 + (k * (w - 3.4)) / 5, y + 1, s * (d / 2 - 0.72), 1.1, h - 1.6, 0.08);
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) {
      const z = k * 1.85;
      box(g, p.lamp, s * (w / 2 - 0.72), y + 1, z, 0.08, h - 1.6, 1.35);
      box(g, p.red, s * (w / 2 - 0.65), y + 1, z, 0.08, h - 1.6, 0.1);
    }
  }
  eaves(g, p, 3.7, 17, 14, 1.4);
  eaves(g, p, 7.6, 14.5, 11.5, 3.6, 1.7);
  for (const s of [-1, 1]) {
    const turret = new THREE.Group();
    turret.position.set(s * 7, 0, 3.4);
    g.add(turret);
    box(turret, p.red, 0, 0.3, 0, 3.6, 6.4, 3.6);
    for (const y of [1.3, 4.4]) for (const u of [-0.96, 0, 0.96]) {
      box(turret, p.lamp, s * 1.82, y, u, 0.1, 1.5, 0.65);
      box(turret, p.lamp, u, y, 1.82, 0.65, 1.5, 0.1);
    }
    eaves(turret, p, 6.4, 6.4, 6.4, 3.4, 1.5);
  }
  mesh(g, new THREE.SphereGeometry(0.5, 12, 8), p.gold, 0, 11.6, 0);
  const zig = [[8, 5], [13, 5], [13, 11], [18, 11], [18, 4], [23, 4], [23, 9], [27, 9], [27, 5], [32, 5]];
  for (let i = 0; i + 1 < zig.length; i++) {
    const [a, b] = [zig[i], zig[i + 1]], cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, w = Math.abs(a[0] - b[0]) + 2.6, d = Math.abs(a[1] - b[1]) + 2.6;
    box(g, p.pale, cx, 0.24, cz, w, 0.26, d);
    for (const s of [-1, 1]) {
      const x = cx + (w < d ? s * 1.18 : 0), z = cz + (w > d ? s * 1.18 : 0);
      box(g, p.pale, x, 0.5, z, 0.18, 0.95, 0.18);
      for (const y of [0.82, 1.28]) box(g, p.pale, x, y, z, Math.max(0.12, w - 5), 0.12, Math.max(0.12, d - 5));
    }
  }
}

// The Monument to the People's Heroes, 60 m: three slabs that lean on one another like stacked rifles
function heroes(g, p) {
  cylinder(g, p.granite, 0, 0, 0, 15, 16, 1.4, 48);
  for (let k = 0; k < 3; k++) {
    const slab = new THREE.Group();
    slab.rotation.y = (k / 3) * Math.PI * 2;
    g.add(slab);
    prism(slab, p.pale, [[1, [[3.2, -2.2], [6.4, -2.2], [6.4, 2.2], [3.2, 2.2]]], [60, [[0.5, -0.9], [2, -0.9], [2, 0.9], [0.5, 0.9]]]], { roof: p.pale });
  }
}

const EAST = Math.PI / 2;
const SITES = [
  [pearl, 31.24194, 121.49517, 0.3, [[0, 0, 34, 34, 9], [0, 0, 14.5, 14.5, 286], [0, 0, 25, 25, 118, 68], [0, 0, 23, 23, 295, 249], [0, 0, 8, 8, 350, 292], [0, 0, 2.4, 2.4, 468, 348]]],
  [shanghaiTower, 31.23562, 121.50127, 0.5, [[0, 0, 48, 39, 24], [0, 0, 42, 42, 300], [0, 0, 36, 36, 500, 300], [0, 0, 30, 30, 632, 500]]],
  [financialCenter, 31.23658, 121.50304, 0.87, [[0, 0, 38, 31, 14], [0, 0, 41, 41, 250], [0, 0, 41, 30, 424, 250], [-28, 0, 13, 10, 472, 424], [28, 0, 13, 10, 472, 424], [0, 0, 41, 6, 492, 472]]],
  [jinMao, 31.23725, 121.50142, 0.62, [[0, 0, 30, 30, 350], [0, 0, 19, 19, 390, 350], [0, 0, 4, 4, 421, 390]]],
  [customHouse, 31.23862, 121.48544, EAST - 0.12, [[0, 0, 13.5, 19, 41], [0, 8, 7, 7, 82]]],
  [bank, 31.23796, 121.48534, EAST - 0.12, [[0, 0, 39, 33, 34]]],
  [gardenBridge, 31.24531, 121.48574, alongStreet, []],
  [heroes, 31.24428, 121.48696, 0, [[0, 0, 6, 6, 60]]],
  [teahouse, 31.22866, 121.48742, 0.1, [[0, 0, 7, 6, 11]]]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());
