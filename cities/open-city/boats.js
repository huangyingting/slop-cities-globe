import * as THREE from 'three/webgpu';
import { mesh, box, cylinder, beam, batchStatic } from './modelling.js';
import { surface } from './landmarks.js';

// Boats on their rounds: each follows a loop of places on the water, bow first (+z), drawn at the waterline

const WATER = -2.2;

// A hull from its plan: pointed at the bow, and at the stern too when `ends` is 2
function hull(g, material, length, width, height, ends = 1, y = -0.6) {
  const shape = new THREE.Shape(), l = length / 2, w = width / 2;
  shape.moveTo(0, l);
  shape.quadraticCurveTo(w, l * 0.72, w, l * 0.35);
  shape.lineTo(w, ends === 2 ? -l * 0.35 : -l * 0.92);
  if (ends === 2) shape.quadraticCurveTo(w, -l * 0.72, 0, -l), shape.quadraticCurveTo(-w, -l * 0.72, -w, -l * 0.35);
  else shape.quadraticCurveTo(w * 0.9, -l, 0, -l), shape.quadraticCurveTo(-w * 0.9, -l, -w, -l * 0.92);
  shape.lineTo(-w, l * 0.35);
  shape.quadraticCurveTo(-w, l * 0.72, 0, l);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 8 });
  return mesh(g, geometry.rotateX(-Math.PI / 2).scale(1, 1, -1), material, 0, y, 0);
}
const windows = () => surface(0x26343c, 0.3, { roughness: 0.18, floodlit: 0.7, glow: 0xffdca0 });
const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });

/** Hong Kong's green and white Star Ferry, the same at either end */
export function starFerry(g) {
  const green = doubleSided(surface(0x1d5b3b)), white = surface(0xeeeadd, 0, { floodlit: 0.12 }), glass = windows();
  hull(g, green, 34, 9, 2.6, 2);
  box(g, white, 0, 2, 0, 7.6, 0.25, 26);
  box(g, glass, 0, 2.2, 0, 6.9, 1.5, 24);
  box(g, white, 0, 3.7, 0, 8.6, 0.3, 28);
  box(g, glass, 0, 4, 0, 6.6, 1.5, 21);
  box(g, white, 0, 5.5, 0, 8.4, 0.3, 26);
  for (let k = -5; k <= 5; k++) for (const x of [-4, 4]) { box(g, white, x, 2.2, k * 2.4, 0.16, 1.5, 0.16); box(g, white, x, 4, k * 2.2, 0.16, 1.5, 0.16); }
  for (const z of [-10, 10]) { box(g, white, 0, 5.8, z, 3.4, 1.7, 2.6); box(g, glass, 0, 6.4, z, 3.5, 0.7, 2.7); }
  cylinder(g, surface(0x20242a), 0, 5.8, 0, 0.9, 1, 3.4, 14);
  cylinder(g, white, 0, 7.3, 0, 0.93, 0.95, 0.8, 14);
}

/** A junk under red sails */
export function junk(g) {
  const glass = windows();
  const wood = doubleSided(surface(0x5f3a24, 0, { planks: true })), sail = doubleSided(surface(0xa8241d, 0, { roughness: 0.9, floodlit: 0.35, glow: 0xff5a3a })), spar = surface(0x3a2618);
  hull(g, wood, 24, 6.6, 2.8);
  box(g, wood, 0, 2, -8, 5.6, 2.6, 6);
  box(g, glass, 0, 2.4, -3.4, 4, 1.4, 4);
  for (const [z, height, width] of [[6.5, 11, 5.5], [0, 16, 8], [-8, 10, 5]]) {
    cylinder(g, spar, 0, 2, z, 0.12, 0.2, height + 2, 8);
    const shape = new THREE.Shape();
    shape.moveTo(-width * 0.35, 0);
    shape.lineTo(width * 0.6, 0.8);
    shape.quadraticCurveTo(width * 0.78, height * 0.55, width * 0.3, height);
    shape.lineTo(-width * 0.3, height * 0.86);
    shape.lineTo(-width * 0.35, 0);
    mesh(g, new THREE.ShapeGeometry(shape, 8).rotateY(-Math.PI / 2 + 0.35), sail, 0.15, 3.6, z);
    for (let k = 1; k < 6; k++) beam(g, spar, [0.3 + width * 0.12, 3.6 + (k * height) / 6, z + width * 0.32], [0.05 - width * 0.22, 3.6 + (k * height) / 6.6, z - width * 0.62], 0.06);
  }
}

