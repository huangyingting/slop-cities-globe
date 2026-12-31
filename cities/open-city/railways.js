import * as THREE from 'three/webgpu';
import { attribute, color, mix, smoothstep, step } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityUniforms } from '../../engine/city/tsl-materials.js';
import { groundAt } from '../../engine/shared/terrain.js';
import { Surface, addChunks, deckLine } from './ground.js';

// Railways: every mapped track on its ballast, up on a viaduct where it is a bridge over a street and on an embankment
// on the way there, and trains running along the longest of them

const BED = 0.24, RAIL = 0.34; // m over the ground
const GRADE = 0.035;
const RISE = 5.8; // m, a bridge over a street

// `GEO.rails` ([nodes, [[from, to, level, inner points], ...]], dm) as ground.js has its streets
function decode([nodes, links]) {
  const at = (i) => ({ x: nodes[i * 2] / 10, z: nodes[i * 2 + 1] / 10 });
  return links.map(([from, to, level, inner]) => {
    const pts = [at(from)];
    for (let i = 0; i < inner.length; i += 2) pts.push({ x: inner[i] / 10, z: inner[i + 1] / 10 });
    pts.push(at(to));
    return { from, to, level: Math.min(level, 1), w: 3.8, pts };
  });
}

// Tracks chained end to end, straight on, into lines of { x, y, z, s }
function chain(links, lines) {
  const byNode = new Map();
  for (const l of links) for (const n of [l.from, l.to]) {
    if (!byNode.has(n)) byNode.set(n, []);
    byNode.get(n).push(l);
  }
  const used = new Set(), out = [];
  const heading = (line, end) => {
    const [a, b] = end ? [line[Math.max(0, line.length - 3)], line[line.length - 1]] : [line[0], line[Math.min(2, line.length - 1)]];
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return [(b.x - a.x) / l, (b.z - a.z) / l];
  };
  for (const first of [...links].sort((a, b) => b.length - a.length)) {
    if (used.has(first) || !lines.has(first)) continue;
    used.add(first);
    let line = [...lines.get(first)];
    for (const ahead of [true, false]) {
      let node = ahead ? first.to : first.from;
      for (;;) {
        const [ux, uz] = heading(line, ahead);
        let best = null, straightest = 0.94;
        for (const l of byNode.get(node)) {
          if (used.has(l) || !lines.has(l)) continue;
          const own = lines.get(l), forward = (l.from === node) === ahead, pts = forward ? own : [...own].reverse();
          const [vx, vz] = heading(pts, !ahead), cos = ux * vx + uz * vz;
          if (cos > straightest) { straightest = cos; best = { l, pts }; }
        }
        if (!best) break;
        used.add(best.l);
        line = ahead ? line.concat(best.pts.slice(1)) : best.pts.slice(0, -1).concat(line);
        node = ahead === (best.l.from === node) ? best.l.to : best.l.from;
      }
    }
    let s = 0;
    out.push(line.map((p, i) => {
      if (i) s += Math.hypot(p.x - line[i - 1].x, p.z - line[i - 1].z);
      return { x: p.x, y: p.y, z: p.z, s };
    }));
  }
  return out;
}

/** The steel columns that carry a track over a street, on the side away from the track beside it, and what goes across */
function bents(link, line, links, colliders) {
  const out = [], beside = links.filter((l) => l !== link && l.level > 0);
  for (let next = 8, i = 0; i + 1 < line.length; i++) {
    const p = line[i];
    if (p.s < next || p.y < 4) continue;
    next = p.s + 15;
    let side = 1, nearest = 9;
    for (const l of beside) for (const q of l.pts) {
      const dx = q.x - p.x, dz = q.z - p.z, across = dx * p.nx + dz * p.nz, along = Math.abs(dx * p.nz - dz * p.nx);
      if (along < 40 && Math.abs(across) < nearest && Math.abs(across) > 2) { nearest = Math.abs(across); side = -Math.sign(across); }
    }
    const angle = Math.atan2(-p.nz, p.nx), put = (g, o, y) => out.push(g.rotateY(angle).translate(p.x + p.nx * o, y + groundAt(p.x, p.z), p.z + p.nz * o).toNonIndexed());
    const x = side * 2.5, h = p.y - 1;
    put(new THREE.BoxGeometry(0.42, h, 0.42), x, h / 2);
    put(new THREE.BoxGeometry(0.7, 0.35, 0.7), x, 0.17);
    put(new THREE.BoxGeometry(5.4, 0.7, 0.5), side * 0.1, p.y - 1.2);
    const cx = p.x + p.nx * x, cz = p.z + p.nz * x;
    colliders.push({ minX: cx - 0.25, maxX: cx + 0.25, minZ: cz - 0.25, maxZ: cz + 0.25, minY: 0, maxY: h });
  }
  return out;
}

