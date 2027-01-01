import * as THREE from 'three/webgpu';
import { abs, color, float, fwidth, mix, sin, smoothstep, uv } from 'three/tsl';
import { mesh, box, cylinder, beam, batchStatic } from '../../open-city/modelling.js';
import { surface, placeLandmarks } from '../../open-city/landmarks.js';
import { groundAt } from '../../../engine/shared/terrain.js';
import { hashPos } from '../../../engine/shared/random.js';

// Rio's landmarks at their mapped places (tools/city/cities/rio.mjs leaves out what stands there), the cable car up the Sugarloaf, the
// waves in the pavement of the Avenida Atlântica and the sunshades on the beaches

const doubleSided = (material) => Object.assign(material, { side: THREE.DoubleSide });
const createPalette = () => ({
  soapstone: surface(0xd6d5c9, 0, { roughness: 0.7, grain: 0.1, floodlit: 1.1, glow: 0xf0f4ff }),
  granite: surface(0x4a4744, 0, { floodlit: 0.2 }),
  white: surface(0xf1eee5, 0, { floodlit: 0.4 }),
  dark: surface(0x252c31, 0.2, { roughness: 0.25, floodlit: 0.5, glow: 0xffd79a }),
  concrete: surface(0xb7b3aa, 0, { floodlit: 0.1 }),
  steel: surface(0x80888c, 0.4, { floodlit: 0.1 }),
  red: surface(0xc8322a, 0.1, { roughness: 0.4 }),
  glass: surface(0x9fc0c8, 0.6, { roughness: 0.12, floodlit: 0.7, glow: 0xffe0a8 })
});

// Christ the Redeemer: 30 m of soapstone with its arms 28 m wide, on a pedestal of 8 m; +z is the way it looks
function christ(parent, p) {
  const g = new THREE.Group();
  g.position.y = 3.5; // Clear the high side of the sampled summit.
  parent.add(g);
  cylinder(g, p.granite, 0, -14, 0, 17, 21, 14, 28);
  cylinder(g, p.concrete, 0, 0, 0, 15.5, 16.5, 0.6, 36);
  const rim = (i, y) => [15.2 * Math.cos(i * Math.PI / 18), y, 15.2 * Math.sin(i * Math.PI / 18)];
  for (let i = 0; i < 36; i++) {
    beam(g, p.steel, rim(i, 0.5), rim(i, 1.7), 0.08);
    beam(g, p.steel, rim(i, 1.7), rim(i + 1, 1.7), 0.08);
  }
  for (const y of [0.6, 6.9]) box(g, p.granite, 0, y, 0, 9.5, 0.4, 9.5);
  box(g, p.granite, 0, 0, 0, 9, 8, 9);
  box(g, p.soapstone, 0, 7.6, 0, 9.6, 0.7, 9.6);
  // The robe: folds falling from the shoulders, as rings of points
  const rings = [[8, 3.6, 3.1, 0.34], [11, 3.3, 2.8, 0.32], [16, 2.9, 2.4, 0.26], [22, 2.75, 2.2, 0.18], [27, 3.0, 2.15, 0.12], [30, 3.3, 2.05, 0.06], [32, 2.8, 1.8, 0.03], [33.4, 1.3, 1.2, 0]], N = 40, position = [];
  const at = ([y, w, d, fold], i) => { const a = (i / N) * Math.PI * 2, r = 1 + fold * 0.35 * Math.cos(a * 11); return [Math.cos(a) * w * r, y, Math.sin(a) * d * r]; };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < N; i++) for (const q of [at(rings[k], i), at(rings[k + 1], i + 1), at(rings[k], i + 1), at(rings[k], i), at(rings[k + 1], i), at(rings[k + 1], i + 1)]) position.push(...q);
  const robe = new THREE.BufferGeometry();
  robe.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  robe.computeVertexNormals();
  mesh(g, robe, doubleSided(p.soapstone));
  // Arms with their wide sleeves
  for (const s of [-1, 1]) {
    const arm = new THREE.CylinderGeometry(0.75, 1.75, 11, 16).rotateZ((-s * Math.PI) / 2).scale(1, 1.15, 0.8);
    mesh(g, arm, p.soapstone, s * 7.6, 30.4, 0);
    mesh(g, new THREE.BoxGeometry(4.5, 2.6, 1.2), p.soapstone, s * 6.4, 28.9, 0);
    mesh(g, new THREE.SphereGeometry(0.75, 12, 8).scale(1.5, 0.75, 0.45), p.soapstone, s * 13.4, 30.4, 0);
  }
  mesh(g, new THREE.SphereGeometry(1.55, 20, 16).scale(0.92, 1.25, 1.05), p.soapstone, 0, 35.9, 0.25);
  mesh(g, new THREE.SphereGeometry(1.75, 18, 14).scale(1, 1.25, 0.95), p.soapstone, 0, 35.5, -0.35);
  mesh(g, new THREE.ConeGeometry(0.7, 1.7, 12).rotateX(Math.PI), p.soapstone, 0, 34, 0.9);
  cylinder(g, p.soapstone, 0, 32.8, 0, 1.0, 1.5, 1.8, 14);
}

