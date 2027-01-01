import * as THREE from 'three/webgpu';
import { mesh, box, cylinder, beam, tube, batchStatic } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';
import { groundAt } from '../../../engine/shared/terrain.js';
import { ISTIKLAL } from './istiklal.js';

// Istanbul's landmarks at their mapped places (tools/city/cities/istanbul.mjs leaves out what stands there), and the red tram of
// İstiklal Caddesi

const createPalette = () => ({
  stone: surface(0xcdc5b4, 0, { floodlit: 0.55, glow: 0xffd9a0 }),
  pale: surface(0xe2dccd, 0, { floodlit: 0.65, glow: 0xffe2b0 }),
  ochre: surface(0xcf9a7c, 0, { floodlit: 0.5, glow: 0xffb878 }),
  brick: surface(0xa8604a, 0, { floodlit: 0.35, glow: 0xffb878 }),
  lead: surface(0x7f898f, 0.25, { roughness: 0.5, floodlit: 0.32, glow: 0xffd9a0 }),
  dark: surface(0x252a2e, 0.2, { roughness: 0.3, floodlit: 0.8, glow: 0xffc470 }),
  slate: surface(0x4d565e, 0.15, { roughness: 0.55, floodlit: 0.2 }),
  gold: surface(0xd3a53c, 0.75, { roughness: 0.28, floodlit: 0.9, glow: 0xffd070 }),
  rubble: surface(0xb3a58e, 0, { grain: 0.3, floodlit: 0.55, glow: 0xffb060 }),
  steel: surface(0x8d959a, 0.4, { roughness: 0.5, floodlit: 0.5, glow: 0xff5a6a }),
  cable: surface(0xa4abb0, 0.4, { floodlit: 1.1, glow: 0xff4a5a })
});

const half = (r, squash = 1) => new THREE.SphereGeometry(r, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1);

/** A dome on a drum pierced by windows, with its gilded finial; `y`: the foot of the drum */
function dome(g, p, x, y, z, r, { drum = r * 0.22, squash = 0.86, windows = 0, finial = r > 6 } = {}) {
  cylinder(g, p.stone, x, y, z, r * 1.03, r * 1.05, drum, windows ? 40 : 24);
  for (let k = 0; k < windows; k++) {
    const a = (k / windows) * Math.PI * 2, w = box(g, p.dark, x + Math.cos(a) * r * 1.035, y + drum * 0.18, z + Math.sin(a) * r * 1.035, 0.16, drum * 0.68, r * 0.11);
    w.rotation.y = -a;
    if (r > 8) { const b = box(g, p.stone, x + Math.cos(a + Math.PI / windows) * r * 1.07, y, z + Math.sin(a + Math.PI / windows) * r * 1.07, r * 0.12, drum * 1.12, r * 0.09); b.rotation.y = -a - Math.PI / windows; }
  }
  mesh(g, half(r, squash), p.lead, x, y + drum, z);
  if (finial) { cylinder(g, p.gold, x, y + drum + r * squash, z, 0.08, 0.3, 3.4, 8); mesh(g, new THREE.SphereGeometry(0.55, 10, 8), p.gold, x, y + drum + r * squash + 1.1, z); }
}

function minaret(g, p, x, z, height, balconies = 2, { r = 1.7, body = p.pale } = {}) {
  const shaft = height * 0.78;
  box(g, body, x, 0, z, r * 3, height * 0.2, r * 3);
  cylinder(g, body, x, height * 0.2, z, r, r * 1.35, 4, 16);
  cylinder(g, body, x, height * 0.2 + 4, z, r * 0.82, r, shaft - height * 0.2 - 4, 16);
  for (let k = 0; k < balconies; k++) {
    const y = shaft - 6 - k * height * 0.17;
    cylinder(g, p.stone, x, y - 1.6, z, r * 1.75, r * 0.95, 1.6, 16);
    cylinder(g, p.stone, x, y, z, r * 1.75, r * 1.75, 1.1, 16);
  }
  mesh(g, new THREE.ConeGeometry(r * 1.02, height * 0.2, 16), p.lead, x, shaft + height * 0.1, z);
  cylinder(g, p.gold, x, height * 0.98, z, 0.05, 0.2, height * 0.05, 6);
}

