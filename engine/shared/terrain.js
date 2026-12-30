import * as THREE from 'three/webgpu';
import { float, texture, uniform } from 'three/tsl';

// The hills of a city. Everything that moves is worked out as if the city were flat, y being the height above the
// ground at a place; what is drawn is then lifted onto the ground's real height there. Cities without hills have none
// of this: every height is 0.
//
// The ground is a grid of heights whose cells are cut in two along x - z. Whatever lies on it is cut along the same
// lines, so that layers a centimetre apart (roadway, paint, sidewalks, lawns) stay that far apart on every slope. Where
// it is even, blocks of 2 x 2 or 4 x 4 cells are made two flat triangles, which take fewer cuts.

let near = null; // { cell, x0, z0, w, h, values, smooth }
let far = null;

const BLOCKS = [[2, 0.12], [4, 0.25]]; // cells a side, and how far (m) their heights may be moved to make them even
const CALM = [30, 150]; // m over the ground: from here on heights follow the lie of the land, and no longer each street

const flat = () => {
  const t = new THREE.DataTexture(new Uint16Array(1), 1, 1, THREE.RedFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
};
const noHills = flat();
const heights = texture(noHills);
const origin = uniform(new THREE.Vector2()), size = uniform(new THREE.Vector2(1, 1));

/** Shaders: the ground's height at a world xz, to compare or subtract from positionWorld.y. Only for what is built anew for
 * every city: without hills it takes no texture, of which New York's deferred lighting uses all 16 that WebGPU guarantees. */
export const terrainHeight = (xz) => near === null ? float(0) : heights.sample(xz.sub(origin).div(size)).level(0).r;

/** The grids tools/city/terrain.mjs packs, unpacked */
export function unpackTerrain(packed) {
  if (!packed) return null;
  const unpack = ({ d, unit, ...grid }) => {
    const values = new Float32Array(d.length);
    let first = 0, last = 0;
    d.forEach((step, k) => {
      last = k % grid.w === 0 ? (first += step) : last + step;
      values[k] = last * unit;
    });
    return { ...grid, values };
  };
  return { near: unpack(packed.near), far: unpack(packed.far) };
}

function smoothed({ values, w, h }, passes) {
  let from = values;
  for (let pass = 0; pass < passes; pass++) {
    const across = new Float32Array(from.length), to = new Float32Array(from.length);
    for (let k = 0; k < from.length; k++) {
      const i = k % w;
      across[k] = (from[i ? k - 1 : k] + from[k] * 2 + from[i < w - 1 ? k + 1 : k]) / 4;
    }
    for (let k = 0; k < from.length; k++) to[k] = (across[k >= w ? k - w : k] + across[k] * 2 + across[k < w * (h - 1) ? k + w : k]) / 4;
    from = to;
  }
  return from;
}

const between = (values, w, i, j, n, s, t) => {
  const a = values[j * w + i], d = values[(j + n) * w + i + n];
  if (s >= t) { const b = values[j * w + i + n]; return a + ((b - a) * s + (d - b) * t) / n; }
  const c = values[(j + n) * w + i];
  return a + ((c - a) * t + (d - c) * s) / n;
};

// Evens out the blocks that nearly are: { n: 1 for every block of n x n cells that now is }
function evenOut({ values, w, h }) {
  const levels = BLOCKS.map(([n, tolerance]) => {
    const across = Math.floor((w - 1) / n), down = Math.floor((h - 1) / n);
    return {
      n, tolerance, across, down,
      visit: (fn) => { for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) fn(i, j); },
      off(i, j) {
        let most = 0;
        for (let t = 0; t <= n; t++) for (let u = 0; u <= n; u++) most = Math.max(most, Math.abs(values[(j * n + t) * w + i * n + u] - between(values, w, i * n, j * n, n, u, t)));
        return most;
      }
    };
  });
  for (const { n, tolerance, visit, off } of levels) visit((i, j) => {
    if (off(i, j) > tolerance) return;
    for (let t = 0; t <= n; t++) for (let u = 0; u <= n; u++) values[(j * n + t) * w + i * n + u] = between(values, w, i * n, j * n, n, u, t);
  });
  // (evening out one block can bend its neighbours)
  return Object.fromEntries(levels.map(({ n, across, down, visit, off }) => {
    const flags = new Uint8Array(across * down);
    visit((i, j) => { if (off(i, j) < 1e-4) flags[j * across + i] = 1; });
    return [n, { flags, across, down }];
  }));
}