/** Boxes along the tracks that people don't walk through, but for where a street crosses them on the level */
export function trackFootprints({ GEO, links: streets, blockAt }) {
  const out = [];
  if (!GEO.rails) return out;
  const cells = new Map(), key = (x, z) => Math.floor(x / 40) * 100000 + Math.floor(z / 40);
  for (const l of streets) for (let i = 0; i + 1 < l.pts.length; i++) {
    const a = l.pts[i], b = l.pts[i + 1], length = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
    for (let s = 0; s <= length; s += 6) {
      const k = key(a.x + ux * s, a.z + uz * s);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push([a.x + ux * s, a.z + uz * s, ux, uz, l.w / 2 + 6]);
    }
  }
  const crossed = (x, z, ux, uz) => {
    for (const dx of [-20, 20]) for (const dz of [-20, 20]) {
      for (const [sx, sz, vx, vz, reach] of cells.get(key(x + dx, z + dz)) ?? []) if (Math.hypot(sx - x, sz - z) < reach && Math.abs(ux * vx + uz * vz) < 0.75) return true;
    }
    return false;
  };
  for (const { pts, level } of decode(GEO.rails)) {
    if (level) continue;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], length = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
      for (let s = 1; s < length; s += 2) {
        const x = a.x + ux * s, z = a.z + uz * s;
        if (blockAt(x, z) && !crossed(x, z, ux, uz)) out.push({ minX: x - 1.6, maxX: x + 1.6, minZ: z - 1.6, maxZ: z + 1.6, pedestrianOnly: true });
      }
    }
  }
  return out;
}

/**
 * `trains`: { model() -> geometry of a carriage along z, `material`, length (m, with its coupling), cars, speed (m/s),
 * count, gap (s in a station's stead between two), gauge (m), steelwork (a colour): viaducts of steel on columns in the street }. Returns { colliders, update(elapsed) }
 */