/** A low, fast catamaran */
export function riverClipper(g) {
  const glass = windows();
  const white = surface(0xe9ecee, 0.1, { roughness: 0.35 }), blue = surface(0x1d3f7a, 0.1, { roughness: 0.4 });
  for (const x of [-3, 3]) { const h = hull(g, doubleSided(blue), 34, 2.2, 2.2); h.position.x = x; }
  box(g, white, 0, 1.4, -1, 8.4, 0.7, 31);
  box(g, glass, 0, 2.1, -1.5, 7.8, 1.5, 26);
  box(g, white, 0, 3.6, -2, 8.2, 0.35, 27);
  box(g, glass, 0, 3.9, 7, 4.6, 1.3, 4);
  box(g, white, 0, 5.2, 7, 4.9, 0.25, 4.6);
  beam(g, white, [0, 5.4, 6], [0, 7.6, 5], 0.09);
}

/** A glass-roofed boat of the Seine */
export function bateauMouche(g) {
  const glass = windows();
  const white = surface(0xeceae2, 0, { roughness: 0.5 }), orange = surface(0xe0742b);
  hull(g, doubleSided(white), 52, 8.6, 2);
  box(g, glass, 0, 1.4, -3, 7.8, 1.9, 36);
  box(g, white, 0, 3.3, -3, 8.2, 0.2, 37);
  for (let k = 0; k < 13; k++) for (const x of [-3.95, 3.95]) box(g, white, x, 1.4, -21 + k * 3, 0.14, 1.9, 0.14);
  for (let row = 0; row < 14; row++) for (const x of [-2.1, 2.1]) box(g, orange, x, 3.5, -19 + row * 2.3, 3, 0.75, 0.5);
  box(g, white, 0, 1.4, 18.5, 3.4, 2.7, 3.2);
  box(g, glass, 0, 2.9, 18.6, 3.5, 0.8, 3.3);
}

/** A Washington State ferry: white over green, with room for the cars */
export function carFerry(g) {
  const glass = windows();
  const white = surface(0xeceeea, 0, { roughness: 0.5, floodlit: 0.1 }), green = surface(0x1f6b4d), dark = surface(0x15191b);
  hull(g, doubleSided(green), 118, 24, 5, 2);
  box(g, white, 0, 4.4, 0, 23, 6.4, 88);
  for (const z of [-44.2, 44.2]) box(g, dark, 0, 4.6, z, 15, 4.6, 0.4);
  for (let k = -9; k <= 9; k++) for (const x of [-11.55, 11.55]) box(g, dark, x, 6.4, k * 4.4, 0.2, 2, 2.6);
  box(g, glass, 0, 10.8, 0, 21, 3, 78);
  box(g, white, 0, 13.8, 0, 23, 0.6, 82);
  box(g, green, 0, 10.2, 0, 23.3, 0.7, 84);
  for (const z of [-33, 33]) { box(g, white, 0, 14.4, z, 13, 3.4, 7); box(g, glass, 0, 15.6, z, 13.2, 1.4, 7.2); }
  for (const z of [-8, 8]) { cylinder(g, white, 0, 14.4, z, 2, 2.3, 8, 18); cylinder(g, green, 0, 19, z, 2.06, 2.1, 2, 18); }
}