/** Switches a city's hills in, or none (null) */
export function activateTerrain(terrain) {
  if (heights.value !== noHills) heights.value.dispose();
  near = terrain?.near ?? null;
  far = terrain?.far ?? null;
  heights.value = noHills;
  if (!near) return;
  const { cell, x0, z0, w, h, values } = near;
  near.even ??= evenOut(near);
  near.smooth ??= smoothed(near, 12);
  const map = new THREE.DataTexture(Uint16Array.from(values, (v) => THREE.DataUtils.toHalfFloat(v)), w, h, THREE.RedFormat, THREE.HalfFloatType);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  heights.value = map;
  origin.value.set(x0 - cell / 2, z0 - cell / 2);
  size.value.set(w * cell, h * cell);
}

export const hasTerrain = () => near !== null;

function sample({ cell, x0, z0, w, h }, values, x, z) {
  const u = Math.max(0, Math.min(w - 1.0001, (x - x0) / cell)), v = Math.max(0, Math.min(h - 1.0001, (z - z0) / cell));
  const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * w + i;
  const a = values[k], d = values[k + w + 1];
  return s >= t ? a + (values[k + 1] - a) * s + (d - values[k + 1]) * t : a + (values[k + w] - a) * t + (d - values[k + w]) * s;
}

/** The ground's height at a place (m) */
export const groundAt = (x, z) => (near ? sample(near, near.values, x, z) : 0);

/** How far to lift something `y` m over the ground at a place */
export function liftAt(x, z, y = 0) {
  if (!near) return 0;
  const ground = groundAt(x, z);
  if (y <= CALM[0]) return ground;
  return ground + (sample(near, near.smooth, x, z) - ground) * THREE.MathUtils.smoothstep(y, ...CALM);
}

/** The heights of the country round the city */
export const countryAt = (x, z) => (far ? sample(far, far.values, x, z) : 0);

const REACH = 1.5; // m
/** The ground's slope at a place, as metres up per metre along x and z */
export function slopeAt(x, z, out) {
  out.x = near ? (groundAt(x + REACH, z) - groundAt(x - REACH, z)) / (REACH * 2) : 0;
  out.z = near ? (groundAt(x, z + REACH) - groundAt(x, z - REACH)) / (REACH * 2) : 0;
  return out;
}

/** What a building on `ring` ([{ x, z }, ...]) stands at, `low` being the lowest ground at its walls */
export function footingOf(ring) {
  if (!near) return { lift: 0, low: 0 };
  let low = Infinity, high = -Infinity;
  const take = (x, z) => {
    const y = groundAt(x, z);
    low = Math.min(low, y);
    high = Math.max(high, y);
  };
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], parts = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 12);
    for (let k = 0; k < parts; k++) take(a.x + ((b.x - a.x) * k) / parts, a.z + ((b.z - a.z) * k) / parts);
  });
  return { lift: low + (high - low) * 0.6, low };
}

const slope = { x: 0, z: 0 };

// Leans a matrix (16 numbers from `o` on) with the slope under it: sheared, its uprights staying upright
function lean(m, o) {
  slopeAt(m[o + 12], m[o + 14], slope);
  for (let k = o; k < o + 12; k += 4) m[k + 1] += slope.x * m[k] + slope.z * m[k + 2];
}

export function leanWithGround(matrix) {
  if (near) lean(matrix.elements, 0);
  return matrix;
}