export function buildRailways(scene, { GEO }, trains) {
  const { gauge = 1.067, steelwork = null } = trains;
  const group = new THREE.Group();
  group.name = 'Railways';
  const links = decode(GEO.rails);
  const raisedSet = new Set(links.filter((l) => l.level > 0));
  for (const l of links) {
    l.length = 0;
    for (let i = 1; i < l.pts.length; i++) l.length += Math.hypot(l.pts[i].x - l.pts[i - 1].x, l.pts[i].z - l.pts[i - 1].z);
  }
  // The tracks that lead up to bridges climb to them
  const top = new Map();
  for (const l of raisedSet) for (const n of [l.from, l.to]) top.set(n, RISE);
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (const l of links) for (const [a, b] of [[l.from, l.to], [l.to, l.from]]) {
      const reach = (top.get(a) ?? 0) - l.length * GRADE;
      if (reach > (top.get(b) ?? 0) + 0.01) { top.set(b, reach); moved = true; }
    }
    if (!moved) break;
  }

  const columns = [];
  const ballast = [], steel = [], concrete = [], colliders = [], lines = new Map();
  for (const l of links) {
    const line = deckLine(l, (s) => {
      const a = top.get(l.from) ?? 0, b = top.get(l.to) ?? 0;
      return raisedSet.has(l) ? RISE : Math.max(0, a - s * GRADE, b - (l.length - s) * GRADE);
    });
    if (line.length < 2) continue;
    lines.set(l, line);
    const bed = new Surface(), rails = new Surface(), walls = new Surface();
    const at = (p, o, y) => [p.x + p.nx * o, p.y + y, p.z + p.nz * o];
    const half = l.w / 2 + 0.25;
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      bed.quad(at(a, -half, BED), at(a, half, BED), at(b, half, BED), at(b, -half, BED));
      for (const o of [-gauge / 2, gauge / 2]) rails.quad(at(a, o - 0.045, RAIL), at(a, o + 0.045, RAIL), at(b, o + 0.045, RAIL), at(b, o - 0.045, RAIL));
      const under = raisedSet.has(l) ? -0.95 : null; // a girder, or a wall down to the ground
      const foot = (p, o) => (under === null ? [p.x + p.nx * o, -0.1, p.z + p.nz * o] : at(p, o, under));
      walls.quad(foot(a, half), foot(b, half), at(b, half, BED), at(a, half, BED));
      walls.quad(foot(b, -half), foot(a, -half), at(a, -half, BED), at(b, -half, BED));
      if (under !== null) walls.quad(at(a, half, under), at(a, -half, under), at(b, -half, under), at(b, half, under));
      else if (Math.min(a.y, b.y) > 0.8) {
        const length = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
        const ex = Math.abs(ux) * length / 2 + Math.abs(uz) * half, ez = Math.abs(uz) * length / 2 + Math.abs(ux) * half;
        const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
        colliders.push({ minX: cx - ex, maxX: cx + ex, minZ: cz - ez, maxZ: cz + ez, minY: 0, maxY: Math.min(a.y, b.y) + BED, obb: { cx, cz, hx: length / 2, hz: half, cs: ux, sn: -uz } });
      }
    }
    if (steelwork !== null && raisedSet.has(l)) columns.push(...bents(l, line, links, colliders));
    ballast.push(bed.geometry());
    steel.push(rails.geometry());
    concrete.push(walls.geometry());
  }
  addChunks(group, ballast, new THREE.MeshStandardNodeMaterial({ color: 0x6d655c, roughness: 0.96 }));
  addChunks(group, concrete, new THREE.MeshStandardNodeMaterial(steelwork === null ? { color: 0x96938b, roughness: 0.88 } : { color: steelwork, roughness: 0.6, metalness: 0.2 }), { castShadow: true });
  if (columns.length) addChunks(group, columns, new THREE.MeshStandardNodeMaterial({ color: steelwork, roughness: 0.6, metalness: 0.2 }), { castShadow: true });
  addChunks(group, steel, new THREE.MeshStandardNodeMaterial({ color: 0x9a9da0, roughness: 0.3, metalness: 0.8 }), { cull: 650 });

  // ---- Trains ----
  const routes = chain(links, lines).filter((r) => r[r.length - 1].s > trains.cars * trains.length * 3).slice(0, trains.count);
  const running = new THREE.InstancedMesh(trains.model(), trains.material(), Math.max(1, routes.length * trains.cars));
  running.name = 'Trains';
  running.castShadow = running.receiveShadow = true;
  running.frustumCulled = false;
  scene.add(group);
  const moving = new THREE.Group();
  moving.name = 'RunningTrains';
  moving.add(running);
  scene.add(moving);
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const along = (route, s) => {
    let lo = 0, hi = route.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (route[m].s <= s) lo = m; else hi = m; }
    const a = route[lo], b = route[hi], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1)));
    return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t];
  };
  const real = (p) => { p[1] += groundAt(p[0], p[2]); return p; };
  function update(elapsed) {
    let count = 0;
    routes.forEach((route, r) => {
      const total = route[route.length - 1].s, whole = trains.cars * trains.length, round = (total + whole) / trains.speed + trains.gap;
      const t = (elapsed + r * 17.3 + round * 0.37 * r) % round, head = t * trains.speed, back = r % 2 === 1;
      for (let c = 0; c < trains.cars; c++) {
        const s = head - (c + 0.5) * trains.length;
        if (s < trains.length / 2 || s > total - trains.length / 2) continue; // beyond the edge of the map
        const bogie = trains.length * 0.34;
        const from = real(along(route, back ? total - s + bogie : s - bogie)), to = real(along(route, back ? total - s - bogie : s + bogie));
        const flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
        // The last carriage has its cab at the other end
        const turned = c === trains.cars - 1 ? Math.PI : 0;
        euler.set(-Math.atan2(to[1] - from[1], flat) * (turned ? -1 : 1), Math.atan2(to[0] - from[0], to[2] - from[2]) + turned, 0);
        matrix.compose(pos.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + RAIL, (from[2] + to[2]) / 2), q.setFromEuler(euler), one);
        running.setMatrixAt(count++, matrix);
      }
    });
    running.count = count;
    running.visible = count > 0;
    running.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { group, moving, colliders, update };
}

/** Carriage geometry from boxes: [w, h, d, x, y, z, colour, lit] with `lit` 1 for windows and 2 for lamps */
export function carriage(boxes) {
  return mergeGeometries(boxes.map(([w, h, d, x, y, z, hex, lit = 0]) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), c = new THREE.Color(hex), n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    g.setAttribute('lit', new THREE.Float32BufferAttribute(new Array(n).fill(lit), 1));
    g.deleteAttribute('uv');
    return g;
  }));
}

export function trainMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.38, metalness: 0.25 });
  const lit = attribute('lit', 'float');
  material.colorNode = attribute('color', 'vec3');
  const night = smoothstep(0.4, 1.1, cityUniforms.uInteriorGlow);
  material.emissiveNode = color(0xfff0d2).mul(step(0.5, lit)).mul(night).mul(mix(0.7, 5, step(1.5, lit)));
  return material;
}
