import * as THREE from 'three/webgpu';
import { abs, color, float, fract, fwidth, max, mix, normalWorldGeometry, positionWorld, smoothstep, uv, vec2 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2D, createWaterMaterial, createRoadSurfaceMaterial, createSidewalkMaterial, createCurbMaterial, createParkLawnMaterial } from '../../engine/city/tsl-materials.js';
import { groundAt, hasTerrain, layPolygon, drapeSurface, slopeAt } from '../../engine/shared/terrain.js';
import { decodeRings } from './decode.js';

// The ground of a city built from OpenStreetMap: water, land behind its quays, the roadway, curb islands with lawns
// inside, bridges, and the elevated highways with the lanes their traffic follows.

const SIDEWALK_Y = 0.22;
const CURB = 0.18; // the granite curb's width (m)
const LAWN_STYLES = new Set(['houses', 'housing', 'generic', 'midrise', 'lowrise', 'victorian']);
const DECK_RISE = 6.2; // m a level
const MAX_GRADE = 0.07;

const shapeOf = (outer, holes = []) => {
  const ring = (pts, path) => {
    pts.forEach((p, i) => (i ? path.lineTo(p.x, -p.z) : path.moveTo(p.x, -p.z)));
    path.closePath();
    return path;
  };
  const shape = ring(outer, new THREE.Shape());
  shape.holes = holes.map((h) => ring(h, new THREE.Path()));
  return shape;
};

/** A flat polygon at height y, facing up */
function flatPolygon(outer, y, holes) {
  return new THREE.ShapeGeometry(shapeOf(outer, holes), 1).rotateX(-Math.PI / 2).translate(0, y, 0);
}

// The same on the city's ground, over its hills if it has any
const lay = (outer, y, holes) => (hasTerrain() ? layPolygon(outer, y, holes) : flatPolygon(outer, y, holes));

// Steep lawns lie well over the pavement: both are only as exact as the slope is steep. But never over the sand of `beaches`.
function liftOnSlopes(geometry, beaches) {
  const at = geometry.attributes.position, slope = {};
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i);
    if (beaches.some((b) => nearRing(b, x, z, 25))) continue;
    slopeAt(x, z, slope);
    at.setY(i, at.getY(i) + 0.4 * THREE.MathUtils.smoothstep(Math.hypot(slope.x, slope.z), 0.1, 0.4));
  }
  return geometry;
}

/**
 * A flat geometry cut along a grid of `cell` m. Triangles kilometres long, as a whole city's roadway is made of,
 * interpolate their depth too coarsely for the markings 12 mm above them. `lines`: { x, z } (m, ascending) to cut it
 * along instead.
 */
function cutIntoCells(geometry, cell, lines = null) {
  const source = geometry.toNonIndexed().attributes.position;
  const y = source.getY(0);
  const clip = (polygon, axis, line, sign) => polygon.flatMap((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const da = (a[axis] - line) * sign, db = (b[axis] - line) * sign;
    const out = da >= 0 ? [a] : [];
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const [p, q] = a[axis] < b[axis] ? [a, b] : [b, a]; // the same point for both triangles that share an edge
      const t = (line - p[axis]) / (q[axis] - p[axis]);
      const point = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      point[axis] = line;
      out.push(point);
    }
    return out;
  });
  const slices = (polygon, axis) => {
    const values = polygon.map((p) => p[axis]);
    const low = Math.min(...values), high = Math.max(...values), out = [];
    const between = (from, to) => {
      const slice = clip(clip(polygon, axis, from, 1), axis, to, -1);
      if (slice.length > 2) out.push(slice);
    };
    if (lines) {
      const at = axis ? lines.z : lines.x;
      for (let i = 0; i + 1 < at.length; i++) if (at[i + 1] > low && at[i] < high) between(at[i], at[i + 1]);
    } else for (let i = Math.floor(low / cell); i < Math.ceil(high / cell); i++) between(i * cell, (i + 1) * cell);
    return out;
  };
  const position = [];
  for (let i = 0; i < source.count; i += 3) {
    const triangle = [0, 1, 2].map((k) => [source.getX(i + k), source.getZ(i + k)]);
    for (const row of slices(triangle, 0)) {
      for (const piece of slices(row, 1)) {
        for (let k = 2; k < piece.length; k++) for (const [x, z] of [piece[0], piece[k - 1], piece[k]]) position.push(x, y, z);
      }
    }
  }
  const cut = new THREE.BufferGeometry();
  cut.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  const normal = new Float32Array(position.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  cut.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return cut;
}