/** A Sydney ferry: green and cream, the same at either end */
export function harbourFerry(g) {
  const green = doubleSided(surface(0x1f5a40)), cream = surface(0xf0e3b8, 0, { floodlit: 0.12 }), glass = windows();
  hull(g, green, 26, 8.4, 2.4, 2);
  box(g, cream, 0, 1.8, 0, 7.8, 0.9, 19);
  box(g, glass, 0, 2.7, 0, 7.4, 1.3, 18.4);
  for (let k = -5; k <= 5; k++) for (const x of [-3.75, 3.75]) box(g, cream, x, 2.7, k * 1.7, 0.16, 1.3, 0.35);
  box(g, cream, 0, 4, 0, 8.1, 0.35, 21);
  box(g, glass, 0, 4.35, 0, 5.6, 1.2, 9);
  box(g, cream, 0, 5.55, 0, 6.2, 0.3, 11);
  for (const z of [-7.2, 7.2]) { box(g, cream, 0, 4.35, z, 3.4, 2.1, 2.6); box(g, glass, 0, 5.2, z, 3.5, 0.8, 2.7); }
  box(g, green, 0, 5.85, 0, 1.8, 1.6, 2.6);
}

/** A low glass-roofed boat for tours of the canals */
export function canalBoat(g) {
  const glass = windows(), white = surface(0xe9eaea, 0, { roughness: 0.4 }), blue = surface(0x1d3f6e), red = surface(0xa82a26);
  hull(g, doubleSided(blue), 19, 4, 1.05, 1, -0.4);
  box(g, white, 0, 0.6, -1, 3.8, 0.16, 15);
  box(g, glass, 0, 0.74, -1, 3.5, 0.72, 14);
  for (let k = 0; k <= 7; k++) box(g, white, 0, 0.74, -8 + k * 2, 3.56, 0.74, 0.12);
  box(g, white, 0, 1.46, -1, 3.0, 0.07, 14.2);
  box(g, red, 0, 0.6, -9, 3.2, 0.5, 0.5);
}

/** An open wooden sloop */
export function sloop(g) {
  const wood = doubleSided(surface(0x7a4d2c, 0, { planks: true })), white = surface(0xefece2), seat = surface(0x2f4a5e);
  hull(g, wood, 7.6, 2.4, 0.85, 1, -0.3);
  box(g, white, 0, 0.5, -0.4, 2.3, 0.07, 6);
  for (const x of [-0.8, 0.8]) box(g, seat, x, 0.56, -0.9, 0.5, 0.2, 3.6);
  box(g, wood, 0, 0.56, 1.5, 1.1, 0.35, 1);
}

/** Istanbul's ferry: white, with a yellow funnel */
export function vapur(g) {
  const white = doubleSided(surface(0xf1efe8, 0, { roughness: 0.5, floodlit: 0.14 })), dark = doubleSided(surface(0x1d2c3a)), yellow = surface(0xe9b21c), glass = windows(), red = surface(0xb3261e);
  hull(g, dark, 58, 12, 2.2, 1);
  const upper = hull(g, white, 57, 11.8, 1.3, 1, 1.6);
  upper.scale.x = 0.99;
  box(g, glass, 0, 2.9, -2, 10.4, 1.7, 40);
  for (let k = -9; k <= 9; k++) for (const x of [-5.3, 5.3]) box(g, white, x, 2.9, -2 + k * 2.2, 0.16, 1.7, 0.5);
  box(g, white, 0, 4.6, -2, 11.4, 0.3, 44);
  box(g, glass, 0, 4.9, -3, 8.6, 1.7, 32);
  for (let k = -7; k <= 7; k++) for (const x of [-4.4, 4.4]) box(g, white, x, 4.9, -3 + k * 2.2, 0.16, 1.7, 0.5);
  box(g, white, 0, 6.6, -3, 10.4, 0.25, 37);
  box(g, white, 0, 6.8, 9, 6.4, 2.2, 4);
  box(g, glass, 0, 7.6, 9.1, 6.5, 0.9, 4.1);
  const funnel = cylinder(g, yellow, 0, 6.8, -5, 1.5, 1.8, 5, 18);
  funnel.scale.z = 1.4;
  cylinder(g, dark, 0, 11.6, -5, 1.45, 1.5, 0.7, 18).scale.z = 1.4;
  box(g, red, 0, 9.4, -2.85, 1.1, 1.1, 0.12);
  beam(g, white, [0, 6.8, 13], [0, 13, 12], 0.1);
  beam(g, white, [0, 6.8, -18], [0, 12, -19], 0.1);
}