/** Lifts an instance's matrix (16 numbers from `o` on) by the ground under it; `tilt`: and leans it with the slope */
export function drapeMatrix(m, o = 0, tilt = true) {
  if (!near) return;
  const x = m[o + 12], z = m[o + 14];
  m[o + 13] += tilt ? groundAt(x, z) : liftAt(x, z, m[o + 13]);
  if (tilt) lean(m, o);
}

/** Has every matrix written to a moving InstancedMesh follow the ground */
export function drapeInstances(mesh, tilt = true) {
  if (!near) return mesh;
  mesh.setMatrixAt = function (index, matrix) {
    const { array } = this.instanceMatrix;
    matrix.toArray(array, index * 16);
    drapeMatrix(array, index * 16, tilt);
  };
  return mesh;
}

const normal = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tipped = new THREE.Quaternion(), turn = new THREE.Quaternion();
/** Puts what the player moves where it is over the ground, turned to its heading and leaning with the slope there: a
 * car both ways, something on two wheels only up and down the hill */
export function standOnGround({ mesh: object, position, heading, type }) {
  object.position.copy(position);
  object.rotation.set(0, heading, 0);
  if (!near) return;
  object.position.y += liftAt(position.x, position.z, position.y);
  const level = THREE.MathUtils.smoothstep(position.y, 0.5, 5); // in the air
  if (level === 1) return;
  slopeAt(position.x, position.z, slope);
  slope.x *= 1 - level;
  slope.z *= 1 - level;
  if (type === 'cyclist' || type === 'scooter') {
    const s = Math.sin(heading), c = Math.cos(heading), climb = slope.x * s + slope.z * c;
    slope.x = climb * s;
    slope.z = climb * c;
  }
  tipped.setFromUnitVectors(up, normal.set(-slope.x, 1, -slope.z).normalize());
  object.quaternion.copy(tipped).multiply(turn.setFromAxisAngle(up, heading));
}

const EPS = 1e-4;
// Cuts a polygon where `along(vertex)` is a multiple of `step`: out(piece, k) for its part from k to k + 1 steps
function slice(polygon, along, step, out) {
  let low = Infinity, high = -Infinity;
  for (const p of polygon) { const v = along(p); if (v < low) low = v; if (v > high) high = v; }
  const from = Math.floor((low + EPS) / step), to = Math.ceil((high - EPS) / step);
  let rest = polygon;
  for (let i = from + 1; i < to; i++) {
    const line = i * step, below = [], above = [];
    for (let k = 0; k < rest.length; k++) {
      const a = rest[k], b = rest[(k + 1) % rest.length], da = along(a) - line, db = along(b) - line;
      if (da <= EPS) below.push(a);
      if (da >= -EPS) above.push(a);
      if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) {
        // From the same end for both polygons that share an edge
        const [p, q, dp, dq] = da < db ? [a, b, da, db] : [b, a, db, da], t = dp / (dp - dq);
        const cut = p.map((v, n) => v + (q[n] - v) * t);
        below.push(cut);
        above.push(cut);
      }
    }
    if (below.length > 2) out(below, i - 1);
    rest = above;
  }
  if (rest.length > 2) out(rest, Math.max(from, to - 1));
}

// Cuts rings ([[x, z, ...], ...], the first round the others) along the ground's creases: out(rings) for each flat part
function cutAlongCreases(rings, out) {
  const { cell, x0, z0, even } = near;
  const alongX = (p) => p[0] - x0, alongZ = (p) => p[1] - z0, across = (p) => p[0] - x0 - (p[1] - z0);
  const split = (list, along, step, then) => {
    const parts = new Map();
    list.forEach((ring, r) => slice(ring, along, step, (piece, k) => {
      if (!parts.has(k)) parts.set(k, []);
      parts.get(k).push(r ? piece : Object.assign(piece, { first: true }));
    }));
    for (const [k, list] of parts) if (list[0].first) then(list, k);
  };
  const blocks = (list, n) => split(list, alongX, cell * n, (column, i) => split(column, alongZ, cell * n, (block, j) => {
    const { flags, across: w, down: h } = even[n] ?? {};
    if (n === 1 || (i >= 0 && j >= 0 && i < w && j < h && flags[j * w + i])) split(block, across, cell * n, out);
    else blocks(block, n / 2);
  }));
  blocks(rings, BLOCKS[BLOCKS.length - 1][0]);
}