// The Copacabana Palace of 1923; +z looks over the avenue to the sea
function palace(g, p) {
  const W = 68, D = 26, H = 29;
  box(g, p.white, 0, 0, 0, W, H, D);
  box(g, p.white, 0, 0, 12, 24, H + 3, 6);
  for (const s of [-1, 1]) box(g, p.white, (s * (W - 11)) / 2, 0, 12, 11, H + 1.5, 6);
  for (let r = 0; r < 7; r++) for (let k = 0; k < 19; k++) {
    const x = -W / 2 + 2.3 + k * ((W - 4.6) / 18), near = Math.abs(x) < 12 || Math.abs(x) > W / 2 - 11;
    box(g, p.dark, x, 5.6 + r * 3.4, near ? 15.05 : 13.05, 1.5, 2.2, 0.14);
    if (r % 3 === 1) box(g, p.white, x, 5.2 + r * 3.4, near ? 15.5 : 13.5, 2.5, 0.9, 0.9);
  }
  for (const [y, h] of [[4.6, 0.6], [15.4, 0.4], [H - 1.2, 1.3]]) { box(g, p.white, 0, y, 0, W + 1, h, D + 1); box(g, p.white, 0, y, 12, 25, h, 7.4); }
  for (let k = 0; k < 9; k++) { const x = -W / 2 + 6 + k * 7; box(g, p.dark, x, 0, 15.2, 3.6, 4, 0.1); mesh(g, new THREE.CircleGeometry(1.8, 16, 0, Math.PI), p.dark, x, 3.6, 15.4); }
  box(g, p.white, 0, 0, 21, W, 4.4, 9);
  for (let k = 0; k <= 34; k++) box(g, p.white, -W / 2 + k * 2, 4.4, 25.2, 0.3, 0.9, 0.3);
  box(g, p.white, 0, 5.2, 25.2, W, 0.2, 0.5);
}

// `rise` m above the rock, so that the cars clear its shoulder
const station = (rise) => (g, p) => {
  box(g, p.concrete, 0, -7, 0, 26, 9 + rise, 20);
  box(g, p.glass, 0, rise + 2, 0, 22, 4.4, 15);
  box(g, p.white, 0, rise + 6.4, 0, 27, 0.9, 20);
  for (const x of [-10, 10]) for (const z of [-7, 7]) box(g, p.white, x, rise + 2, z, 0.7, 4.4, 0.7);
};

const STOPS = [[-22.95540, -43.16690, 0], [-22.95265, -43.16505, 13], [-22.94890, -43.15660, 7]];