function walls(g, p, material, x, z, w, d, h, { rows = 3, step = 4.6 } = {}) {
  box(g, material, x, 0, z, w, h, d);
  box(g, p.stone, x, h - 0.6, z, w + 1, 1, d + 1);
  const each = (h - 4) / rows;
  for (let r = 0; r < rows; r++) for (const s of [-1, 1]) {
    for (let k = 0, n = Math.round(w / step); k < n; k++) box(g, p.dark, x - w / 2 + ((k + 0.5) * w) / n, 2.6 + r * each, z + (s * d) / 2, 1.5, each * 0.58, 0.16);
    for (let k = 0, n = Math.round(d / step); k < n; k++) box(g, p.dark, x + (s * w) / 2, 2.6 + r * each, z - d / 2 + ((k + 0.5) * d) / n, 0.16, each * 0.58, 1.5);
  }
}

/**
 * An imperial mosque: a cascade of domes over a square hall, and an arcaded court before it (+z). `a`: half the hall's side, `r`: the
 * radius of its dome, `rise`: the height of the dome's drum, `sides`: how many half-domes lean on it, `court`: its depth
 */
function mosque(g, p, { a, r, rise, sides = 4, court, minarets }) {
  const wall = rise * 0.56;
  walls(g, p, p.stone, 0, 0, a * 2, a * 2, wall);
  // The block that carries the dome, stepping up to it
  box(g, p.stone, 0, wall, 0, r * 2.24, rise - wall, r * 2.24);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(g, p.stone, sx * r * 1.12, wall, sz * r * 1.12, r * 0.2, r * 0.22, rise - wall + 2.6, 12);
    mesh(g, half(r * 0.21), p.lead, sx * r * 1.12, rise + 2.6, sz * r * 1.12);
    dome(g, p, sx * a * 0.74, wall, sz * a * 0.74, a * 0.2, { windows: 8 });
  }
  const leaning = r * 0.86;
  for (let k = 0; k < 4; k++) {
    const x = [0, 1, 0, -1][k], z = [1, 0, -1, 0][k], out = r * 1.06;
    if (sides === 4 || !x) {
      cylinder(g, p.stone, x * out, wall, z * out, leaning * 1.03, leaning * 1.04, rise - wall - leaning * 0.8, 32);
      for (let i = 0; i < 9; i++) { const t = Math.atan2(z, x) + ((i - 4) / 9) * Math.PI * 0.94, w = box(g, p.dark, x * out + Math.cos(t) * leaning * 1.04, wall + (rise - wall - leaning * 0.8) * 0.2, z * out + Math.sin(t) * leaning * 1.04, 0.16, (rise - wall - leaning * 0.8) * 0.62, 1.3); w.rotation.y = -t; }
      mesh(g, half(leaning, 0.84), p.lead, x * out, rise - leaning * 0.8, z * out);
      for (const s of [-1, 1]) dome(g, p, x * out * 1.5 + z * s * leaning * 0.72, wall - 1, z * out * 1.5 + x * s * leaning * 0.72, leaning * 0.42, { drum: 2 });
    } else {
      // A great arch full of windows on the sides without one
      for (let row = 0; row < 3; row++) for (let i = -3 + row; i <= 3 - row; i++) box(g, p.dark, x * r * 1.13, wall + 2 + row * (rise - wall) * 0.28, i * r * 0.24, 0.2, (rise - wall) * 0.2, 1.3);
      for (const s of [-1.3, 0, 1.3]) dome(g, p, x * a * 0.74, wall, s * r * 0.62, a * 0.17, { drum: 2 });
    }
  }
  dome(g, p, 0, rise, 0, r, { drum: r * 0.34, windows: 28, squash: 0.8 });
  // The court: a wall with little domes all round, a fountain in the middle
  if (court) {
    const z0 = a, z1 = a + court, w = a * 0.98, h = wall * 0.5;
    box(g, p.pale, 0, -0.2, (z0 + z1) / 2, 2 * w, 0.32, court);
    for (const [x, z, sx, sz] of [[0, z1 - 3, w * 2, 6], [-w + 3, (z0 + z1) / 2, 6, court], [w - 3, (z0 + z1) / 2, 6, court], [0, z0 + 3, w * 2, 6]]) {
      box(g, p.stone, x, h * 0.62, z, sx, h * 0.38, sz);
      const outer = sx > sz ? [x, z + (z > (z0 + z1) / 2 ? sz / 2 - 0.4 : -100)] : [x + Math.sign(x) * (sx / 2 - 0.4), z];
      if (outer[1] > 0) box(g, p.stone, outer[0], 0, outer[1], sx > sz ? sx : 0.8, h * 0.7, sx > sz ? 0.8 : sz);
      const along = Math.max(sx, sz), n = Math.round(along / 6.2);
      for (let k = 0; k < n; k++) {
        const t = -along / 2 + ((k + 0.5) * along) / n, dx = sx > sz ? x + t : x, dz = sx > sz ? z : z + t;
        mesh(g, half(2.5, 0.8), p.lead, dx, h, dz);
        const ix = sx > sz ? dx : x - Math.sign(x) * 2.6, iz = sx > sz ? z - Math.sign(z - (z0 + z1) / 2) * 2.6 : dz;
        cylinder(g, p.pale, ix, 0, iz, 0.4, 0.42, h * 0.64, 10);
      }
    }
    box(g, p.pale, 0, 0, z1 - 0.2, 8, h * 1.45, 2.4);
    box(g, p.dark, 0, 0, z1 + 1.02, 3.4, h * 0.9, 0.1);
    cylinder(g, p.pale, 0, 0, (z0 + z1) / 2, 2.8, 2.8, 3.6, 6);
    mesh(g, half(2.6, 0.7), p.lead, 0, 3.6, (z0 + z1) / 2);
  }
  for (const m of minarets) minaret(g, p, ...m);
}