const ringArea = (r) => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
};

// Without repeated points, points on a straight line, and there-and-backs, which cutting a hollow ring leaves
function tidy(ring) {
  const out = ring.slice();
  for (let i = 0, kept = 0; out.length > 2 && kept <= out.length;) {
    const n = out.length, a = out[(i + n - 1) % n], b = out[i % n], c = out[(i + 1) % n];
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1];
    if (Math.abs(ux * vz - uz * vx) <= 1e-5 * Math.max(1e-3, Math.hypot(ux, uz) + Math.hypot(vx, vz))) {
      out.splice(i % n, 1);
      i = Math.max(0, (i % n) - 1);
      kept = 0;
    } else { i = (i + 1) % n; kept++; }
  }
  return out.length > 2 ? out : [];
}

/** A flat polygon ([{ x, z }, ...] with holes) `y` m over the ground, facing up, laid over the hills */
export function layPolygon(outer, y, holes = []) {
  const position = [];
  const flat = (r) => r.map((p) => new THREE.Vector2(p[0], p[1]));
  const triangles = (contour, inner) => {
    const points = [contour, ...inner].flat();
    return THREE.ShapeUtils.triangulateShape(flat(contour), inner.map(flat)).map((f) => f.map((k) => points[k]));
  };
  const areaOf = (list) => list.reduce((sum, t) => sum + Math.abs(ringArea(t)), 0);
  const add = (list) => {
    for (const [a, b, c] of list) for (const p of (ringArea([a, b, c]) < 0 ? [a, b, c] : [a, c, b])) position.push(p[0], y, p[1]);
  };
  const whole = [outer, ...holes].map((r) => r.map((p) => [p.x, p.z]));
  let spare = null; // the polygon's own triangles, to fall back on
  cutAlongCreases(whole, (pieces) => {
    const [contour, ...inner] = pieces.map(tidy);
    if (!contour.length) return;
    const holesHere = inner.filter((r) => r.length);
    const wanted = Math.abs(ringArea(contour)) - holesHere.reduce((sum, r) => sum + Math.abs(ringArea(r)), 0);
    if (wanted < 1e-3) return;
    const list = triangles(contour, holesHere);
    if (Math.abs(areaOf(list) - wanted) < Math.max(0.02, wanted * 0.002)) { add(list); return; }
    // The flat part of the ground that this lies in, by any point inside: the polygon's triangles cut to it
    spare ??= triangles(...((r) => [r[0], r.slice(1)])(whole));
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, d0 = Infinity, d1 = -Infinity;
    for (const p of contour) {
      x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]);
      d0 = Math.min(d0, p[0] - p[1]); d1 = Math.max(d1, p[0] - p[1]);
    }
    for (const t of spare) {
      let part = t;
      for (const f of [(p) => p[0] - x0, (p) => x1 - p[0], (p) => p[1] - z0, (p) => z1 - p[1], (p) => p[0] - p[1] - d0, (p) => d1 - p[0] + p[1]]) {
        part = part.flatMap((a, i) => {
          const b = part[(i + 1) % part.length], da = f(a), db = f(b), out = da >= 0 ? [a] : [];
          if ((da > 0 && db < 0) || (da < 0 && db > 0)) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
          return out;
        });
        if (part.length < 3) break;
      }
      for (let k = 2; k < part.length; k++) add([[part[0], part[k - 1], part[k]]]);
    }
  });
  const normal = new Float32Array(position.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return raise(geometry);
}

