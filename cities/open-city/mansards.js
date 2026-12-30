import * as THREE from 'three/webgpu';
import { Fn, attribute, color, float, fract, hash, instanceIndex, max, mix, normalLocal, positionLocal, positionWorld, smoothstep, step, uv, fwidth } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityUniforms, noise2D } from '../../engine/city/tsl-materials.js';
import { mulberry32 } from '../../engine/shared/random.js';
import { addChunks } from './ground.js';

// The roofs of Paris: zinc or slate leaning back from the street over the cornice, dormers in it, flat on top, and
// chimney stacks with their rows of clay pots on the walls between the houses

const LEAN = 1.35; // m that the slope goes in over its height
const DORMER_EVERY = 2.6; // m
const SLATE = [0x515b66, 0x5b656f, 0x474f59], ZINC = [0x8b969d, 0x97a1a6, 0x808b93];

/**
 * A ring drawn in from the sides that face a street, clockwise or not, or null where it is too narrow or too crooked:
 * `insets` in metres, one per side (from its point i to the next)
 */
function insetRing(ring, insets) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  const way = Math.sign(area), n = ring.length;
  const sides = ring.map((a, i) => {
    const b = ring[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    const nx = -uz * way, nz = ux * way; // into the house
    return { ux, uz, nx, nz, x: a.x + nx * insets[i], z: a.z + nz * insets[i], d: insets[i] };
  });
  const out = ring.map((p, i) => {
    const s = sides[(i + n - 1) % n], t = sides[i];
    const cross = s.ux * t.uz - s.uz * t.ux;
    if (Math.abs(cross) < 0.12) {
      const d = Math.max(s.d, t.d);
      return { x: p.x + t.nx * d, z: p.z + t.nz * d };
    }
    const k = ((t.x - s.x) * t.uz - (t.z - s.z) * t.ux) / cross;
    return { x: s.x + s.ux * k, z: s.z + s.uz * k };
  });
  let left = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) left += out[j].x * out[i].z - out[i].x * out[j].z;
  if (Math.sign(left) !== way || Math.abs(left) < Math.abs(area) * 0.35) return null;
  for (let i = 0; i < n; i++) {
    if (Math.hypot(out[i].x - ring[i].x, out[i].z - ring[i].z) > LEAN * 2.6) return null;
    const a = ring[i], b = ring[(i + 1) % n], c = out[i], d = out[(i + 1) % n];
    if ((b.x - a.x) * (d.x - c.x) + (b.z - a.z) * (d.z - c.z) < 0) return null; // a side turned inside out
  }
  return out;
}

function roofMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0.25 });
  const across = uv().x.div(0.62);
  material.colorNode = Fn(() => {
    const seam = smoothstep(0.47, 0.5, fract(across).sub(0.5).abs()).mul(smoothstep(0.5, 0.12, fwidth(across))).mul(0.3);
    const weather = noise2D(positionWorld.xz.mul(0.5).add(positionWorld.y)).mul(0.24).add(0.86);
    return attribute('color', 'vec3').mul(weather).mul(seam.oneMinus());
  })();
  return material;
}

// A dormer 1.15 m wide in front of the slope, its window lit in some of them; z: out to the street
function dormerGeometry() {
  return mergeGeometries([
    new THREE.BoxGeometry(1.15, 1.72, 1.1).translate(0, 0.86, -0.45),
    new THREE.CylinderGeometry(0.66, 0.66, 1.25, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.42, 1).translate(0, 1.72, -0.42)
  ].map((g) => g.toNonIndexed()));
}
function dormerMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.45 });
  const p = positionLocal;
  const face = step(0.5, normalLocal.z).mul(step(p.y, 1.72));
  const window = face.mul(step(p.x.abs(), 0.4)).mul(step(0.22, p.y)).mul(step(p.y, 1.56));
  const bars = max(step(p.x.abs(), 0.035), step(p.y.sub(1.05).abs(), 0.025));
  const pane = window.mul(bars.oneMinus());
  const lit = step(0.6, hash(instanceIndex));
  const shell = mix(color(0x77828a), color(0xdcd6c6), face);
  material.colorNode = mix(mix(shell, color(0xe9e6dc), window), color(0x1b2329), pane);
  material.emissiveNode = color(0xffc879).mul(pane).mul(lit).mul(smoothstep(0.5, 1.2, cityUniforms.uInteriorGlow)).mul(0.75);
  material.roughnessNode = mix(float(0.6), float(0.15), pane);
  return material;
}

// 2.6 m of chimney stack with a row of pots
function chimneyGeometry() {
  const paint = (g, hex) => {
    const flat = g.toNonIndexed(), c = new THREE.Color(hex), colours = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < colours.length; i += 3) c.toArray(colours, i);
    flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    return flat;
  };
  return mergeGeometries([
    paint(new THREE.BoxGeometry(2.6, 2, 0.5).translate(0, 1, 0), 0xb9ab92),
    paint(new THREE.BoxGeometry(2.76, 0.14, 0.64).translate(0, 2.05, 0), 0xa89a82),
    ...[-1, -0.5, 0, 0.5, 1].map((x) => paint(new THREE.CylinderGeometry(0.1, 0.13, 0.55, 7).translate(x, 2.38, 0), 0xa8573a))
  ]);
}

