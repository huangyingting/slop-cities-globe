import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mesh, box, cylinder, beam, lathe, canvasMaterial } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';
import { hashPos } from '../../../engine/shared/random.js';
import { CANALS } from './canals.js';

// Amsterdam's landmarks at their mapped places (tools/city/cities/amsterdam.mjs leaves out what stands there), and the
// houseboats along its canals

const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });
const createPalette = () => ({
  stone: surface(0xb8ae98, 0, { floodlit: 0.16 }),
  pale: surface(0xe4dfd2, 0, { floodlit: 0.2 }),
  brick: surface(0x8a4a36, 0, { grain: 0.24, floodlit: 0.12, glow: 0xffc890 }),
  dark: surface(0x1f2529, 0.2, { roughness: 0.3, floodlit: 0.3, glow: 0xffd79a }),
  slate: doubleSided(surface(0x474d54, 0.1, { roughness: 0.6 })),
  lead: surface(0x747d82, 0.3, { roughness: 0.55, floodlit: 0.08 }),
  blue: surface(0x2d5f96, 0.1, { roughness: 0.5, floodlit: 0.3 }),
  gold: surface(0xc99a35, 0.7, { roughness: 0.3, floodlit: 0.6 }),
  white: surface(0xf2f0ea, 0, { roughness: 0.5, floodlit: 0.35 })
});

// A ridge roof along x, or along z with `turned`
function ridge(g, material, x, y, z, w, d, h, hip = 0) {
  const X = w / 2, Z = d / 2, p = [];
  const quad = (a, b, c, e) => p.push(...a, ...b, ...c, ...a, ...c, ...e);
  const [a, b] = [[-X + hip, h, 0], [X - hip, h, 0]];
  quad([-X, 0, Z], [X, 0, Z], b, a);
  quad([X, 0, -Z], [-X, 0, -Z], a, b);
  p.push(-X, 0, -Z, -X, 0, Z, ...a, X, 0, Z, X, 0, -Z, ...b);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.computeVertexNormals();
  return mesh(g, geometry, material, x, y, z);
}
// Rows of windows on a wall that faces z (or x with `side`)
function windows(g, p, { x0, x1, y0, rows, step, high, w, z, side = false, frame = p.pale }) {
  const n = Math.max(1, Math.round((x1 - x0) / step)), pitch = (x1 - x0) / n;
  for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
    const u = x0 + (k + 0.5) * pitch, y = y0 + r * high * 1.6;
    for (const [m, grow, out] of [[frame, 0.35, 0.05], [p.dark, 0, 0.1]]) {
      const s = Math.sign(z), at = z + s * out;
      if (side) box(g, m, at, y - grow / 2, u, 0.12, high + grow, w + grow);
      else box(g, m, u, y - grow / 2, at, w + grow, high + grow, 0.12);
    }
  }
}
const clockFace = (face = '#1b2433', ink = '#e8c25a') => canvasMaterial(256, 256, (c, w) => {
  c.fillStyle = face;
  c.fillRect(0, 0, w, w);
  c.fillStyle = c.strokeStyle = ink;
  c.lineWidth = 7;
  c.beginPath();
  c.arc(w / 2, w / 2, 118, 0, 7);
  c.stroke();
  for (let i = 0; i < 12; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate((i * Math.PI) / 6); c.fillRect(-5, -110, 10, 24); c.restore(); }
  c.lineWidth = 10;
  c.beginPath();
  c.moveTo(w / 2 + 46, w / 2 + 30);
  c.lineTo(w / 2, w / 2);
  c.lineTo(w / 2 - 12, w / 2 - 88);
  c.stroke();
}, { glow: true });
function clocks(g, face, y, out, size) {
  for (let i = 0; i < 4; i++) {
    const clock = mesh(g, new THREE.PlaneGeometry(size, size), face, Math.sin((i * Math.PI) / 2) * out, y, Math.cos((i * Math.PI) / 2) * out);
    clock.rotation.y = (i * Math.PI) / 2;
  }
}