// Lifts a cut surface's vertices, and turns what faces up with the slope
function raise(geometry) {
  const p = geometry.attributes.position.array, n = geometry.attributes.normal?.array;
  for (let o = 0; o < p.length; o += 3) {
    const x = p[o], z = p[o + 2];
    p[o + 1] += groundAt(x, z);
    if (!n || n[o + 1] < 0.7) continue;
    smoothSlopeAt(x, z, slope);
    const l = Math.hypot(slope.x, 1, slope.z);
    n[o] = -slope.x / l;
    n[o + 1] = 1 / l;
    n[o + 2] = -slope.z / l;
  }
  return geometry;
}

/**
 * A surface modelled on flat ground, in world coordinates, laid over the hills: cut along the ground's own creases,
 * every other attribute interpolated. Returns the geometry itself in a city without any.
 */
export function drapeSurface(source) {
  if (!near) return source;
  const names = ['position', ...Object.keys(source.attributes).filter((n) => n !== 'position')];
  const sizes = names.map((n) => source.attributes[n].itemSize), out = names.map(() => []);
  // A vertex: x, z, then y and the other attributes
  const read = (v) => {
    const { array } = source.attributes.position, vertex = [array[v * 3], array[v * 3 + 2], array[v * 3 + 1]];
    for (let i = 1; i < names.length; i++) for (let c = 0; c < sizes[i]; c++) vertex.push(source.attributes[names[i]].array[v * sizes[i] + c]);
    return vertex;
  };
  const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  const write = (p) => {
    out[0].push(p[0], p[2], p[1]);
    let at = 3;
    for (let i = 1; i < names.length; i++) for (let c = 0; c < sizes[i]; c++) out[i].push(p[at++]);
  };
  const { index } = source, count = index ? index.count : source.attributes.position.count;
  const corner = (k) => read(index ? index.getX(k) : k);
  for (let k = 0; k < count; k += 3) {
    const polygon = [corner(k), corner(k + 1), corner(k + 2)];
    if (k + 5 < count) { // a quad's two halves together
      const [a, c, d] = [corner(k + 3), corner(k + 4), corner(k + 5)];
      const [p, q, r] = polygon;
      if (same(a, p) && same(c, r) && Math.abs(p[0] + r[0] - q[0] - d[0]) + Math.abs(p[1] + r[1] - q[1] - d[1]) + Math.abs(p[2] + r[2] - q[2] - d[2]) < 0.4) {
        polygon.push(d);
        k += 3;
      }
    }
    cutAlongCreases([polygon], ([piece]) => {
      for (let i = 2; i < piece.length; i++) { write(piece[0]); write(piece[i - 1]); write(piece[i]); }
    });
  }
  const draped = new THREE.BufferGeometry();
  names.forEach((n, i) => {
    const { array: { constructor }, normalized } = source.attributes[n];
    draped.setAttribute(n, new THREE.BufferAttribute(new constructor(out[i]), sizes[i], normalized));
  });
  return raise(draped);
}

// Over a whole cell, so that the ground's facets don't show
function smoothSlopeAt(x, z, out) {
  const r = near.cell * 0.5;
  out.x = (groundAt(x + r, z) - groundAt(x - r, z)) / (r * 2);
  out.z = (groundAt(x, z + r) - groundAt(x, z - r)) / (r * 2);
}

/** Lays the surfaces and stands the instances under `root` on the hills, except those marked `userData.level`. Their
 * own transforms are the world's: everything under `root` has to stand where it was modelled. */
export function drapeGroup(root) {
  if (!near) return;
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.userData.level) return;
    if (mesh.isInstancedMesh) {
      for (let i = 0; i < mesh.count; i++) drapeMatrix(mesh.instanceMatrix.array, i * 16, !!mesh.userData.tilt);
      if (mesh.boundingSphere) mesh.computeBoundingSphere();
    } else {
      const { geometry } = mesh, reach = geometry.boundingSphere?.radius;
      mesh.geometry = drapeSurface(geometry);
      if (reach) { // with as much to spare as it had
        geometry.computeBoundingSphere();
        mesh.geometry.computeBoundingSphere();
        mesh.geometry.boundingSphere.radius += reach - geometry.boundingSphere.radius;
      }
      geometry.dispose();
    }
  });
}