const blue = (g, p) => mosque(g, p, { a: 26, r: 11.75, rise: 30, court: 50, minarets: [[-28, -27, 64, 3], [28, -27, 64, 3], [-28, 27, 64, 3], [28, 27, 64, 3], [-27, 77, 54, 2], [27, 77, 54, 2]] });
const suleymaniye = (g, p) => mosque(g, p, { a: 29, r: 13.2, rise: 38, sides: 2, court: 46, minarets: [[-30, 31, 74, 3], [30, 31, 74, 3], [-29, 75, 56, 2], [29, 75, 56, 2]] });
const yeni = (g, p) => mosque(g, p, { a: 20.5, r: 8.8, rise: 26, court: 38, minarets: [[-22, 22, 52, 3], [22, 22, 52, 3]] });

// Hagia Sophia: a dome of 31 m over fifteen centuries of buttresses, two half-domes along its nave (z) and a minaret at each corner
function sofia(g, p) {
  const R = 15.8;
  walls(g, p, p.ochre, 0, 0, 70, 74, 21, { rows: 2, step: 6 });
  walls(g, p, p.ochre, 0, 43, 62, 14, 15, { rows: 2, step: 6 });
  box(g, p.ochre, 0, 20, 0, 36, 20, 38);
  for (const s of [-1, 1]) {
    // Buttresses on both flanks, and the great arches with their windows between them
    for (const z of [-17, 17]) { box(g, p.ochre, s * 25, 0, z, 17, 36, 8.6); box(g, p.stone, s * 25, 35.6, z, 18, 1, 9.4); mesh(g, half(3.4, 0.7), p.lead, s * 29, 36.5, z); }
    for (let row = 0; row < 2; row++) for (let i = -2 + row; i <= 2 - row; i++) box(g, p.dark, s * 18.1, 24 + row * 6, i * 4, 0.2, 4, 1.7);
    // The half-domes and the smaller ones that lean on them
    cylinder(g, p.ochre, 0, 20, s * 18, R * 1.0, R * 1.02, 8, 36);
    mesh(g, half(R, 0.84), p.lead, 0, 27.4, s * 18);
    for (const x of [-12, 12]) { cylinder(g, p.ochre, x, 14, s * 30, 7.2, 7.4, 9, 24); mesh(g, half(7.2, 0.8), p.lead, x, 23, s * 30); }
  }
  box(g, p.lead, 0, 20.6, 0, 69, 0.8, 73);
  dome(g, p, 0, 40, 0, R, { drum: 4.4, windows: 40, squash: 0.72 });
  minaret(g, p, 36, -40, 62, 1, { r: 2, body: p.brick });
  minaret(g, p, -36, -40, 60, 1, { r: 1.9 });
  for (const s of [-1, 1]) minaret(g, p, s * 36, 50, 60, 1, { r: 2.5 });
  for (const [x, z, r] of [[-46, -8, 6], [-47, 14, 5], [-44, -30, 5]]) { cylinder(g, p.stone, x, 0, z, r, r, 11, 8); mesh(g, half(r, 0.8), p.lead, x, 11, z); }
}