// The Royal Palace on Dam Square: +z looks over the square
function palace(g, p) {
  const X = 40, Z = 28, H = 26;
  box(g, p.stone, 0, 0, 0, X * 2, H, Z * 2);
  box(g, p.stone, 0, 0, 0, 28, H + 1, Z * 2 + 5);
  for (const s of [-1, 1]) {
    windows(g, p, { x0: -X + 2, x1: -15, y0: 5, rows: 4, step: 3.6, high: 3, w: 1.5, z: s * Z, frame: p.stone });
    windows(g, p, { x0: 15, x1: X - 2, y0: 5, rows: 4, step: 3.6, high: 3, w: 1.5, z: s * Z, frame: p.stone });
    windows(g, p, { x0: -13, x1: 13, y0: 5, rows: 4, step: 3.7, high: 3, w: 1.5, z: s * (Z + 2.5), frame: p.stone });
    windows(g, p, { x0: -Z + 2, x1: Z - 2, y0: 5, rows: 4, step: 3.6, high: 3, w: 1.5, z: s * X, side: true, frame: p.stone });
    for (let k = 0; k <= 8; k++) box(g, p.stone, -14 + k * 3.5, 4, s * (Z + 2.7), 0.8, H - 5, 0.6);
    const gable = new THREE.Shape([new THREE.Vector2(-15, 0), new THREE.Vector2(15, 0), new THREE.Vector2(0, 5.5)]);
    mesh(g, new THREE.ExtrudeGeometry(gable, { depth: 5, bevelEnabled: false }).translate(0, H + 1, s > 0 ? Z - 2.2 : -Z - 2.8), p.pale);
  }
  box(g, p.stone, 0, H - 0.6, 0, X * 2 + 1.4, 1.1, Z * 2 + 1.4);
  ridge(g, p.slate, 0, H + 0.5, 0, X * 2, Z * 2, 8, 20);
  cylinder(g, p.pale, 0, H + 6, 6, 6, 6.4, 5, 8);
  for (let k = 0; k < 8; k++) cylinder(g, p.pale, Math.cos((k / 8) * Math.PI * 2) * 4.9, H + 11, 6 + Math.sin((k / 8) * Math.PI * 2) * 4.9, 0.45, 0.5, 7, 10);
  cylinder(g, p.dark, 0, H + 11, 6, 3.7, 3.7, 7, 16);
  const dome = lathe(g, p.lead, [[5.8, H + 18], [5.6, H + 19.5], [4.6, H + 21.6], [2.6, H + 23.2], [1.1, H + 24], [0.9, H + 26], [0.1, H + 28.5]], 32);
  dome.position.z = 6;
}

// The National Monument: a white cone of 22 m on rings of steps, a wall curving behind it
function monument(g, p) {
  for (let k = 0; k < 4; k++) cylinder(g, p.white, 0, k * 0.24, 0, 11 - k * 1.5, 11 - k * 1.5, 0.26, 40);
  cylinder(g, p.white, 0, 0.9, 0, 1.0, 1.9, 20.6, 24);
  mesh(g, new THREE.SphereGeometry(1.0, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), p.white, 0, 21.5, 0);
  box(g, p.white, 0, 0.9, 2, 5.4, 3, 1.2);
  for (const x of [-1.6, 0, 1.6]) box(g, p.pale, x, 3.6, 2, 0.6, x ? 1.8 : 3.2, 0.6);
  mesh(g, new THREE.CylinderGeometry(8, 8, 3.4, 24, 1, true, Math.PI * 0.72, Math.PI * 0.56), doubleSided(surface(0xe9e6dc, 0, { floodlit: 0.2 })), 0, 2.4, 0);
}