// Collects quads and triangles into one geometry
class Surface {
  constructor() { this.position = []; this.normal = []; }
  quad(a, b, c, d) { // anticlockwise seen from its front
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(...n) || 1;
    n = n.map((v) => v / l);
    for (const p of [a, b, c, a, c, d]) { this.position.push(...p); this.normal.push(...n); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    return drapeSurface(g);
  }
}

const signedArea = (pts) => {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j].x * pts[i].z - pts[i].x * pts[j].z;
  return a / 2;
};

// A ring moved `d` m towards its inside, corners mitred
function inset(pts, d) {
  const sign = Math.sign(signedArea(pts));
  const n = pts.length;
  const normals = pts.map((a, i) => {
    const b = pts[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (-(b.z - a.z) / l) * sign, z: ((b.x - a.x) / l) * sign };
  });
  return pts.map((p, i) => {
    const a = normals[(i + n - 1) % n], b = normals[i];
    const k = Math.min(1 / Math.max(1 + a.x * b.x + a.z * b.z, 0.4), 1.6) * d;
    return { x: p.x + (a.x + b.x) * k, z: p.z + (a.z + b.z) * k };
  });
}

// The block edges run with the sidewalk on their left in xz. Put inlets on the road side.
function drain(p, q, length, along) {
  const dx = (q.x - p.x) / length, dz = (q.z - p.z) / length;
  const plate = new THREE.PlaneGeometry(0.72, 0.4).rotateX(-Math.PI / 2).rotateY(-Math.atan2(dz, dx));
  plate.translate(p.x + dx * along + dz * 0.23, 0.012, p.z + dz * along - dx * 0.23);
  return drapeSurface(plate.toNonIndexed());
}

function drainMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0.65, roughness: 0.54 });
  const p = abs(uv().sub(0.5));
  const bar = abs(fract(uv().x.mul(12)).sub(0.5));
  const slot = smoothstep(0.32, 0.21, bar).mul(smoothstep(0.46, 0.43, p.x))
    .mul(smoothstep(0.41, 0.37, p.y)).mul(smoothstep(0.02, 0.05, p.y));
  const openings = mix(float(0.32), slot, smoothstep(0.09, 0.025, fwidth(uv().x)));
  mat.colorNode = mix(color(0x53504a), color(0x100f0d), openings);
  mat.roughnessNode = max(float(0.54), openings);
  return mat;
}

