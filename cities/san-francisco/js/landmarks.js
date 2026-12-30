import * as THREE from 'three/webgpu';
import { createCurtainWallMaterial } from '../../../engine/city/tsl-materials.js';
import { mesh, box, cylinder, beam, tube, lathe, canvasMaterial } from '../../open-city/modelling.js';
import { surface, placeLandmarks, alongStreet } from '../../open-city/landmarks.js';

// San Francisco's landmarks at their mapped places (tools/city/cities/san-francisco.mjs leaves out what stands there),
// and its two bridges beyond the edge of the map

const createPalette = () => ({
  white: surface(0xe9e4d8, 0, { floodlit: 0.16 }),
  quartz: surface(0xe6e2d8, 0, { floodlit: 0.1 }),
  granite: surface(0xcfc9bb, 0, { floodlit: 0.22 }),
  dark: surface(0x20272b, 0.2, { roughness: 0.25, floodlit: 0.25, glow: 0xffd79a }),
  gold: surface(0xb8892f, 0.7, { roughness: 0.35, floodlit: 0.5 }),
  dome: surface(0x7f8f8c, 0.3, { roughness: 0.5, floodlit: 0.18 }),
  steel: surface(0xb9c0c4, 0.5, { roughness: 0.35 }),
  orange: surface(0xb5402a, 0.1, { roughness: 0.6, floodlit: 0.4, glow: 0xff8a50 }),
  grey: surface(0xaab2b6, 0.2, { roughness: 0.55, floodlit: 0.35 }),
  asphalt: surface(0x4a4c4e),
  pier: surface(0x9a968c),
  rock: surface(0x6f675a, 0, { grain: 0.4 }),
  lamp: surface(0xf6f1e4, 0, { floodlit: 1.6, glow: 0xfff1d8 }),
  ribbons: createCurtainWallMaterial({ glassTint: 0x2c3940, frameTint: 0xe8e4da, windowWidth: 1.7, floorHeight: 3.9, litProbability: 0.5, warmth: 0.6, reflectivity: 0.7, seed: 9.7 }),
  glass: createCurtainWallMaterial({ glassTint: 0x54707f, frameTint: 0xdde2e4, windowWidth: 1.6, floorHeight: 4.2, litProbability: 0.6, warmth: 0.5, reflectivity: 0.95, seed: 27.1 })
});

// A surface through rings of points of the same count, one over another: [{ y, ring: [[x, z], ...] }]
function loft(g, material, levels, lid = true) {
  const position = [];
  const n = levels[0].ring.length;
  const at = (k, i) => { const [x, z] = levels[k].ring[i % n]; return [x, levels[k].y, z]; };
  for (let k = 0; k + 1 < levels.length; k++) {
    for (let i = 0; i < n; i++) position.push(...at(k, i), ...at(k + 1, i), ...at(k + 1, i + 1), ...at(k, i), ...at(k + 1, i + 1), ...at(k, i + 1));
  }
  const last = levels.length - 1;
  if (lid) for (let i = 1; i + 1 < n; i++) position.push(...at(last, 0), ...at(last, i + 1), ...at(last, i));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return mesh(g, geometry, material);
}
const square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]];