// Centraal Station's middle: +z looks to the city, between two towers with a clock and a wind dial
function centraal(g, p) {
  const brick = p.brick;
  box(g, brick, 0, 0, 0, 40, 19, 24);
  box(g, brick, 0, 0, 0, 78, 15, 20);
  for (const s of [-1, 1]) {
    windows(g, p, { x0: s < 0 ? -38 : 21, x1: s < 0 ? -21 : 38, y0: 2, rows: 2, step: 4.2, high: 4, w: 2.2, z: 10 });
    ridge(g, p.slate, s * 29, 15, 0, 19, 20.6, 6);
    // A tower
    box(g, brick, s * 16, 0, 9, 8, 32, 8);
    for (const y of [10, 19, 24, 31.4]) box(g, p.pale, s * 16, y, 9, 8.4, 0.6, 8.4);
    for (const x of [-3.7, 3.7]) for (const z of [-3.7, 3.7]) cylinder(g, p.pale, s * 16 + x, 0, 9 + z, 0.6, 0.6, 34, 8);
    mesh(g, new THREE.ConeGeometry(5.6, 10, 4).rotateY(Math.PI / 4), p.slate, s * 16, 37.4, 9);
    const dial = mesh(g, new THREE.PlaneGeometry(4.8, 4.8), clockFace(s < 0 ? '#f1ead6' : '#223a5a', s < 0 ? '#20242a' : '#e8c25a'), s * 16, 27.8, 13.1);
    dial.rotation.y = 0;
  }
  const gable = new THREE.Shape([new THREE.Vector2(-12, 0), new THREE.Vector2(12, 0), new THREE.Vector2(0, 9)]);
  mesh(g, new THREE.ExtrudeGeometry(gable, { depth: 24, bevelEnabled: false }).translate(0, 19, -12), p.slate);
  mesh(g, new THREE.ExtrudeGeometry(gable, { depth: 0.8, bevelEnabled: false }).translate(0, 19, 12), brick);
  for (let k = -1; k <= 1; k++) {
    box(g, p.pale, k * 7, 5.6, 12.1, 5.6, 11.4, 0.2);
    box(g, p.dark, k * 7, 6, 12.2, 4.8, 9, 0.2);
    mesh(g, new THREE.CircleGeometry(2.4, 24, 0, Math.PI), p.dark, k * 7, 15, 12.33);
    box(g, p.dark, k * 7, 0, 12.2, 3.6, 4.4, 0.2);
  }
  for (const y of [5, 17.4]) box(g, p.pale, 0, y, 12.2, 24.4, 0.5, 0.5);
}

// The Westerkerk, 87 m: a brick shaft, two storeys of columns and the blue imperial crown
function westerkerk(g, p) {
  box(g, p.brick, 0, 0, 18, 26, 15, 46);
  for (const s of [-1, 1]) windows(g, p, { x0: -4, x1: 40, y0: 4, rows: 1, step: 7.2, high: 8.6, w: 2.8, z: s * 13, side: true });
  const roof = ridge(g, p.slate, 0, 15, 18, 46, 26, 12, 3);
  roof.rotation.y = Math.PI / 2;
  const T = -10;
  box(g, p.brick, 0, 0, T, 10, 42, 10);
  for (const y of [14, 27, 41.4]) box(g, p.pale, 0, y, T, 10.8, 0.8, 10.8);
  const tower = new THREE.Group();
  tower.position.z = T;
  g.add(tower);
  clocks(tower, clockFace(), 37, 5.06, 4.6);
  let y = 42.2;
  for (const [w, h] of [[8.4, 11], [6.6, 10]]) {
    box(tower, p.dark, 0, y, 0, w * 0.6, h, w * 0.6);
    for (const a of [-0.44, -0.16, 0.16, 0.44]) for (const s of [-0.44, 0.44]) { cylinder(tower, p.pale, a * w, y, s * w, 0.34, 0.38, h, 8); cylinder(tower, p.pale, s * w, y, a * w, 0.34, 0.38, h, 8); }
    box(tower, p.lead, 0, y + h, 0, w + 0.8, 1, w + 0.8);
    y += h + 1;
  }
  box(tower, p.pale, 0, y, 0, 4.6, 7, 4.6);
  box(tower, p.lead, 0, y + 7, 0, 5.4, 0.7, 5.4);
  lathe(tower, p.blue, [[1.6, y + 7.7], [2.6, y + 9], [2.7, y + 10.4], [1.9, y + 12], [0.7, y + 12.8]], 24);
  for (let k = 0; k < 8; k++) mesh(tower, new THREE.SphereGeometry(0.34, 8, 6), p.gold, Math.cos((k / 8) * Math.PI * 2) * 2.65, y + 10.2, Math.sin((k / 8) * Math.PI * 2) * 2.65);
  mesh(tower, new THREE.SphereGeometry(0.75, 12, 8), p.gold, 0, y + 13.4, 0);
  cylinder(tower, p.gold, 0, y + 14, 0, 0.05, 0.1, 4.6, 6);
}