/** The two spans of the cable car, a cabin on each side passing half way */
function cableCar(scene, config, p) {
  const stops = STOPS.map(([lat, lon, rise]) => { const { x, z } = config.project(lat, lon); return new THREE.Vector3(x, groundAt(x, z) + rise + 9, z); });
  const wires = new THREE.Group(), cabins = [];
  wires.name = 'CableCarLines';
  stops.slice(0, 2).forEach((from, i) => {
    const to = stops[i + 1], flat = new THREE.Vector3(to.x - from.x, 0, to.z - from.z), side = new THREE.Vector3(-flat.z, 0, flat.x).normalize(), sag = flat.length() * 0.018;
    const line = (t, o) => new THREE.Vector3().lerpVectors(from, to, t).addScaledVector(side, o).setY(from.y + (to.y - from.y) * t - sag * 4 * t * (1 - t));
    for (const o of [-4.6, -3.4, 3.4, 4.6]) for (let k = 0; k < 24; k++) beam(wires, p.steel, line(k / 24, o).toArray(), line((k + 1) / 24, o).toArray(), 0.09);
    for (const s of [-1, 1]) {
      const cabin = new THREE.Group();
      cabin.name = 'CableCarCabin';
      const body = new THREE.CapsuleGeometry(1.75, 2.8, 6, 16).rotateX(Math.PI / 2);
      mesh(cabin, body, p.glass, 0, -4.4, 0);
      box(cabin, p.red, 0, -5.9, 0, 3, 0.9, 5.6);
      box(cabin, p.white, 0, -2.75, 0, 2.6, 0.24, 5);
      beam(cabin, p.steel, [0, -2.6, 0], [0, 0.2, 0], 0.14);
      box(cabin, p.steel, 0, 0, 0, 1.6, 0.3, 3);
      batchStatic(cabin);
      cabin.rotation.y = Math.atan2(flat.x, flat.z);
      scene.add(cabin);
      cabins.push((elapsed) => {
        // Three minutes there with a wait at either end
        const u = (elapsed / 95 + i * 0.4) % 2, t = THREE.MathUtils.smootherstep(u < 1 ? u : 2 - u, 0.06, 0.94);
        cabin.position.copy(line(s > 0 ? t : 1 - t, s * 4));
        cabin.updateMatrixWorld(true);
      });
    }
  });
  batchStatic(wires);
  scene.add(wires);
  return (elapsed) => cabins.forEach((move) => move(elapsed));
}

/** Black and white stones laid in waves along the beach side of the avenue */
function promenade(scene, config) {
  const beach = config.GEO.beaches.map((flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]));
  const toSand = (x, z) => { let best = Infinity; for (const ring of beach) for (const [bx, bz] of ring) best = Math.min(best, Math.hypot(bx - x, bz - z)); return best; };
  const position = [], tex = [], normal = [], Y = 0.255;
  for (const l of config.links) {
    if (l.level !== 0 || !/^Avenida (Atlântica|Vieira Souto|Delfim Moreira)$/.test(l.name)) continue;
    let s = 0;
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const a = l.pts[i], b = l.pts[i + 1], length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 0.5) continue;
      const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, probe = l.w / 2 + 14;
      const side = toSand(mx - uz * probe, mz + ux * probe) < toSand(mx + uz * probe, mz - ux * probe) ? 1 : -1;
      const steps = Math.max(1, Math.round(length / 4)), at = (t, o) => { const x = a.x + ux * t - uz * o * side, z = a.z + uz * t + ux * o * side; return [x, groundAt(x, z) + Y, z]; };
      for (let k = 0; k < steps; k++) {
        const t0 = (k / steps) * length, t1 = ((k + 1) / steps) * length;
        for (let row = 0; row < 3; row++) {
          const o0 = l.w / 2 + 0.6 + row * 1.7, o1 = o0 + 1.7;
          const [cx, , cz] = at((t0 + t1) / 2, (o0 + o1) / 2);
          if (!config.blockAt(cx, cz)) continue;
          const quad = [[t0, o0], [t0, o1], [t1, o1], [t1, o0]];
          if (side < 0) quad.reverse();
          for (const q of [0, 1, 2, 0, 2, 3]) { const [t, o] = quad[q]; position.push(...at(t, o)); tex.push(s + t, o - l.w / 2 - 0.6); normal.push(0, 1, 0); }
        }
      }
      s += length;
    }
  }
  if (!position.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  const wave = uv().y.add(sin(uv().x.mul((Math.PI * 2) / 4.4)).mul(0.52)), band = abs(wave.div(1.7).fract().sub(0.5)).mul(2), blur = fwidth(wave).mul(1.3).max(0.02);
  const dark = mix(smoothstep(float(0.5).sub(blur), float(0.5).add(blur), band), float(0.5), smoothstep(0.35, 1.1, blur));
  material.colorNode = mix(color(0xe9e4d6), color(0x2a2a2a), dark);
  const waves = new THREE.Mesh(geometry, material);
  waves.name = 'Promenade';
  waves.receiveShadow = true;
  waves.userData.cullDistance = 1500;
  scene.add(waves);
}