// 260 m: 48 storeys leaning in to a spire, on a base of slanting struts, with a wing on either side for its lifts
function pyramid(g, p) {
  const R = 26, FOOT = 14, SHOULDER = 200, half = (y) => R * (1 - y / 262);
  for (const [ux, uz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    for (let k = -2; k < 2; k++) {
      const a = (k + 0.5) * R * 0.46, low = R + 0.6, high = half(FOOT);
      for (const s of [-1, 1]) {
        const from = [ux * low - uz * (a + s * R * 0.23), 0, uz * low + ux * (a + s * R * 0.23)];
        beam(g, p.quartz, from, [ux * high - uz * a, FOOT, uz * high + ux * a], 0.75);
      }
    }
  }
  box(g, p.dark, 0, 0, 0, 34, FOOT, 34);
  loft(g, p.ribbons, [{ y: FOOT, ring: square(half(FOOT)) }, { y: SHOULDER, ring: square(half(SHOULDER)) }]);
  loft(g, p.white, [{ y: SHOULDER, ring: square(half(SHOULDER) + 0.15) }, { y: 260, ring: square(0.35) }]);
  for (const s of [-1, 1]) {
    const w = 3.2;
    loft(g, p.white, [112, 150, 196, 214].map((y, i) => {
      const inner = half(y) * 0.6, outer = i === 3 ? inner + 0.2 : half(112) + 0.8;
      return { y, ring: s > 0 ? [[inner, -w], [outer, -w], [outer, w], [inner, w]] : [[-outer, -w], [-inner, -w], [-inner, w], [-outer, w]] };
    }));
  }
  mesh(g, new THREE.SphereGeometry(0.9, 12, 8), p.lamp, 0, 260, 0);
}

// Salesforce Tower, 326 m: a square with round corners that closes in towards an open crown
function salesforce(g, p) {
  const plan = (r) => Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5);
    return [c * r * k, s * r * k];
  });
  const radius = (y) => 25 * (1 - 0.42 * Math.max(0, (y - 90) / 236) ** 2.2);
  const levels = [0, 90, 130, 165, 195, 225, 250, 272, 292].map((y) => ({ y, ring: plan(radius(y)) }));
  loft(g, p.glass, levels);
  loft(g, p.lamp, [{ y: 292, ring: plan(radius(292) * 0.86) }, { y: 318, ring: plan(radius(318) * 0.86) }]);
  for (let i = 0; i < 40; i++) {
    const points = [0, 90, 165, 225, 272, 300, 326].map((y) => { const [x, z] = plan(radius(y) + 0.25)[i]; return [x, y, z]; });
    if (i % 2 === 0) for (let k = 0; k + 1 < points.length; k++) beam(g, p.steel, points[k], points[k + 1], 0.22);
  }
  for (const y of [296, 302, 308, 314, 320, 326]) {
    const ring = plan(radius(y) + 0.25).map(([x, z]) => new THREE.Vector3(x, y, z));
    mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 80, 0.24, 5, true), p.steel);
  }
}