// The Rijksmuseum: +z looks over the canal; a passage runs through its middle
function rijksmuseum(g, p) {
  const X = 60, Z = 34;
  for (const s of [-1, 1]) {
    box(g, p.brick, s * 34, 0, 0, 52, 19, Z * 2);
    ridge(g, p.slate, s * 34, 19, Z - 9, 52, 18, 9);
    ridge(g, p.slate, s * 34, 19, -Z + 9, 52, 18, 9);
    const end = ridge(g, p.slate, s * (X - 9), 19, 0, Z * 2, 18, 9);
    end.rotation.y = Math.PI / 2;
    for (const z of [-Z, Z]) {
      windows(g, p, { x0: s < 0 ? -X + 7 : 17, x1: s < 0 ? -17 : X - 7, y0: 2.2, rows: 1, step: 4.6, high: 3.4, w: 1.8, z });
      windows(g, p, { x0: s < 0 ? -X + 7 : 17, x1: s < 0 ? -17 : X - 7, y0: 8.6, rows: 1, step: 4.6, high: 7, w: 2.2, z });
      // Corner pavilions and the two towers over the passage
      for (const [x, w, h, r] of [[s * (X - 4), 11, 25, 11], [s * 12.5, 11, 36, 18]]) {
        box(g, p.brick, x, 0, z, w, h, w);
        for (const y of [7, 16.5, h - 0.7]) box(g, p.pale, x, y, z, w + 0.5, 0.7, w + 0.5);
        windows(g, p, { x0: x - w / 2 + 1, x1: x + w / 2 - 1, y0: h - 8, rows: 1, step: 2.8, high: 4.6, w: 1.4, z: z + Math.sign(z) * (w / 2) });
        mesh(g, new THREE.CylinderGeometry(w * 0.16, w * 0.72, r, 4, 1).rotateY(Math.PI / 4), p.slate, x, h + r / 2, z);
        cylinder(g, p.gold, x, h + r, z, 0.06, 0.14, 4, 6);
      }
    }
  }
  box(g, p.brick, 0, 8, 0, 16, 14, Z * 2);
  ridge(g, p.slate, 0, 22, 0, 16.4, Z * 2, 0.4);
  const spine = ridge(g, p.slate, 0, 22, 0, Z * 2, 15, 9);
  spine.rotation.y = Math.PI / 2;
  for (const z of [-Z, Z]) {
    const s = Math.sign(z), gable = new THREE.Shape([new THREE.Vector2(-7.4, 0), new THREE.Vector2(7.4, 0), new THREE.Vector2(0, 10)]);
    mesh(g, new THREE.ExtrudeGeometry(gable, { depth: 0.8, bevelEnabled: false }).translate(0, 22, z - 0.4), p.brick);
    for (let k = -1; k <= 1; k++) { box(g, p.pale, k * 4.4, 10.4, z + s * 0.1, 3.6, 10.6, 0.2); box(g, p.dark, k * 4.4, 10.8, z + s * 0.2, 2.9, 9.8, 0.2); }
  }
}