/** Sunshades in the colours of the stalls that rent them */
function sunshades(scene, config) {
  const HUES = [0xd8322a, 0xf2b81c, 0x1f7fc0, 0x2f8f4a, 0xf1ede2, 0xe8731f].map((hex) => new THREE.Color(hex)), spots = [];
  const inside = (ring, x, z) => { let hit = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if ((ring[i + 1] > z) !== (ring[j + 1] > z) && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) hit = !hit; return hit; };
  for (const ring of config.GEO.beaches) {
    const xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2);
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 7) for (let z = Math.min(...zs); z < Math.max(...zs); z += 7) {
      const px = x + hashPos(x, 1, z) * 5, pz = z + hashPos(z, 2, x) * 5;
      if (hashPos(px, 3, pz) < 0.3 && inside(ring, px, pz)) spots.push([px, pz]);
    }
  }
  const top = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 0.45, 8, 1, true).translate(0, 2.2, 0), new THREE.MeshStandardNodeMaterial({ roughness: 0.8, side: THREE.DoubleSide }), spots.length);
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5).translate(0, 1.1, 0), new THREE.MeshStandardNodeMaterial({ color: 0xe9e6dc, roughness: 0.6 }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  spots.forEach(([x, z], i) => {
    m.compose(new THREE.Vector3(x, groundAt(x, z) + 0.2, z), q.setFromEuler(e.set((hashPos(x, 5, z) - 0.5) * 0.3, hashPos(x, 6, z) * 6, 0)), new THREE.Vector3(1, 1, 1));
    top.setMatrixAt(i, m);
    pole.setMatrixAt(i, m);
    top.setColorAt(i, HUES[Math.floor(hashPos(Math.round(x / 45), 7, Math.round(z / 45)) * HUES.length)]);
  });
  top.castShadow = true;
  for (const part of [top, pole]) { part.name = 'Sunshades'; part.userData.cullDistance = 900; part.receiveShadow = true; scene.add(part); }
}

const bearing = (degrees) => { const a = (degrees * Math.PI) / 180; return Math.atan2(Math.sin(a), -Math.cos(a)); };
const SITES = [
  [christ, -22.95192, -43.21049, bearing(93), [[0, 0, 5, 5, 42], [0, 0, 14, 1.5, 36, 31]]],
  [palace, -22.96705, -43.17925, bearing(150), [[0, 0, 34, 13, 29], [0, 18, 34, 7, 5]]],
  ...STOPS.map(([lat, lon, rise]) => [station(rise), lat, lon, bearing(35), [[0, 0, 13, 10, 7 + rise]]])
];
export function buildLandmarks(scene, config) {
  const p = createPalette(), built = placeLandmarks(scene, config, SITES, p), group = scene.getObjectByName('Landmarks');
  promenade(group, config);
  sunshades(group, config);
  const ride = cableCar(scene, config, p);
  return { ...built, update: (elapsed) => { built.update(elapsed); ride(elapsed); } };
}