// The Galata Tower, 63 m: Genoese rubble under a gallery and a pointed cap
function galata(g, p) {
  cylinder(g, p.rubble, 0, 0, 0, 8, 8.4, 42, 40);
  for (const [y, n] of [[10, 5], [18, 7], [26, 7], [34, 10]]) for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + y, w = box(g, p.dark, Math.cos(a) * 8.1, y, Math.sin(a) * 8.1, 0.4, 2.2, 1.1); w.rotation.y = -a; }
  cylinder(g, p.rubble, 0, 42, 0, 8.6, 8, 1.6, 40);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, w = box(g, p.dark, Math.cos(a) * 7.75, 44, Math.sin(a) * 7.75, 0.6, 3.4, 1.8); w.rotation.y = -a; }
  cylinder(g, p.rubble, 0, 43.6, 0, 7.8, 7.8, 5, 40);
  cylinder(g, p.stone, 0, 48.6, 0, 9.4, 8.2, 1, 40);
  mesh(g, new THREE.TorusGeometry(9.2, 0.07, 6, 48).rotateX(Math.PI / 2), p.slate, 0, 50.7, 0);
  for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; cylinder(g, p.slate, Math.cos(a) * 9.2, 49.6, Math.sin(a) * 9.2, 0.04, 0.04, 1.1, 5); }
  cylinder(g, p.rubble, 0, 49.6, 0, 6.6, 6.6, 3.6, 36);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, w = box(g, p.dark, Math.cos(a) * 6.62, 49.8, Math.sin(a) * 6.62, 0.3, 2.6, 1.4); w.rotation.y = -a; }
  mesh(g, new THREE.ConeGeometry(7.3, 12, 40), p.slate, 0, 59.2, 0);
  cylinder(g, p.gold, 0, 65, 0, 0.05, 0.3, 4.4, 8);
}

// The Maiden's Tower on its rock in the Bosphorus
function maiden(g, p) {
  cylinder(g, p.rubble, 0, -3, 0, 17, 18, 3.4, 9);
  box(g, p.pale, 4, 0.4, 0, 20, 5, 15);
  box(g, p.lead, 4, 5.4, 0, 20.6, 0.6, 15.6);
  box(g, p.pale, -5, 0.4, 0, 8, 14, 8);
  box(g, p.stone, -5, 14.4, 0, 9.4, 0.7, 9.4);
  cylinder(g, p.pale, -5, 15, 0, 2.7, 2.7, 4.4, 12);
  mesh(g, half(3, 0.9), p.lead, -5, 19.4, 0);
  cylinder(g, p.slate, -5, 22, 0, 0.08, 0.14, 7, 6);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(g, p.dark, -3 + k * 3.6, 1.8, s * 7.55, 1.2, 2.2, 0.12);
}