// A steeple on a brick tower: `top` m high
const steeple = (top, w, shaft) => (g, p) => {
  box(g, p.brick, 0, 0, 0, w, shaft, w);
  for (const y of [shaft * 0.5, shaft - 0.7]) box(g, p.pale, 0, y, 0, w + 0.7, 0.8, w + 0.7);
  clocks(g, clockFace(), shaft - w * 0.55, w / 2 + 0.06, w * 0.55);
  let y = shaft, r = w * 0.4;
  const rest = top - shaft;
  for (const share of [0.24, 0.18]) {
    const h = rest * share;
    cylinder(g, p.dark, 0, y, 0, r * 0.62, r * 0.62, h, 8);
    for (let k = 0; k < 8; k++) cylinder(g, p.pale, Math.cos((k / 8 + 0.0625) * Math.PI * 2) * r, y, Math.sin((k / 8 + 0.0625) * Math.PI * 2) * r, 0.24, 0.28, h, 8);
    cylinder(g, p.lead, 0, y + h, 0, r * 0.7, r * 1.25, rest * 0.05, 8);
    y += h + rest * 0.05;
    r *= 0.66;
  }
  lathe(g, p.lead, [[r * 0.9, y], [r * 1.25, y + rest * 0.05], [r * 0.8, y + rest * 0.12], [r * 0.3, y + rest * 0.2], [0.12, y + rest * 0.38]], 16);
  mesh(g, new THREE.SphereGeometry(0.5, 10, 8), p.gold, 0, y + rest * 0.4, 0);
  cylinder(g, p.gold, 0, y + rest * 0.4, 0, 0.05, 0.08, 3.4, 6);
};

// The Skinny Bridge over the Amstel: white portals and balance beams over the street; x runs along it
function magereBrug(g, p) {
  for (const s of [-1, 1]) {
    for (const z of [-2.7, 2.7]) {
      box(g, p.white, s * 7, 0, z, 0.55, 8.4, 0.5);
      beam(g, p.white, [s * 13, 7, z], [s * 0.6, 9.4, z], 0.22);
      beam(g, p.white, [s * 0.9, 9.2, z], [s * 0.9, 0.2, z], 0.07);
      beam(g, p.white, [s * 7, 5.6, z], [s * 5, 8.3, z], 0.12);
    }
    for (const [x, y, w] of [[7, 8.2, 0.55], [7, 6.2, 0.35], [13, 6.6, 1.5], [0.6, 9.2, 0.35]]) box(g, p.white, s * x, y, 0, w, 0.55, 5.9);
  }
  for (const z of [-3.2, 3.2]) {
    box(g, p.white, 0, 1, z, 78, 0.1, 0.1);
    for (let k = -19; k <= 19; k++) box(g, p.white, k * 2, 0, z, 0.08, 1.05, 0.08);
    for (let k = -18; k <= 18; k++) mesh(g, new THREE.SphereGeometry(0.1, 6, 5), p.gold, k * 2.1, 1.16, z);
  }
}

const SITES = [
  [palace, 52.37315, 4.89140, 1.45, [[0, 0, 40, 28, 30]]],
  [monument, 52.37281, 4.89372, 1.45 + Math.PI, [[0, 0, 2.4, 2.4, 22]]],
  [centraal, 52.37880, 4.90030, -0.42, [[0, 0, 39, 12, 19]]],
  [westerkerk, 52.37445, 4.88385, Math.PI / 2 + 0.05, [[0, 18, 13, 23, 20], [0, -10, 5, 5, 80]]],
  [rijksmuseum, 52.35998, 4.88520, 2.36, [[-34, 0, 26, 34, 24], [34, 0, 26, 34, 24]]],
  [magereBrug, 52.36362, 4.90245, 0.12, []],
  [steeple(41, 7, 22), 52.36685, 4.89325, 0.5, [[0, 0, 3.5, 3.5, 36]]],
  [steeple(67, 8, 34), 52.37435, 4.89765, 0.1, [[0, 0, 4, 4, 58]]],
  [steeple(68, 7.5, 33), 52.37005, 4.90050, 0.6, [[0, 0, 3.8, 3.8, 58]]]
];