// Coit Tower, 64 m of fluted concrete
function coit(g, p) {
  box(g, p.white, 0, 0, 0, 19, 7.5, 19);
  box(g, p.white, 0, 7.5, 0, 16, 1.4, 16);
  for (const s of [-1, 1]) box(g, p.dark, 0, 0, s * 9.52, 3, 5, 0.1);
  const FLUTES = 24, ring = (r) => Array.from({ length: FLUTES * 4 }, (_, i) => {
    const a = (i / (FLUTES * 4)) * Math.PI * 2, d = r - 0.42 * Math.abs(Math.sin((i / 4) * Math.PI));
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  loft(g, p.white, [{ y: 8, ring: ring(5.6) }, { y: 50, ring: ring(5.2) }]);
  cylinder(g, p.white, 0, 50, 0, 5.45, 5.3, 1.2, 40);
  cylinder(g, p.dark, 0, 51, 0, 4.4, 4.4, 9.5, 32);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, pier = box(g, p.white, Math.cos(a) * 4.85, 51, Math.sin(a) * 4.85, 1, 8, 0.95);
    pier.rotation.y = -a;
  }
  cylinder(g, p.white, 0, 58.2, 0, 5.45, 5.45, 2.2, 40);
  cylinder(g, p.white, 0, 60.4, 0, 4.5, 4.5, 3.4, 32);
}

const clockFace = () => canvasMaterial(256, 256, (c, w) => {
  c.fillStyle = '#cfc9bb';
  c.fillRect(0, 0, w, w);
  c.fillStyle = '#f6f1e0';
  c.beginPath();
  c.arc(w / 2, w / 2, 118, 0, 7);
  c.fill();
  c.strokeStyle = c.fillStyle = '#1b1d20';
  for (let i = 0; i < 12; i++) {
    c.save();
    c.translate(w / 2, w / 2);
    c.rotate((i * Math.PI) / 6);
    c.fillRect(-5, -110, 10, 26);
    c.restore();
  }
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(w / 2 - 44, w / 2 - 34);
  c.lineTo(w / 2, w / 2);
  c.lineTo(w / 2 + 14, w / 2 - 90);
  c.stroke();
}, { glow: true });

// The Ferry Building's clock tower, 75 m, after Seville's Giralda; its long halls are the map's
function ferryTower(g, p) {
  box(g, p.granite, 0, 0, 0, 10, 41, 10);
  for (const x of [-4.4, 4.4]) for (const z of [-4.4, 4.4]) box(g, p.granite, x, 0, z, 1.6, 41.5, 1.6);
  for (const y of [20, 25, 30]) for (const [x, z, w, d] of [[0, 5.04, 1.2, 0.1], [0, -5.04, 1.2, 0.1], [5.04, 0, 0.1, 1.2], [-5.04, 0, 0.1, 1.2]]) box(g, p.dark, x, y, z, w, 3, d);
  const face = clockFace();
  for (let i = 0; i < 4; i++) {
    const clock = mesh(g, new THREE.CircleGeometry(3.4, 40), face, Math.sin((i * Math.PI) / 2) * 5.12, 37, Math.cos((i * Math.PI) / 2) * 5.12);
    clock.rotation.y = (i * Math.PI) / 2;
  }
  let y = 41;
  for (const [w, h, open] of [[11, 1, 0], [8, 9, 1], [8.8, 0.9, 0], [6, 7, 1], [6.7, 0.8, 0], [4, 5.5, 1], [4.6, 0.7, 0]]) {
    if (!open) box(g, p.granite, 0, y, 0, w, h, w);
    else {
      box(g, p.dark, 0, y, 0, w * 0.55, h, w * 0.55);
      for (const a of [-0.44, -0.15, 0.15, 0.44]) for (const s of [-0.44, 0.44]) {
        box(g, p.granite, a * w, y, s * w, w * 0.1, h, w * 0.1);
        box(g, p.granite, s * w, y, a * w, w * 0.1, h, w * 0.1);
      }
    }
    y += h;
  }
  lathe(g, p.granite, [[2, y], [1.9, y + 1.5], [1.1, y + 2.8], [0.5, y + 3.4], [0.12, y + 4]], 20);
  cylinder(g, p.steel, 0, y + 4, 0, 0.06, 0.1, 5, 6);
}

// City Hall: two colonnaded wings and a dome of 94 m, gilded
function cityHall(g, p) {
  const LONG = 60, DEEP = 40;
  box(g, p.granite, 0, 0, 0, LONG * 2, 6.5, DEEP * 2);
  box(g, p.dark, 0, 6.5, 0, LONG * 2 - 5, 13.5, DEEP * 2 - 5);
  box(g, p.granite, 0, 20, 0, LONG * 2 + 1, 2.4, DEEP * 2 + 1);
  box(g, p.granite, 0, 22.4, 0, LONG * 2 - 4, 3.6, DEEP * 2 - 4);
  box(g, p.dome, 0, 26, 0, LONG * 2 - 10, 1, DEEP * 2 - 10);
  for (let k = 0; k <= 26; k++) for (const s of [-1, 1]) cylinder(g, p.granite, -LONG + 1.6 + (k * (LONG * 2 - 3.2)) / 26, 6.5, s * (DEEP - 1.2), 0.62, 0.72, 13.5, 12);
  for (let k = 0; k <= 16; k++) for (const s of [-1, 1]) cylinder(g, p.granite, s * (LONG - 1.2), 6.5, -DEEP + 1.6 + (k * (DEEP * 2 - 3.2)) / 16, 0.62, 0.72, 13.5, 12);
  for (const s of [-1, 1]) { // porticoes
    box(g, p.granite, 0, 0, s * (DEEP + 2.5), 34, 6.5, 7);
    for (let k = 0; k < 8; k++) cylinder(g, p.granite, -14 + k * 4, 6.5, s * (DEEP + 4.6), 0.75, 0.85, 13.5, 14);
    box(g, p.granite, 0, 20, s * (DEEP + 2.5), 34, 2.4, 7);
    const gable = new THREE.Shape([new THREE.Vector2(-17, 0), new THREE.Vector2(17, 0), new THREE.Vector2(0, 5.4)]);
    mesh(g, new THREE.ExtrudeGeometry(gable, { depth: 7, bevelEnabled: false }).translate(0, 22.4, s > 0 ? DEEP - 1 : -DEEP - 6), p.granite);
  }
  box(g, p.granite, 0, 26, 0, 36, 7, 36);
  cylinder(g, p.granite, 0, 33, 0, 15, 15.6, 3, 40);
  cylinder(g, p.dark, 0, 36, 0, 12.4, 12.4, 13, 32);
  for (let k = 0; k < 24; k++) cylinder(g, p.granite, Math.cos((k / 24) * Math.PI * 2) * 14, 36, Math.sin((k / 24) * Math.PI * 2) * 14, 0.6, 0.7, 11.5, 10);
  cylinder(g, p.granite, 0, 47.5, 0, 15, 15, 1.8, 40);
  cylinder(g, p.granite, 0, 49.3, 0, 13, 13.4, 4.4, 40);
  const profile = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 1.36; return [Math.cos(a) * 13, 53.7 + Math.sin(a) * 18.5]; });
  lathe(g, p.dome, profile, 48);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    tube(g, p.gold, profile.filter((_, i) => i % 3 === 0).map(([r, y]) => [Math.cos(a) * (r + 0.1), y, Math.sin(a) * (r + 0.1)]), 0.3, 12);
  }
  cylinder(g, p.gold, 0, 71.6, 0, 3.6, 3.9, 1.2, 24);
  for (let k = 0; k < 8; k++) cylinder(g, p.gold, Math.cos((k / 8) * Math.PI * 2) * 2.6, 72.8, Math.sin((k / 8) * Math.PI * 2) * 2.6, 0.32, 0.36, 7, 8);
  cylinder(g, p.dark, 0, 72.8, 0, 1.8, 1.8, 7, 12);
  lathe(g, p.gold, [[3.2, 79.8], [2.6, 81.6], [1.2, 83.4], [0.5, 86], [0.25, 90], [0.06, 94]], 20);
}