/**
 * `houses`: { ring, holes, eaves (m), rise, tone, seed, paint }; `isParty(x, z, height)`: whether a neighbour as high stands there.
 * A house that can't have one is left with a flat roof.
 */
export function buildMansards(group, houses, isParty) {
  const slopes = [], gables = [], dormers = [], chimneys = [];
  const m = new THREE.Matrix4(), turn = new THREE.Matrix4();
  const stand = (list, x, y, z, yaw) => list.push(turn.makeRotationY(yaw).setPosition(x, y, z).clone());
  for (const { ring, holes, eaves, rise, tone, seed, paint } of houses) {
    const rand = mulberry32(seed ^ 0x9a215);
    const n = ring.length;
    let area = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) area += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
    const way = Math.sign(area);
    const sides = ring.map((a, i) => {
      const b = ring[(i + 1) % n], length = Math.hypot(b.x - a.x, b.z - a.z);
      const ox = ((b.z - a.z) / (length || 1)) * way, oz = (-(b.x - a.x) / (length || 1)) * way; // out of the house
      const at = (t) => isParty(a.x + (b.x - a.x) * t + ox * 0.7, a.z + (b.z - a.z) * t + oz * 0.7, eaves);
      return { a, b, length, ox, oz, party: length < 0.5 || (at(0.5) && (length < 6 || at(0.2) || at(0.8))) };
    });
    const top = insetRing(ring, sides.map((s) => (s.party ? 0 : LEAN)));
    if (!top) continue;
    const y0 = eaves + 0.22, y1 = y0 + rise;
    const slate = new THREE.Color(SLATE[Math.floor(tone * 3)]), zinc = new THREE.Color(ZINC[Math.floor((tone * 7) % 3)]);
    const wall = new THREE.Color(paint[0], paint[1], paint[2]).multiplyScalar(0.8);
    const quad = (list, a, b, c, d, tint, length, outwards = way > 0) => {
      // Seen from outside, whichever way round the ring goes
      const [p, q, r, s] = outwards ? [a, b, c, d] : [b, a, d, c];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([p.x, y0, p.z, r.x, y1, r.z, q.x, y0, q.z, p.x, y0, p.z, s.x, y1, s.z, r.x, y1, r.z], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, length, rise, length, 0, 0, 0, 0, rise, length, rise], 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => tint.toArray()).flat(), 3));
      g.computeVertexNormals();
      list.push(g);
    };
    sides.forEach(({ a, b, length, ox, oz, party }, i) => {
      if (length < 0.2) return;
      quad(party ? gables : slopes, a, b, top[(i + 1) % n], top[i], party ? wall : slate, length);
      const yaw = Math.atan2(ox, oz);
      if (party) {
        if (length < 5 || rand() < 0.35) return;
        // The stack stands along the wall, a little way in
        const t = 0.3 + rand() * 0.4;
        stand(chimneys, a.x + (b.x - a.x) * t - ox * 0.3, y1 - 0.5, a.z + (b.z - a.z) * t - oz * 0.3, yaw);
        return;
      }
      const count = Math.floor((length - 1.4) / DORMER_EVERY);
      for (let k = 0; k < count; k++) {
        const s = length / 2 + (k - (count - 1) / 2) * DORMER_EVERY;
        const x = a.x + ((b.x - a.x) * s) / length, z = a.z + ((b.z - a.z) * s) / length;
        stand(dormers, x - ox * 0.42, y0 + 0.55, z - oz * 0.42, yaw);
      }
    });
    // Courtyards go straight up
    for (const hole of holes) {
      let turned = 0;
      for (let i = 0, j = hole.length - 1; i < hole.length; j = i++) turned += hole[j].x * hole[i].z - hole[i].x * hole[j].z;
      hole.forEach((a, i) => {
        const b = hole[(i + 1) % hole.length];
        quad(gables, a, b, b, a, wall, Math.hypot(b.x - a.x, b.z - a.z), turned < 0);
      });
    }
    // Flat on top
    const flat = (points) => points.map((p) => new THREE.Vector2(p.x, p.z));
    const faces = THREE.ShapeUtils.triangulateShape(flat(top), holes.map(flat));
    const corners = [top, ...holes].flat();
    const position = [], tints = [], at = [];
    for (const f of faces) {
      const [p, q, r] = f.map((k) => corners[k]);
      const up = (q.z - p.z) * (r.x - p.x) - (q.x - p.x) * (r.z - p.z) > 0 ? [p, q, r] : [p, r, q];
      for (const v of up) { position.push(v.x, y1, v.z); tints.push(...zinc.toArray()); at.push(v.x, v.z); }
    }
    const lid = new THREE.BufferGeometry();
    lid.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    lid.setAttribute('uv', new THREE.Float32BufferAttribute(at, 2));
    lid.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
    lid.computeVertexNormals();
    slopes.push(lid);
  }
  if (!slopes.length) return;
  addChunks(group, slopes, roofMaterial(), { castShadow: true, keep: ['uv', 'color'] });
  addChunks(group, gables, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9 }), { castShadow: true, keep: ['color'] });
  const instances = (geometry, material, matrices, cull) => {
    if (!matrices.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, m.copy(matrix)));
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.userData.cullDistance = cull;
    group.add(mesh);
  };
  instances(dormerGeometry(), dormerMaterial(), dormers, 520);
  instances(chimneyGeometry(), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 }), chimneys, 700);
}