/** A Huangpu cruise boat: three decks outlined in lights */
export function riverCruise(g) {
  const white = doubleSided(surface(0xe9e6df, 0, { roughness: 0.45, floodlit: 0.25 })), red = surface(0x9e2320, 0, { floodlit: 0.3, glow: 0xff7a50 }), glass = windows();
  const gold = surface(0xe8b24a, 0.2, { floodlit: 2.2, glow: 0xffc860 }), blue = surface(0x6fb8ff, 0, { floodlit: 2.4, glow: 0x5aa8ff });
  hull(g, white, 62, 13, 2.8, 1);
  [[12, 46, 0], [10.6, 40, -1], [8.8, 30, -2]].forEach(([w, d, z], k) => {
    const y = 2.4 + k * 3;
    box(g, glass, 0, y, z, w - 0.8, 2.5, d - 1);
    for (let i = 0; i <= d / 3; i++) for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) box(g, white, x, y, z - d / 2 + 0.6 + i * 3 * 0.96, 0.2, 2.5, 0.3);
    box(g, white, 0, y + 2.5, z, w, 0.3, d + 1);
    box(g, k % 2 ? blue : gold, 0, y + 2.62, z, w + 0.12, 0.12, d + 1.12);
  });
  // A little pavilion with turned-up eaves on the top deck
  for (const x of [-2.4, 2.4]) for (const z of [-7, -2]) box(g, red, x, 11.6, z, 0.3, 2.8, 0.3);
  mesh(g, new THREE.CylinderGeometry(1, 5.4, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.2), gold, 0, 15.4, -4.5);
  box(g, white, 0, 11.4, 8, 5, 2.2, 4);
  box(g, glass, 0, 12, 8.1, 5.1, 1, 4.1);
  box(g, gold, 0, 0.9, 0, 13.1, 0.14, 40);
}

/** Chicago's open-topped boat for architecture tours */
export function tourBoat(g) {
  const white = doubleSided(surface(0xf0f1ee, 0, { roughness: 0.45 })), blue = surface(0x1f4f8f), glass = windows(), seat = surface(0x2b5fa5);
  hull(g, white, 28, 7.4, 2, 1);
  box(g, blue, 0, 0.9, -1, 7.5, 0.3, 24);
  box(g, glass, 0, 1.4, -2, 6.4, 1.5, 19);
  box(g, white, 0, 2.9, -2, 7, 0.25, 22);
  for (let row = 0; row < 9; row++) for (const x of [-1.8, 1.8]) box(g, seat, x, 3.15, -11 + row * 1.9, 2.6, 0.75, 0.45);
  for (const x of [-3.4, 3.4]) box(g, white, x, 3.15, -3, 0.08, 1, 20);
  box(g, white, 0, 3.1, 8, 3, 1.9, 2.4);
  box(g, glass, 0, 3.9, 8.1, 3.1, 0.8, 2.5);
}

/** A round trip along a line of places and back, keeping `off` m to the right */
export const thereAndBack = (places, off) => {
  const KY = 111200, kx = 111320 * Math.cos((places[0][0] * Math.PI) / 180), line = [];
  places.forEach(([lat, lon], i) => {
    const next = places[i + 1];
    if (!next) { line.push([lat, lon]); return; }
    const parts = Math.max(1, Math.round(Math.hypot((next[0] - lat) * KY, (next[1] - lon) * kx) / 30));
    for (let k = 0; k < parts; k++) line.push([lat + ((next[0] - lat) * k) / parts, lon + ((next[1] - lon) * k) / parts]);
  });
  const side = (list) => list.slice(1, -1).map(([lat, lon], i) => {
    const a = list[i], b = list[i + 2], e = (b[1] - a[1]) * kx, n = (b[0] - a[0]) * KY, l = Math.hypot(e, n) || 1;
    return [lat - ((e / l) * off) / KY, lon + ((n / l) * off) / kx];
  });
  return [...side(line), ...side([...line].reverse())];
};