// One of the seven sisters of Steiner Street: a gabled front over a bay window, steps and a porch
const LADIES = [[0xdfe4d6, 0x5f7f74], [0xe9d9a6, 0x8a5a3a], [0xb9cbd6, 0xf2efe6], [0xe7c3b0, 0x7d4a4a], [0xcfd8b8, 0x55704f], [0xc9bfd6, 0x5a4a78], [0xefe3c4, 0x3f6278]];
const lady = ([wall, trim], i) => (g, p) => {
  const paint = surface(wall, 0, { grain: 0.06, floodlit: 0.05 }), edge = surface(trim, 0, { grain: 0.06 }), white = surface(0xf4f0e6, 0, { grain: 0.05 }), shingle = surface(0x5a4d46, 0, { grain: 0.3 });
  const W = 3.7, D = 8, H = 9.6, front = D;
  box(g, edge, 0, -3, 0, W * 2, 4.6, D * 2);
  box(g, paint, 0, 1.6, 0, W * 2, H - 1.6, D * 2);
  const gable = new THREE.Shape([new THREE.Vector2(-W - 0.35, 0), new THREE.Vector2(W + 0.35, 0), new THREE.Vector2(0, 5)]);
  mesh(g, new THREE.ExtrudeGeometry(gable, { depth: D * 2 - 0.4, bevelEnabled: false }).translate(0, H, -D), paint);
  for (const s of [-1, 1]) { // the roof over it
    const slope = Math.hypot(W + 0.35, 5), roof = box(g, shingle, 0, 0, 0, slope + 0.5, 0.18, D * 2 + 0.9);
    roof.position.set(s * (W + 0.35) / 2, H + 2.62, 0.15);
    roof.rotation.z = -s * Math.atan2(5, W + 0.35);
    const verge = box(g, white, 0, 0, 0, slope + 0.5, 0.42, 0.16);
    verge.position.set(s * (W + 0.35) / 2, H + 2.42, front + 0.42);
    verge.rotation.z = roof.rotation.z;
  }
  const windows = (x, y, z, w, h, turn = 0) => {
    const c = Math.cos(turn), q = Math.sin(turn);
    const put = (material, u, v, width, height, out, thick) => {
      const m = box(g, material, x + u * c + out * q, y + v, z - u * q + out * c, width, height, thick);
      m.rotation.y = turn;
    };
    put(white, 0, -0.16, w + 0.34, h + 0.36, 0.02, 0.1);
    put(p.dark, 0, 0, w, h, 0.06, 0.08);
    put(white, 0, h / 2 - 0.03, w, 0.07, 0.09, 0.08);
    put(edge, 0, h + 0.2, w + 0.5, 0.16, 0.08, 0.26);
  };
  // Bay on one side, porch on the other
  const side = -1, bx = side * 1.75, out = 1.15;
  const plan = [[-1.75, front - 0.2], [-1.05, front + out], [1.05, front + out], [1.75, front - 0.2]].map(([u, v]) => [bx + u, v]);
  loft(g, paint, [{ y: 0, ring: plan }, { y: 8.6, ring: plan }]);
  const eave = plan.map(([u, v]) => [bx + (u - bx) * 1.12, v + (v > front ? 0.18 : 0)]);
  for (const y of [1.5, 4.75, 8.45]) loft(g, y > 8 ? white : edge, [{ y, ring: eave }, { y: y + 0.32, ring: eave }]);
  for (const y of [2.3, 5.6]) {
    windows(bx, y, front + out, 1.25, 2);
    for (const s of [-1, 1]) windows(bx + s * 1.42, y, front + out / 2 + 0.06, 0.72, 2, s * 1.09);
  }
  windows(-side * 1.9, 5.6, front, 1.15, 2);
  windows(0, H + 0.7, front - 0.38, 1.5, 1.7);
  // Porch and steps
  const px = -side * 1.9;
  box(g, p.dark, px, 1.6, front, 1.5, 2.6, 0.1);
  for (const s of [-0.95, 0.95]) cylinder(g, white, px + s, 1.6, front + 1.5, 0.1, 0.12, 2.8, 10);
  box(g, white, px, 4.4, front + 0.8, 2.4, 0.35, 1.8);
  box(g, edge, px, 4.75, front + 0.8, 2.1, 0.25, 1.6);
  for (let k = 0; k < 8; k++) box(g, p.pier, px, -1.2, front + 0.9 + k * 0.32, 1.8, 2.8 - k * 0.35, 1.8 - k * 0.02);
  if (i % 2) box(g, white, 0, H + 3, front - 0.36, 0.7, 0.7, 0.1);
};