// The first bridge from Europe to Asia, 1973: 1,074 m between its towers; z runs along it
function bosphorusBridge(g, p) {
  const SPAN = 537, DECK = 64, TOP = 165, SIDE = 14;
  box(g, p.steel, 0, DECK - 3, 0, 33, 3, SPAN * 2 + 500);
  for (const s of [-1, 1]) {
    for (const x of [-SIDE, SIDE]) box(g, p.steel, x, -4, s * SPAN, 5, TOP + 4, 5.5);
    for (const y of [58, 108, 160]) box(g, p.steel, 0, y, s * SPAN, SIDE * 2, 4.4, 4.6);
    for (const x of [-SIDE, SIDE]) {
      tube(g, p.cable, Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [x, DECK + 4 + (TOP - DECK - 4) * t * t, s * SPAN * t]; }), 0.42, 40);
      beam(g, p.cable, [x, TOP, s * SPAN], [x, DECK - 8, s * (SPAN + 250)], 0.42);
      for (let k = 1; k < 22; k++) { const t = k / 22; beam(g, p.cable, [x, DECK, s * SPAN * t], [x, DECK + 4 + (TOP - DECK - 4) * t * t, s * SPAN * t], 0.12); }
    }
  }
}

// The red tram of 1914 shuttles along İstiklal, bells and all
function nostalgicTram(scene, config) {
  const path = ISTIKLAL.map(([lat, lon]) => config.project(lat, lon)), at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  const total = at[at.length - 1], tram = new THREE.Group();
  tram.name = 'NostalgicTram';
  const red = surface(0xb3201d, 0.1, { roughness: 0.4, floodlit: 0.1 }), cream = surface(0xeee4c8, 0, { floodlit: 0.2 }), glass = surface(0x2a3438, 0.2, { roughness: 0.2, floodlit: 1.1, glow: 0xffd28a }), dark = surface(0x1d2022), lamp = surface(0xfff1c8, 0, { floodlit: 3, glow: 0xffe0a0 });
  box(tram, dark, 0, 0.25, 0, 1.8, 0.45, 5);
  box(tram, red, 0, 0.7, 0, 2.2, 1.05, 8.4);
  box(tram, cream, 0, 1.75, 0, 2.22, 0.12, 8.42);
  box(tram, glass, 0, 1.87, 0, 2.1, 0.95, 8.2);
  for (const x of [-1.07, 1.07]) for (let k = 0; k <= 8; k++) box(tram, cream, x, 1.87, -4.1 + k * 1.025, 0.1, 0.95, 0.12);
  box(tram, cream, 0, 2.8, 0, 2.3, 0.2, 8.8);
  box(tram, red, 0, 3, 0, 1.3, 0.35, 6.4);
  for (const z of [-4.25, 4.25]) { const m = mesh(tram, new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14).rotateX(Math.PI / 2), lamp, 0, 1.25, z); m.castShadow = false; }
  beam(tram, dark, [0, 3.35, 0], [0, 5.4, -2.6], 0.04);
  batchStatic(tram);
  scene.add(tram);
  return (elapsed) => {
    const whole = total * 2, u = (elapsed * 3.2) % whole, back = u > total, s = Math.min(total - 0.5, Math.max(0.5, back ? whole - u : u));
    let i = 1;
    while (i < at.length - 1 && at[i] < s) i++;
    const a = path[i - 1], b = path[i], t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
    tram.position.set(x, groundAt(x, z) + 0.24, z);
    tram.rotation.set(-Math.atan2(groundAt(x + ux * 3, z + uz * 3) - groundAt(x - ux * 3, z - uz * 3), 6), Math.atan2(ux, uz), 0, 'YXZ');
    tram.updateMatrixWorld(true);
  };
}