/** A sailing yacht */
export function yacht(g) {
  const white = doubleSided(surface(0xf2f3f0, 0, { roughness: 0.35 })), spar = surface(0xc9ced1, 0.5, { roughness: 0.35 });
  hull(g, white, 12, 3.4, 1.3);
  box(g, white, 0, 0.7, -0.5, 1.9, 0.6, 4);
  cylinder(g, spar, 0, 0.7, 0.8, 0.07, 0.09, 16, 8);
  const sail = (points) => mesh(g, new THREE.ShapeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)))).rotateY(-Math.PI / 2 + 0.2), white);
  sail([[-5.2, 2], [0.4, 2], [0.4, 16]]);
  sail([[1, 1.4], [5.2, 1.2], [0.9, 14]]);
}

/** A wooden bumboat with eyes painted on its bow */
export function bumboat(g) {
  const wood = doubleSided(surface(0x7a4a2a, 0, { planks: true })), red = surface(0xb02a22), roof = surface(0xc9a24a), white = surface(0xf2efe4), dark = surface(0x121416);
  const lantern = surface(0xd8382c, 0, { floodlit: 1.2, glow: 0xff6a3a });
  hull(g, wood, 13, 3.6, 1.7);
  box(g, red, 0, 1, 0, 3.7, 0.24, 9);
  for (const x of [-1.5, 1.5]) for (let k = -2; k <= 2; k++) box(g, red, x, 1.1, k * 1.7, 0.1, 1.7, 0.1);
  box(g, roof, 0, 2.8, 0, 3.7, 0.16, 8.4);
  for (const x of [-1.15, 1.15]) { const eye = cylinder(g, white, x, 0.55, 4.5, 0.34, 0.34, 0.1, 14); eye.rotation.set(0.2, 0, Math.PI / 2); const pupil = cylinder(g, dark, x * 1.09, 0.55, 4.52, 0.17, 0.17, 0.1, 12); pupil.rotation.set(0.2, 0, Math.PI / 2); }
  for (const x of [-1.6, 1.6]) for (let k = -2; k <= 2; k++) mesh(g, new THREE.SphereGeometry(0.17, 8, 6), lantern, x, 2.55, k * 1.7 + 0.85);
}

/** `fleet`: { model, path: [[latitude, longitude], ...] a loop, speed (m/s), count, phase: how far round
 * the first one starts (0..1) }. Returns update(elapsed). */
export function createBoats(scene, { project }, fleet) {
  const boats = [], at = new THREE.Vector3(), ahead = new THREE.Vector3();
  const group = new THREE.Group();
  group.name = 'Boats';
  for (const { model, path, speed, count = 1, phase = 0 } of fleet) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => { const { x, z } = project(...p); return new THREE.Vector3(x, 0, z); }), true, 'centripetal');
    const length = curve.getLength();
    for (let i = 0; i < count; i++) {
      const boat = new THREE.Group();
      model(boat);
      batchStatic(boat);
      group.add(boat);
      boats.push({ boat, curve, length, speed, start: i / count + phase, seed: i * 2.1 + path[0][0] });
    }
  }
  scene.add(group);
  const update = (elapsed) => {
    for (const { boat, curve, length, speed, start, seed } of boats) {
      const t = (start + (elapsed * speed) / length) % 1;
      curve.getPointAt(t, at);
      curve.getPointAt((t + 12 / length) % 1, ahead);
      boat.position.set(at.x, WATER + Math.sin(elapsed * 0.7 + seed) * 0.12, at.z);
      boat.rotation.set(Math.sin(elapsed * 0.5 + seed) * 0.008, Math.atan2(ahead.x - at.x, ahead.z - at.z), Math.sin(elapsed * 0.63 + seed) * 0.014);
      boat.updateMatrixWorld();
    }
  };
  update(0);
  return update;
}