// A suspension bridge along z, its middle at 0: towers at ±span / 2, a deck `deck` m up
function suspension(g, paint, p, { span, side, height, deck, width, sag = 7, spacing = 30 }) {
  const cable = (z) => {
    const t = Math.abs(z) / (span / 2);
    if (t <= 1) return deck + sag + (height - deck - sag) * t * t;
    const s = (Math.abs(z) - span / 2) / side;
    return height + (deck + 2 - height) * s - 14 * Math.sin(s * Math.PI) * 0.6;
  };
  const end = span / 2 + side;
  box(g, paint, 0, deck - 7, 0, width, 1, end * 2);
  box(g, p.asphalt, 0, deck - 1, 0, width, 1, end * 2);
  for (const x of [-width / 2, width / 2]) {
    box(g, paint, x, deck - 7, 0, 0.8, 8.2, 0.8);
    box(g, paint, x, deck - 0.6, 0, 0.7, 1.8, end * 2);
    for (let z = -end; z < end; z += 18) { beam(g, paint, [x, deck - 6.6, z], [x, deck - 1, z + 9], 0.32); beam(g, paint, [x, deck - 1, z + 9], [x, deck - 6.6, z + 18], 0.32); }
    const points = [];
    for (let k = -40; k <= 40; k++) points.push([x, cable((k / 40) * end), (k / 40) * end]);
    for (let k = 0; k < 80; k++) beam(g, paint, points[k], points[k + 1], 0.7);
    for (let z = -end + spacing; z < end; z += spacing) if (cable(z) > deck + 3) beam(g, paint, [x, deck, z], [x, cable(z), z], 0.16);
  }
  for (const z of [-span / 2, span / 2]) {
    box(g, p.pier, 0, -5, z, width + 18, 16, 26);
    let y = 11;
    for (const [to, w] of [[deck, 7.6], [deck + (height - deck) * 0.28, 7], [deck + (height - deck) * 0.54, 6.2], [deck + (height - deck) * 0.78, 5.4], [height, 4.8]]) {
      for (const x of [-width / 2, width / 2]) box(g, paint, x, y, z, w, to - y, w * 1.5);
      box(g, paint, 0, to - 5, z, width, 5, w * 1.1);
      y = to;
    }
    for (const x of [-width / 2, width / 2]) { box(g, paint, x, height, z, 5.6, 2, 9); mesh(g, new THREE.SphereGeometry(1, 8, 6), p.lamp, x, height + 3, z); }
  }
}