// Merged by 500 m cells, so that only those in view are drawn
function addChunks(group, geometries, material, { cell = 500, castShadow = false, keep = [], cull = 0 } = {}) {
  const cells = new Map();
  for (const g of geometries) {
    for (const key of Object.keys(g.attributes)) if (key !== 'position' && key !== 'normal' && !keep.includes(key)) g.deleteAttribute(key);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const key = `${Math.floor((min.x + max.x) / 2 / cell)},${Math.floor((min.z + max.z) / 2 / cell)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(g.index ? g.toNonIndexed() : g);
  }
  for (const list of cells.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.receiveShadow = true;
    mesh.castShadow = castShadow;
    if (cull) mesh.userData.cullDistance = cull;
    group.add(mesh);
  }
}

// Heights of the elevated streets' ends: up at their level, and down to the ground where they meet a street on it
function deckHeights(links) {
  const height = new Map();
  const raised = links.filter((l) => l.level > 0 && !l.bridge);
  for (const l of raised) for (const n of [l.from, l.to]) height.set(n, Math.max(height.get(n) ?? 0, Math.min(l.level, 2) * DECK_RISE));
  for (const l of links) if (l.level <= 0 || l.bridge) for (const n of [l.from, l.to]) if (height.has(n)) height.set(n, 0);
  for (const l of raised) {
    l.length = 0;
    for (let i = 1; i < l.pts.length; i++) l.length += Math.hypot(l.pts[i].x - l.pts[i - 1].x, l.pts[i].z - l.pts[i - 1].z);
  }
  for (let pass = 0; pass < 40; pass++) {
    for (const l of raised) {
      const a = height.get(l.from), b = height.get(l.to), climb = l.length * MAX_GRADE;
      if (a > b + climb) height.set(l.from, b + climb);
      if (b > a + climb) height.set(l.to, a + climb);
    }
  }
  return { raised, height };
}

// An elevated street's centreline every few metres, `heightAt(s)` m up: { x, y, z, nx, nz (to its right), s }
function deckLine(link, heightAt) {
  const line = [];
  let s = 0;
  link.pts.forEach((p, i) => {
    const q = link.pts[i + 1];
    if (!q) return;
    const dx = q.x - p.x, dz = q.z - p.z, length = Math.hypot(dx, dz);
    if (length < 0.05) return;
    const steps = Math.max(1, Math.ceil(length / 10));
    for (let k = i || line.length ? 1 : 0; k <= steps; k++) {
      const t = k / steps, at = s + length * t;
      const y = heightAt(at);
      line.push({ x: p.x + dx * t, y: Math.max(0, y), z: p.z + dz * t, nx: -dz / length, nz: dx / length, s: at });
    }
    s += length;
  });
  // Bends share the mean of the normals on either side
  for (let i = 1; i + 1 < line.length; i++) {
    const nx = line[i].nx + line[i + 1].nx, nz = line[i].nz + line[i + 1].nz, l = Math.hypot(nx, nz) || 1;
    line[i] = { ...line[i], nx: nx / l, nz: nz / l };
  }
  return line;
}

function buildDecks(config, group, { roadMat, concreteMat }) {
  const { raised, height } = deckHeights(config.links);
  const tops = [], sides = [], colliders = [], lines = new Map();
  for (const l of raised) {
    const h0 = height.get(l.from), h1 = height.get(l.to), most = Math.min(l.level, 2) * DECK_RISE;
    const line = deckLine(l, (s) => Math.min(most, h0 + s * MAX_GRADE, h1 + (l.length - s) * MAX_GRADE));
    if (line.length < 2) continue;
    lines.set(l, line);
    const half = l.w / 2 + 0.6;
    const top = new Surface(), concrete = new Surface();
    const at = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      const ya = a.y + 0.02, yb = b.y + 0.02;
      if (Math.max(a.y, b.y) < 0.05) continue;
      top.quad(at(a, -half, ya), at(a, half, ya), at(b, half, yb), at(b, -half, yb));
      for (const side of [-1, 1]) {
        const outer = side * (half + 0.3), inner = side * half;
        const quad = (p, q, r, t) => (side > 0 ? concrete.quad(p, q, r, t) : concrete.quad(q, p, t, r));
        // On low ramps the parapet's outside runs down to the ground
        const under = (y) => (y < 2.6 ? 0 : y - 1.1);
        quad(at(a, outer, under(a.y)), at(b, outer, under(b.y)), at(b, outer, yb + 0.85), at(a, outer, ya + 0.85));
        quad(at(b, inner, yb), at(a, inner, ya), at(a, inner, ya + 0.85), at(b, inner, yb + 0.85));
        quad(at(a, outer, ya + 0.85), at(b, outer, yb + 0.85), at(b, inner, yb + 0.85), at(a, inner, ya + 0.85));
      }
      if (Math.min(a.y, b.y) >= 2.6) concrete.quad(at(a, half + 0.3, a.y - 1.1), at(a, -half - 0.3, a.y - 1.1), at(b, -half - 0.3, b.y - 1.1), at(b, half + 0.3, b.y - 1.1));
      const low = Math.min(a.y, b.y);
      if (low < 2.6 && Math.max(a.y, b.y) > 0.5) {
        const length = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
        colliders.push(orientedCollider((a.x + b.x) / 2, (a.z + b.z) / 2, length / 2, half + 0.3, ux, uz, 0, low + 0.9));
      }
    }
    if (top.position.length) tops.push(top.geometry());
    if (concrete.position.length) sides.push(concrete.geometry());
    // Columns every 28 m, where they don't stand in a street
    for (let s = 14; s < l.length; s += 28) {
      const p = line.find((q) => q.s >= s);
      if (!p || p.y < 4) continue;
      const column = (x, z) => {
        sides.push(new THREE.CylinderGeometry(0.75, 0.75, p.y - 1, 10, 1, true).translate(x, (p.y - 1) / 2 + groundAt(x, z), z).toNonIndexed());
        colliders.push({ minX: x - 0.75, maxX: x + 0.75, minZ: z - 0.75, maxZ: z + 0.75, minY: 0, maxY: p.y - 1 });
      };
      const feet = l.w > 11 ? [-l.w * 0.3, l.w * 0.3] : [0];
      const spots = feet.map((o) => [p.x + p.nx * o, p.z + p.nz * o]);
      if (!spots.every(([x, z]) => config.blockAt(x, z))) continue;
      for (const [x, z] of spots) column(x, z);
      const cap = new THREE.BoxGeometry(l.w + 0.8, 1.1, 1.8).rotateY(Math.atan2(-p.nz, p.nx)).translate(p.x, p.y - 1.65 + groundAt(p.x, p.z), p.z);
      sides.push(cap.toNonIndexed());
    }
  }
  addChunks(group, tops, roadMat);
  addChunks(group, sides, concreteMat, { castShadow: true });
  return { lines, colliders };
}

// Lanes for the traffic of engine/city/traffic.js's highways: the elevated streets chained end to end, straight on
function deckLanes(config, lines) {
  const left = config.CITY.driveSide === 'left';
  const byNode = new Map();
  for (const l of lines.keys()) for (const n of [l.from, l.to]) {
    if (!byNode.has(n)) byNode.set(n, []);
    byNode.get(n).push(l);
  }
  const lanes = [];
  const used = new Set();
  const oriented = (l, forward) => (forward ? lines.get(l) : [...lines.get(l)].reverse().map((p) => ({ ...p, nx: -p.nx, nz: -p.nz })));
  for (const l0 of lines.keys()) {
    if (!l0.dir || used.has(l0)) continue;
    used.add(l0);
    const chain = [l0];
    for (const ahead of [true, false]) {
      for (;;) {
        const l = ahead ? chain[chain.length - 1] : chain[0];
        const node = (l.dir > 0) === ahead ? l.to : l.from;
        const next = byNode.get(node).find((m) => !used.has(m) && m.dir && m.lanes === l.lanes && ((m.dir > 0) === ahead ? m.from : m.to) === node);
        if (!next) break;
        used.add(next);
        if (ahead) chain.push(next);
        else chain.unshift(next);
      }
    }
    const line = chain.flatMap((l) => oriented(l, l.dir > 0));
    let length = 0;
    for (let i = 1; i < line.length; i++) length += Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z);
    if (length < 220) continue;
    const count = Math.max(1, Math.min(4, l0.lanes || 1));
    for (let k = 0; k < count; k++) {
      const o = (k - (count - 1) / 2) * 3.5;
      const slow = left ? k === 0 : k === count - 1;
      const pts = line.map((p) => new THREE.Vector3(p.x + p.nx * o, p.y + 0.02, p.z + p.nz * o))
        .filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > 0.5);
      lanes.push({ pts, speed: slow ? 19 : 23 });
    }
  }
  return lanes;
}

function orientedCollider(cx, cz, hx, hz, ux, uz, minY, maxY) {
  const ex = Math.abs(ux) * hx + Math.abs(uz) * hz, ez = Math.abs(uz) * hx + Math.abs(ux) * hz;
  return { minX: cx - ex, maxX: cx + ex, minZ: cz - ez, maxZ: cz + ez, minY, maxY, obb: { cx, cz, hx, hz, cs: ux, sn: -uz } };
}

// Iron railings along the water, but not along the edges of the map
function buildRailings(config, group) {
  const rails = [], posts = [];
  const { extent } = config;
  const offMap = (p) => extent.some((a, i) => nearSegment(a, extent[(i + 1) % extent.length], p.x, p.z) < 7);
  const cells = new Map(), cell = (v) => Math.floor(v / 32);
  for (const l of config.links) {
    if (l.level !== 0 && !l.bridge) continue;
    for (let k = 1; k < l.pts.length; k++) {
      const p = l.pts[k - 1], q = l.pts[k], reach = l.w / 2 + 3;
      for (let i = cell(Math.min(p.x, q.x) - reach); i <= cell(Math.max(p.x, q.x) + reach); i++) {
        for (let j = cell(Math.min(p.z, q.z) - reach); j <= cell(Math.max(p.z, q.z) + reach); j++) {
          const key = i * 100000 + j;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push([p, q, reach]);
        }
      }
    }
  }
  const crossed = ({ x, z }) => (cells.get(cell(x) * 100000 + cell(z)) ?? []).some(([p, q, reach]) => nearSegment(p, q, x, z) < reach);
  function stretch(p, q) {
    const length = Math.hypot(q.x - p.x, q.z - p.z), angle = -Math.atan2(q.z - p.z, q.x - p.x);
    for (const [y, h] of [[1.05, 0.07], [0.62, 0.035], [0.3, 0.035]]) {
      rails.push(new THREE.BoxGeometry(length, h, 0.05).rotateY(angle).translate((p.x + q.x) / 2, y, (p.z + q.z) / 2));
    }
    for (let s = 0; s < length; s += 2.4) posts.push([p.x + ((q.x - p.x) * s) / length, p.z + ((q.z - p.z) * s) / length]);
  }
  const beaches = beachesOf(config);
  const sandy = ({ x, z }) => beaches.some((b) => nearRing(b, x, z, 16));
  for (const { outer, holes } of config.land) {
    for (const ring of [outer, ...holes]) {
      const line = inset(ring, ring === outer ? 0.7 : -0.7);
      for (let i = 0; i < line.length; i++) {
        const a = line[i], b = line[(i + 1) % line.length];
        const whole = Math.hypot(b.x - a.x, b.z - a.z);
        if (whole < 1 || offMap(a) || offMap(b)) continue;
        // In stretches between the streets that go out over the water
        const steps = Math.max(1, Math.round(whole / 2.4));
        const at = (k) => ({ x: a.x + ((b.x - a.x) * k) / steps, z: a.z + ((b.z - a.z) * k) / steps });
        for (let from = 0; from < steps;) {
          let to = from;
          while (to < steps && !crossed(at(to + 0.5)) && !sandy(at(to + 0.5))) to++;
          if (to > from) stretch(at(from), at(to));
          from = to + 1;
        }
      }
    }
  }
  const iron = new THREE.MeshStandardNodeMaterial({ color: 0x3c4246, roughness: 0.5, metalness: 0.7 });
  addChunks(group, rails, iron);
  const instanced = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.06, 0.06), iron, posts.length);
  const m = new THREE.Matrix4();
  posts.forEach(([x, z], i) => instanced.setMatrixAt(i, m.makeTranslation(x, 0.53, z)));
  instanced.userData.cullDistance = 700;
  group.add(instanced);
}

function nearSegment(a, b, x, z) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
}

export const beachesOf = (config) => (config.GEO.beaches ?? []).map((flat) => {
  const ring = Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[i * 2], z: flat[i * 2 + 1] }));
  const xs = ring.map((p) => p.x), zs = ring.map((p) => p.z);
  return { ring, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
});
export function holds(ring, x, z) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}
const nearRing = ({ ring, minX, maxX, minZ, maxZ }, x, z, reach) => x > minX - reach && x < maxX + reach && z > minZ - reach && z < maxZ + reach
  && (holds(ring, x, z) || ring.some((a, i) => nearSegment(a, ring[(i + 1) % ring.length], x, z) < reach));

/** Sand over the ground, and down into the sea where a beach meets it */
function buildBeaches(config, group) {
  const sand = createSandMaterial(), beaches = beachesOf(config), pieces = beaches.map((b) => lay(b.ring, SIDEWALK_Y + 0.04)), slopes = new Surface();
  for (const { outer, holes } of config.land) for (const ring of [outer, ...holes]) {
    const landward = (signedArea(ring) > 0) === (ring === outer) ? 1 : -1;
    const n = ring.length, normals = ring.map((a, i) => {
      const b = ring[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { x: ((b.z - a.z) / l) * landward, z: (-(b.x - a.x) / l) * landward };
    });
    const out = (i, d, y) => {
      const a = normals[(i + n - 1) % n], b = normals[i % n], l = Math.hypot(a.x + b.x, a.z + b.z) || 1, p = ring[i % n];
      return [p.x + ((a.x + b.x) / l) * d, y, p.z + ((a.z + b.z) / l) * d];
    };
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], middle = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      if (!beaches.some((beach) => nearRing(beach, ...middle, 14))) continue;
      const steps = [[-16, SIDEWALK_Y + 0.03], [-1, SIDEWALK_Y + 0.02], [4, -0.5], [16, -1.7], [40, -3.2]];
      for (let k = 0; k + 1 < steps.length; k++) {
        const quad = [out(i, ...steps[k]), out(i + 1, ...steps[k]), out(i + 1, ...steps[k + 1]), out(i, ...steps[k + 1])];
        if (landward < 0) quad.reverse();
        slopes.quad(...quad);
      }
    }
  }
  sand.side = THREE.DoubleSide;
  addChunks(group, pieces, sand);
  if (slopes.position.length) {
    const position = new THREE.BufferGeometry(); // (not draped: it goes down to the sea)
    position.setAttribute('position', new THREE.Float32BufferAttribute(slopes.position, 3));
    position.setAttribute('normal', new THREE.Float32BufferAttribute(slopes.normal.map((v, i) => (i % 3 === 1 ? Math.abs(v) : v)), 3));
    addChunks(group, [position], sand);
  }
}

function createSandMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), p = positionWorld;
  const grain = noise2D(p.xz.mul(1.7)).mul(0.1).add(noise2D(p.xz.mul(0.13)).mul(0.14)).add(0.88);
  const damp = smoothstep(0.1, -1.6, p.y); // where the waves reach
  material.colorNode = mix(color(0xe3cfa2), color(0x9c835a), damp).mul(grain);
  material.roughnessNode = mix(float(0.95), float(0.42), damp);
  return material;
}

/** A mountainside: forest floor, and bare granite where it is too steep for one */
function createHillsideMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), p = positionWorld;
  const wild = noise2D(p.xz.mul(0.045)).mul(0.6).add(noise2D(p.xz.mul(0.31)).mul(0.4));
  const streaks = noise2D(vec2(p.x.add(p.z).mul(0.16), p.y.mul(0.018))).mul(0.5).add(noise2D(vec2(p.x.sub(p.z).mul(0.5), p.y.mul(0.05))).mul(0.5));
  const rock = smoothstep(0.8, 0.62, normalWorldGeometry.y.add(wild.sub(0.5).mul(0.22)));
  material.colorNode = mix(mix(color(0x24381a), color(0x4a6029), wild), mix(color(0x4f4943), color(0x9a9084), streaks), rock);
  return material;
}

function buildGround(scene, config, { hillside = false } = {}, street) {
  const group = new THREE.Group();
  group.name = 'CityGrid';

  const water = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), createWaterMaterial());
  water.position.y = config.ISLAND_BOUNDS.waterLevel;
  group.add(water);

  const quayMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b6861, roughness: 0.85 });
  const concreteMat = new THREE.MeshStandardNodeMaterial({ color: 0x9a978e, roughness: 0.82 });
  const roadMat = createRoadSurfaceMaterial(street);
  const quays = new Surface();
  // Hills go on beyond the edge of the map, but not quite at the same height
  const atRim = ({ x, z }) => hasTerrain() && config.extent.some((a, i, all) => nearSegment(a, all[(i + 1) % all.length], x, z) < 4);
  const roadways = [];
  for (const { outer, holes } of config.land) {
    const roadway = lay(outer, 0, holes);
    roadways.push(hasTerrain() ? roadway : cutIntoCells(roadway, 80)); // (hills have cut it already)
    for (const ring of [outer, ...holes]) {
      const flip = (signedArea(ring) > 0) !== (ring === outer);
      for (let i = 0; i < ring.length; i++) {
        const [p, q] = flip ? [ring[(i + 1) % ring.length], ring[i]] : [ring[i], ring[(i + 1) % ring.length]];
        const foot = atRim(p) && atRim(q) ? -14 : -3;
        quays.quad([q.x, foot, q.z], [p.x, foot, p.z], [p.x, 0, p.z], [q.x, 0, q.z]);
      }
    }
  }
  for (const geometry of roadways) {
    const mesh = new THREE.Mesh(geometry, roadMat);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  quayMat.side = THREE.DoubleSide;
  group.add(new THREE.Mesh(quays.geometry(), quayMat));

  // Curb islands: a granite curb round the sidewalk
  const curbs = [], walks = [], sidewalks = [], drains = [];
  for (const b of config.BLOCKS) {
    const inner = inset(b.poly, CURB);
    const curb = new Surface();
    const inward = signedArea(b.poly) > 0;
    const n = b.poly.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [k, m] = inward ? [i, j] : [j, i];
      const p = b.poly[k], q = b.poly[m], r = inner[k], t = inner[m];
      const length = Math.hypot(q.x - p.x, q.z - p.z);
      for (let at = 5; at < length - 9; at += 44) drains.push(drain(p, q, length, at));
      curb.quad([q.x, 0, q.z], [p.x, 0, p.z], [p.x, SIDEWALK_Y, p.z], [q.x, SIDEWALK_Y, q.z]);
      curb.quad([q.x, SIDEWALK_Y, q.z], [p.x, SIDEWALK_Y, p.z], [r.x, SIDEWALK_Y, r.z], [t.x, SIDEWALK_Y, t.z]);
    }
    curbs.push(curb.geometry());
    walks.push(lay(inner, SIDEWALK_Y));
    sidewalks.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, polygon: { outer: b.poly, holes: [] } });
  }
  addChunks(group, curbs, createCurbMaterial());
  addChunks(group, drains, drainMaterial(), { keep: ['uv'], cell: 180, cull: 90 });
  addChunks(group, walks, createSidewalkMaterial(street));

  // Lawns inside the property lines, but not where the city is paved from wall to wall
  const lawns = [], grass = [], hills = [], beaches = beachesOf(config);
  for (const ring of decodeRings(config.GEO.lawns)) {
    if (ring.length < 3) continue;
    const block = config.blockAt(ring[0].x, ring[0].z) ?? config.blockAt(ring[1].x, ring[1].z);
    if (block && !LAWN_STYLES.has(block.style) && block.park < 0.25 && !(hillside && Math.max(...ring.map((p) => groundAt(p.x, p.z))) - Math.min(...ring.map((p) => groundAt(p.x, p.z))) > 22)) continue;
    const heights = hillside ? ring.map((p) => groundAt(p.x, p.z)) : [0];
    if (Math.max(...heights) - Math.min(...heights) > 22) hills.push(liftOnSlopes(lay(ring, SIDEWALK_Y + 0.015), beaches));
    else {
      lawns.push(lay(ring, SIDEWALK_Y + 0.015));
      grass.push({ ring, y: SIDEWALK_Y + 0.015 });
    }
  }
  if (hills.length) addChunks(group, hills, createHillsideMaterial());
  addChunks(group, lawns, createParkLawnMaterial(false));

  if (config.GEO.beaches) buildBeaches(config, group);

  // Streets across the water at grade
  const bridges = [], parapets = [];
  for (const l of config.links) {
    if (!l.bridge) continue;
    const half = l.w / 2 + 2;
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const a = l.pts[i], b = l.pts[i + 1];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 0.5) continue;
      const angle = -Math.atan2(b.z - a.z, b.x - a.x);
      const place = (g, side) => g.translate(0, 0, side).rotateY(angle).translate((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
      bridges.push(place(new THREE.BoxGeometry(length + l.w * 0.5, 0.1, half * 2).translate(0, -0.06, 0), 0));
      parapets.push(place(new THREE.BoxGeometry(length + l.w * 0.5, 1.1, half * 2 + 0.6).translate(0, -0.68, 0), 0));
      for (const side of [-1, 1]) parapets.push(place(new THREE.BoxGeometry(length + 0.4, 1.15, 0.32).translate(0, 0.45, 0), side * (half + 0.16)));
    }
  }
  addChunks(group, bridges.map(drapeSurface), roadMat);
  addChunks(group, parapets.map(drapeSurface), concreteMat, { castShadow: true });

  const decks = buildDecks(config, group, { roadMat, concreteMat });
  buildRailings(config, group);
  scene.add(group);
  return { group, sidewalks, grass, footprints: [], highwayLanes: deckLanes(config, decks.lines), colliders: decks.colliders };
}

export { buildGround, flatPolygon, cutIntoCells, orientedCollider, addChunks, signedArea, Surface, deckLine };