/** The minarets of all the other mosques */
function minarets(group, config, p) {
  const model = new THREE.Group();
  minaret(model, p, 0, 0, 40, 1, { r: 1.25 });
  model.updateMatrixWorld(true);
  const spots = config.GEO.minarets, m = new THREE.Matrix4();
  for (const part of model.children) {
    const many = new THREE.InstancedMesh(part.geometry.applyMatrix4(part.matrixWorld), part.material, spots.length / 3);
    for (let i = 0; i < spots.length; i += 3) {
      const [x, z, h] = spots.slice(i, i + 3), k = Math.min(1.7, Math.max(0.5, h / 40));
      many.setMatrixAt(i / 3, m.makeScale(0.75 + k * 0.25, k, 0.75 + k * 0.25).setPosition(x, groundAt(x, z) + 0.2, z));
    }
    many.castShadow = many.receiveShadow = true;
    group.add(many);
  }
}

// The Beyazıt Tower, 85 m, from which the city was watched for fires
function beyazit(g, p) {
  cylinder(g, p.pale, 0, 0, 0, 5.6, 6.4, 12, 16);
  cylinder(g, p.pale, 0, 12, 0, 3.6, 5, 40, 16);
  let y = 52;
  for (const [r, h] of [[6.4, 7], [5.4, 6], [4.4, 5.4], [3.4, 5]]) {
    cylinder(g, p.stone, 0, y, 0, r, r * 0.8, 1.4, 12);
    cylinder(g, p.pale, 0, y + 1.4, 0, r * 0.86, r * 0.86, h - 1.4, 12);
    for (let k = 0; k < 12; k++) { const a = ((k + 0.5) / 12) * Math.PI * 2, w = box(g, p.dark, Math.cos(a) * r * 0.86, y + 2.2, Math.sin(a) * r * 0.86, 0.3, h * 0.5, 1); w.rotation.y = -a; }
    y += h;
  }
  cylinder(g, p.slate, 0, y, 0, 0.12, 0.3, 9, 8);
}

/** A turn that points a model's +z at a compass bearing */
const bearing = (degrees) => { const a = (degrees * Math.PI) / 180; return Math.atan2(Math.sin(a), -Math.cos(a)); };
const SITES = [
  [sofia, 41.00851, 28.98000, bearing(303), [[0, 0, 35, 37, 24], [0, 0, 18, 19, 45], [0, 43, 31, 7, 15]]],
  [blue, 41.00523, 28.97690, bearing(324), [
    [0, 0, 26, 26, 30], [0, 0, 12, 12, 46, 30], [0, 73, 26, 3, 9], [-23, 51, 3, 25, 9], [23, 51, 3, 25, 9],
    ...[-1, 1].flatMap((s) => [[28 * s, -27, 2, 2, 66], [28 * s, 27, 2, 2, 66], [27 * s, 77, 2, 2, 56]])
  ]],
  [suleymaniye, 41.01607, 28.96403, bearing(317), [[0, 0, 29, 29, 38], [0, 72, 29, 3, 10], [-26, 52, 3, 23, 10], [26, 52, 3, 23, 10]]],
  [yeni, 41.01690, 28.97215, bearing(322), [[0, 0, 20.5, 20.5, 26], [0, 55, 20, 3, 8], [-17, 39, 3, 19, 8], [17, 39, 3, 19, 8]]],
  [beyazit, 41.01279, 28.96490, 0, [[0, 0, 5, 5, 70]]],
  [galata, 41.02564, 28.97417, 0, [[0, 0, 7, 7, 52]]],
  [maiden, 41.02112, 29.00412, 0.5, []],
  [bosphorusBridge, 41.04520, 29.03430, bearing(112), []]
];
export function buildLandmarks(scene, config) {
  const p = createPalette(), built = placeLandmarks(scene, config, SITES, p), run = nostalgicTram(scene, config);
  minarets(scene.getObjectByName('Landmarks'), config, p);
  return { ...built, update: (elapsed) => { built.update(elapsed); run(elapsed); } };
}