// 2,737 m from Fort Point to Marin, in international orange
function goldenGate(g, p) {
  suspension(g, p.orange, p, { span: 1280, side: 343, height: 227, deck: 67, width: 27, spacing: 32 });
  for (const s of [-1, 1]) {
    box(g, p.asphalt, 0, 63, s * 1080, 27, 3, 400);
    for (let k = 0; k < 8; k++) for (const x of [-10, 10]) box(g, p.orange, x, 0, s * (930 + k * 46), 3, 63, 3);
  }
}

// The Bay Bridge's western crossing, out from Rincon Hill to Yerba Buena: two suspension bridges end to end
function bayBridge(g, p) {
  for (const z of [-705, 705]) {
    const half = new THREE.Group();
    half.position.z = z;
    g.add(half);
    suspension(half, p.grey, p, { span: 704, side: 352, height: 152, deck: 62, width: 20, spacing: 24 });
  }
  box(g, p.pier, 0, -5, 0, 60, 72, 28);
}

// Alcatraz: a rock with the cell house and the lighthouse on it
function alcatraz(g, p) {
  const ring = (r, s) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, k = 1 + 0.16 * Math.sin(i * 2.7 + s) + 0.08 * Math.sin(i * 5.1); return [Math.cos(a) * r * 1.9 * k, Math.sin(a) * r * k]; });
  loft(g, p.rock, [{ y: -4, ring: ring(108, 0) }, { y: 9, ring: ring(97, 0.3) }, { y: 22, ring: ring(76, 0.5) }, { y: 34, ring: ring(52, 0.8) }]);
  box(g, p.white, 0, 33, 0, 128, 15, 36);
  for (let k = 0; k < 16; k++) for (const s of [-1, 1]) box(g, p.dark, -58 + k * 7.7, 36, s * 18.05, 2.4, 9, 0.2);
  box(g, p.white, 122, 15, 30, 50, 13, 16);
  box(g, p.white, -118, 14, -20, 60, 12, 14);
  cylinder(g, p.white, 72, 33, 22, 1.7, 2.3, 25, 10);
  mesh(g, new THREE.SphereGeometry(1.8, 10, 8), p.lamp, 72, 59.5, 22);
  cylinder(g, p.steel, -96, 14, 24, 5, 5, 30, 16);
}

const STEINER = { lat: 37.77628, lon: -122.43283, dx: -1.06, dz: -7.52 }; // m from one of the ladies to the next
const SITES = [
  [pyramid, 37.79517, -122.40279, -0.16, [[0, 0, 24, 24, 90], [0, 0, 12, 12, 200]]],
  [salesforce, 37.78977, -122.39690, 0.78, [[0, 0, 24, 24, 326]]],
  [coit, 37.80238, -122.40582, 0, [[0, 0, 9.5, 9.5, 9], [0, 0, 5.4, 5.4, 64]]],
  [ferryTower, 37.79554, -122.39345, 0.78, [[0, 0, 5.2, 5.2, 75]]],
  [cityHall, 37.77927, -122.41924, (config, x, z) => alongStreet(config, x + 90, z) + Math.PI / 2, [[0, 0, 60, 40, 27], [0, 0, 15, 15, 72]]],
  ...LADIES.map((colours, i) => [lady(colours, i), STEINER.lat - ((i - 3) * STEINER.dz) / 110990, STEINER.lon + ((i - 3) * STEINER.dx) / 88000, Math.atan2(-0.99, 0.141), [[0, 0, 3.7, 8, 14]]]),
  [goldenGate, 37.81975, -122.47855, 0.12, []],
  [bayBridge, 37.7990, -122.3780, 2.47, []],
  [alcatraz, 37.8267, -122.4230, 0.72, []]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());
