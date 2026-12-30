import * as THREE from 'three/webgpu';
import { texture, uniform } from 'three/tsl';

// The hills of a city. Everything that moves is worked out as if the city were flat, y being the height above the
// ground at a place; what is drawn is then lifted onto the ground's real height there. Cities without hills have none
// of this: every height is 0.
//
// The ground is a grid of heights whose cells are cut in two along x - z. Whatever lies on it is cut along the same
// lines, so that layers a centimetre apart (roadway, paint, sidewalks, lawns) stay that far apart on every slope.

let near = null; // { cell, x0, z0, w, h, values, smooth }
let far = null;

const CALM = [30, 150]; // m over the ground: from here on heights follow the lie of the land, and no longer each street

const flat = () => {
  const t = new THREE.DataTexture(new Uint16Array(1), 1, 1, THREE.RedFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
};
const noHills = flat();
const heights = texture(noHills);
const origin = uniform(new THREE.Vector2()), size = uniform(new THREE.Vector2(1, 1));

/** Shaders: the ground's height at a world xz, to compare or subtract from positionWorld.y */
export const terrainHeight = (xz) => heights.sample(xz.sub(origin).div(size)).level(0).r;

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

/** Switches a city's hills in, or none (null) */
export function activateTerrain(terrain) {
  if (heights.value !== noHills) heights.value.dispose();
  near = terrain?.near ?? null;
  far = terrain?.far ?? null;
  heights.value = noHills;
  if (!near) return;
  const { cell, x0, z0, w, h, values } = near;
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
// The parts of a convex polygon between the lines where `along(vertex)` is a multiple of `cell`
function slices(polygon, along, cell, out) {
  let low = Infinity, high = -Infinity;
  for (const p of polygon) { const v = along(p); low = Math.min(low, v); high = Math.max(high, v); }
  const from = Math.floor((low + EPS) / cell), to = Math.ceil((high - EPS) / cell);
  if (to - from <= 1) { out.push(polygon); return; }
  let rest = polygon;
  for (let i = from + 1; i < to; i++) {
    const line = i * cell, below = [], above = [];
    for (let k = 0; k < rest.length; k++) {
      const a = rest[k], b = rest[(k + 1) % rest.length], da = along(a) - line, db = along(b) - line;
      if (da <= EPS) below.push(a);
      if (da >= -EPS) above.push(a);
      if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) {
        // From the same end for both triangles that share an edge
        const [p, q, dp, dq] = da < db ? [a, b, da, db] : [b, a, db, da], t = dp / (dp - dq);
        const cut = p.map((v, n) => v + (q[n] - v) * t);
        below.push(cut);
        above.push(cut);
      }
    }
    if (below.length > 2) out.push(below);
    rest = above;
  }
  if (rest.length > 2) out.push(rest);
}

/**
 * A surface modelled on flat ground, in world coordinates, laid over the hills: cut along the ground's own creases,
 * every other attribute interpolated. Returns the geometry itself in a city without any.
 */
export function drapeSurface(geometry) {
  if (!near) return geometry;
  const { cell } = near, source = geometry.index ? geometry.toNonIndexed() : geometry;
  const names = Object.keys(source.attributes), sizes = names.map((n) => source.attributes[n].itemSize);
  const out = names.map(() => []);
  const at = [];
  let offset = 0;
  names.forEach((n, i) => { at[i] = offset; offset += sizes[i]; });
  const P = at[names.indexOf('position')], N = names.includes('normal') ? at[names.indexOf('normal')] : -1;
  const alongX = (p) => p[P], alongZ = (p) => p[P + 2], across = (p) => p[P] - p[P + 2];
  const rows = [], cells = [], pieces = [];
  const count = source.attributes.position.count;
  for (let v = 0; v < count; v += 3) {
    const triangle = [0, 1, 2].map((k) => {
      const vertex = new Array(offset);
      names.forEach((n, i) => {
        const { array } = source.attributes[n];
        for (let c = 0; c < sizes[i]; c++) vertex[at[i] + c] = array[(v + k) * sizes[i] + c];
      });
      return vertex;
    });
    rows.length = cells.length = pieces.length = 0;
    slices(triangle, alongX, cell, rows);
    for (const p of rows) slices(p, alongZ, cell, cells);
    for (const p of cells) slices(p, across, cell, pieces);
    for (const piece of pieces) {
      for (let k = 2; k < piece.length; k++) {
        for (const p of [piece[0], piece[k - 1], piece[k]]) for (let i = 0; i < names.length; i++) for (let c = 0; c < sizes[i]; c++) out[i].push(p[at[i] + c]);
      }
    }
  }
  const draped = new THREE.BufferGeometry();
  names.forEach((n, i) => {
    const { array: { constructor }, normalized } = source.attributes[n];
    draped.setAttribute(n, new THREE.BufferAttribute(new constructor(out[i]), sizes[i], normalized));
  });
  const p = draped.attributes.position.array, n = N >= 0 ? draped.attributes.normal.array : null;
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
  return draped;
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