// ---- Houseboats, moored along both quays between the bridges ----
function houseboat([hullHex, cabinHex, roofHex], long, garden) {
  const parts = [];
  const put = (w, h, d, x, y, z, hex, lit = 0) => {
    const geometry = new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed(), c = new THREE.Color(hex), n = geometry.attributes.position.count;
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    geometry.setAttribute('lit', new THREE.Float32BufferAttribute(new Array(n).fill(lit), 1));
    geometry.deleteAttribute('uv');
    parts.push(geometry);
  };
  put(4.3, 1.1, long, 0, -0.5, 0, hullHex);
  put(3.9, 0.14, long * 0.98, 0, 0.6, 0, 0x6a5a48);
  put(3.5, 1.75, long * 0.72, 0, 0.7, -long * 0.08, cabinHex);
  put(3.8, 0.14, long * 0.75, 0, 2.45, -long * 0.08, roofHex);
  const n = Math.floor((long * 0.66) / 2.2);
  for (let k = 0; k < n; k++) for (const x of [-1.77, 1.77]) { put(0.06, 0.95, 1.35, x, 1.15, -long * 0.08 + (k - (n - 1) / 2) * 2.2, 0xe9e6dc); put(0.08, 0.8, 1.2, x, 1.22, -long * 0.08 + (k - (n - 1) / 2) * 2.2, 0x26333a, 1); }
  if (garden) for (let k = 0; k < 6; k++) put(0.5, 0.5 + (k % 3) * 0.2, 0.5, -1.4 + (k % 3) * 1.4, 0.72, long * 0.33 + Math.floor(k / 3) * 1.2, [0x4a7a3a, 0x5f8a42, 0xc9557b][k % 3]);
  else put(1.1, 0.4, 2, 0, 2.55, -long * 0.2, 0x4f7a3f);
  return mergeGeometries(parts);
}
function houseboats(group, config) {
  const kinds = [houseboat([0x22282b, 0x4a5f52, 0x2b2f31], 17, true), houseboat([0x5c2a22, 0xd9cfb8, 0x3a3d3f], 14, false), houseboat([0x1d3348, 0x7a4a30, 0x55595a], 19, true)], sites = [[], [], []];
  const inside = (ring, x, z) => { let hit = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit; } return hit; };
  const dry = (x, z) => config.land.some(({ outer, holes }) => inside(outer, x, z) && !holes.some((h) => inside(h, x, z)));
  const bridges = config.links.filter((l) => l.bridge);
  const underBridge = (x, z) => bridges.some((l) => l.pts.some((a, i) => {
    const b = l.pts[i + 1];
    if (!b) return false;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < l.w / 2 + 13;
  }));
  for (const name of ['Prinsengracht', 'Keizersgracht', 'Brouwersgracht', 'Singel', 'Amstel', 'Oudeschans', 'Bloemgracht']) {
    const line = CANALS[name].map(([lat, lon]) => config.project(lat, lon));
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], length = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
      for (let s = 12; s < length - 10; s += 22) for (const side of [-1, 1]) {
        const x = a.x + ux * s, z = a.z + uz * s, h = hashPos(x, side, z);
        if (h > (name === 'Prinsengracht' || name === 'Brouwersgracht' ? 0.62 : 0.34)) continue;
        // Out from the middle to the quay
        let quay = 0;
        while (quay < 60 && !dry(x - uz * side * quay, z + ux * side * quay)) quay += 0.5;
        if (quay < 8.5 || quay >= 60) continue;
        const o = side * (quay - 3), px = x - uz * o, pz = z + ux * o;
        if (underBridge(px, pz) || [-10, 10].some((d) => dry(px + ux * d, pz + uz * d) || dry(px + ux * d - uz * side * 1.6, pz + uz * d + ux * side * 1.6))) continue;
        sites[Math.floor(h * 97) % 3].push([px, pz, Math.atan2(ux, uz) + (h * 1000 % 2 < 1 ? 0 : Math.PI)]);
      }
    }
  }
  const material = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7 });
  sites.forEach((list, k) => {
    if (!list.length) return;
    const boats = new THREE.InstancedMesh(kinds[k], material, list.length), m = new THREE.Matrix4();
    list.forEach(([x, z, yaw], i) => boats.setMatrixAt(i, m.makeRotationY(yaw).setPosition(x, -2.2, z)));
    boats.castShadow = boats.receiveShadow = true;
    boats.name = 'Houseboats';
    boats.computeBoundingSphere();
    group.add(boats);
  });
}

export function buildLandmarks(scene, config) {
  const built = placeLandmarks(scene, config, SITES, createPalette());
  houseboats(scene.getObjectByName('Landmarks'), config);
  return built;
}
