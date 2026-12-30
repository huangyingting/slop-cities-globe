import * as THREE from 'three/webgpu';
import { Fn, positionWorld, attribute, color, float, vec3, mix, max, abs, fract, step, smoothstep, fwidth, length } from 'three/tsl';
import { cityUniforms } from '../../engine/city/tsl-materials.js';
import { createDistantBuildingMaterial, buildBuildingChunks, valueNoise, nightFactor } from '../../engine/city/distant-city.js';
import { mulberry32 } from '../../engine/shared/random.js';
import { countryAt, groundAt as cityGroundAt, hasTerrain } from '../../engine/shared/terrain.js';
import { flatPolygon, cutIntoCells, addChunks } from './ground.js';

// The country round the detailed city, out to the horizon: its coasts, hills, suburbs, far skylines and mountains, from
// a city's rough outline of them ({ coasts, lakes, rivers, hills, density, clusters, mountains, tints, green })

const REACH = 11000; // how far from the city its suburbs are built (m)
const FAR_LAND = 80000; // farther than any land reaches

function inside(polygon, x, z) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}

// The outline of a river `half` m to either side of its course
function banks(path, half) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p.x, 0, p.z)), false, 'centripetal');
  const count = path.length * 4, left = [], right = [], at = new THREE.Vector3(), along = new THREE.Vector3();
  for (let i = 0; i <= count; i++) {
    curve.getPoint(i / count, at);
    curve.getTangent(i / count, along);
    left.push({ x: at.x - along.z * half, z: at.z + along.x * half });
    right.push({ x: at.x + along.z * half, z: at.z - along.x * half });
  }
  return [...left, ...right.reverse()];
}

// How far a point lies to the left of the line from p to q
const leftOf = (p, q, { x, z }) => ((x - p.x) * (q.z - p.z) - (z - p.z) * (q.x - p.x)) / Math.hypot(q.x - p.x, q.z - p.z);

// The part of a polygon at least `margin` to the left of the line from p to q, or to its right
function clip(polygon, p, q, left, margin = 0) {
  const side = (a) => (left ? 1 : -1) * leftOf(p, q, a) - margin;
  return polygon.flatMap((a, i) => {
    const b = polygon[(i + 1) % polygon.length], da = side(a), db = side(b);
    const out = da >= 0 ? [a] : [];
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
    return out;
  });
}

function landMaterial({ green }) {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  const p = positionWorld.xz;
  const near = smoothstep(9, 2, length(fwidth(p)));
  const grid = (v, size) => abs(fract(v.div(size)).sub(0.5)).mul(size);
  const streets = max(step(grid(p.x, 118), 5), step(grid(p.y, 92), 4)).mul(near);
  const wood = smoothstep(0.62 - green * 0.45, 0.78 - green * 0.45, valueNoise(p.mul(0.0021).add(3.7)).mul(0.7).add(valueNoise(p.mul(0.011)).mul(0.3)));
  const roofs = mix(color(0x6d6a62), color(0x94908a), valueNoise(p.mul(0.05)));
  const trees = mix(color(0x24351c), color(0x3b4d28), valueNoise(p.mul(0.06).add(11.1)));
  const mixed = mix(roofs, trees, valueNoise(p.mul(0.019).add(5.3)).mul(0.5).add(green * 0.35));
  material.colorNode = mix(mix(mixed, color(0x4b4b4c), streets.mul(0.7)), trees, wood);
  const lamps = streets.mul(float(1).sub(wood)).mul(step(0.5, valueNoise(p.mul(0.09))));
  material.emissiveNode = vec3(1.0, 0.5, 0.17).mul(lamps.mul(nightFactor(cityUniforms)).mul(0.5));
  return material;
}

// A range as a strip of crests: [{ x, z, height }], with its foot at sea level in front of and behind it
function buildMountain(group, { ridge, depth, snowFrom, rock }) {
  const COLUMNS = 14, position = [], tint = [], index = [];
  const rand = mulberry32(Math.round(ridge[0].x));
  const samples = [];
  for (let i = 0; i + 1 < ridge.length; i++) {
    for (let k = 0; k < 10; k++) {
      const t = k / 10, a = ridge[i], b = ridge[i + 1], s = t * t * (3 - 2 * t);
      const rough = ridge[0].smooth ? 0.03 : 0.16;
      samples.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, height: (a.height + (b.height - a.height) * s) * (1 - rough + rand() * rough * 2) });
    }
  }
  samples.forEach((p) => {
    const l = Math.hypot(p.x, p.z), ux = p.x / l, uz = p.z / l; // away from the city
    for (let c = 0; c <= COLUMNS; c++) {
      const t = c / COLUMNS * 2 - 1; // from the near foot over the crest to the far one
      const fall = Math.pow(1 - Math.abs(t), 1.25);
      const y = p.height * fall * (c === COLUMNS / 2 ? 1 : 0.86 + rand() * 0.24);
      position.push(p.x + ux * t * depth, y, p.z + uz * t * depth);
      tint.push(y);
    }
  });
  const row = COLUMNS + 1;
  for (let i = 0; i + 1 < samples.length; i++) {
    for (let c = 0; c < COLUMNS; c++) {
      const a = i * row + c, b = a + 1, d = a + row, e = d + 1;
      index.push(a, b, d, b, e, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('altitude', new THREE.Float32BufferAttribute(tint, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 1, side: THREE.DoubleSide });
  material.colorNode = Fn(() => {
    const y = attribute('altitude', 'float');
    const snow = smoothstep(snowFrom * 0.85, snowFrom * 1.2, y.add(valueNoise(positionWorld.xz.mul(0.0024)).sub(0.5).mul(snowFrom * 0.5)));
    return mix(color(rock), color(0xe9eef4), snow);
  })();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Mountains';
  mesh.userData.cullDistance = Infinity;
  group.add(mesh);
}

function buildSurroundings(scene, config, outline) {
  const group = new THREE.Group();
  group.name = 'Boroughs';
  const { ISLAND_BOUNDS: b, extent, project } = config;
  const sides = extent.map((p, i) => [p, extent[(i + 1) % extent.length]]);
  // The detailed city lies on one side of all of its edges
  const middle = { x: (extent[0].x + extent[2].x) / 2, z: (extent[0].z + extent[2].z) / 2 };
  const cityOnLeft = leftOf(...sides[0], middle) > 0;
  const outsideBy = (x, z) => Math.max(...sides.map(([p, q]) => (cityOnLeft ? -1 : 1) * leftOf(p, q, { x, z })));
  const world = ([lat, lon]) => project(lat, lon);
  const coasts = outline.coasts.map((ring) => ring.map(world));
  const lakes = [...(outline.lakes ?? []).map((ring) => ring.map(world)), ...(outline.rivers ?? []).map(({ path, width }) => banks(path.map(world), width / 2))];
  const hills = (outline.hills ?? []).map(([lat, lon, height, radius]) => ({ ...project(lat, lon), height, radius }));
  const shores = [...coasts, ...lakes].flatMap((ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]]));
  const toShore = (x, z) => {
    let best = Infinity;
    for (const [p, q] of shores) {
      const dx = q.x - p.x, dz = q.z - p.z;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(p.x + dx * t - x, p.z + dz * t - z));
    }
    return best;
  };
  // A hilly city's go on where its own end, a little lower than its rim; round a flat one they rise away from it.
  // None stand in the water.
  const hilly = hasTerrain();
  const groundAt = (x, z) => {
    let y = 0;
    if (hilly) {
      const outside = outsideBy(x, z), beyond = THREE.MathUtils.smoothstep(outside, 0, 500);
      y = cityGroundAt(x, z) * (1 - beyond) + countryAt(x, z) * beyond;
      return Math.max(0, Math.min(y - 2.5 * (1 - THREE.MathUtils.smoothstep(outside, 0, 90)), (toShore(x, z) - 40) * 0.4 + 200 * (1 - beyond)));
    }
    for (const h of hills) y += h.height * Math.exp(-((x - h.x) ** 2 + (z - h.z) ** 2) / (h.radius * h.radius));
    if (y < 0.5) return 0;
    return y * THREE.MathUtils.smoothstep(outsideBy(x, z), 0, 700) * THREE.MathUtils.smoothstep(toShore(x, z), 0, 260);
  };

  // Finer near a hilly city, whose rim it meets
  const lines = (from, to) => {
    const at = [];
    for (let v = -FAR_LAND; v < FAR_LAND; v += v >= from - 500 && v < to + 500 ? 60 : 210) at.push(v);
    return [...at, FAR_LAND];
  };
  const creases = hilly ? { x: lines(b.minX, b.maxX), z: lines(b.minZ, b.maxZ) } : null;
  const pieces = [];
  for (const ring of coasts) {
    // Beside each edge of the city in turn, less what lies beside the edges before (2 m under its rim)
    const beside = sides.map(([p, q], i) => sides.slice(0, i).reduce(
      (part, [a, b]) => clip(part, a, b, cityOnLeft, 2), clip(ring, p, q, !cityOnLeft, -2)
    ));
    for (const part of beside) {
      if (part.length < 3) continue;
      const holes = lakes.filter((lake) => lake.every((p) => inside(part, p.x, p.z)));
      const geometry = cutIntoCells(flatPolygon(part, -0.06, holes), 220, creases);
      const { position } = geometry.attributes;
      for (let i = 0; i < position.count; i++) position.setY(i, groundAt(position.getX(i), position.getZ(i)) - 0.06);
      geometry.computeVertexNormals();
      pieces.push(geometry);
    }
  }
  addChunks(group, pieces, landMaterial(outline), { cell: 40000 });

  // Suburbs, thinning out with distance
  const rand = mulberry32(4711);
  const list = [];
  const clusters = outline.clusters.map(([lat, lon, radius, height, share]) => ({ ...project(lat, lon), radius, height, share }));
  const built = (x, z) => coasts.some((c) => inside(c, x, z)) && !lakes.some((l) => inside(l, x, z));
  const STEP = 58, foot = hilly ? 4 : 0.6; // m into the ground
  for (let x = b.minX - REACH; x < b.maxX + REACH; x += STEP) {
    for (let z = b.minZ - REACH; z < b.maxZ + REACH; z += STEP) {
      const px = x + (rand() - 0.5) * 26, pz = z + (rand() - 0.5) * 26;
      const outside = outsideBy(px, pz);
      if (outside < 12) continue;
      const cluster = clusters.find((c) => Math.hypot(px - c.x, pz - c.z) < c.radius);
      if (rand() > (cluster ? cluster.share : outline.density * Math.max(0.12, 1 - outside / REACH))) continue;
      if (!built(px, pz) || toShore(px, pz) < 40) continue;
      const tall = cluster && rand() < 0.5;
      const kind = tall ? outline.tower : outline.house;
      const h = tall ? cluster.height * (0.55 + rand() * 0.6) : kind.height[0] + rand() * (kind.height[1] - kind.height[0]);
      list.push({
        x: px, y: groundAt(px, pz) - foot, z: pz, w: kind.width[0] + rand() * (kind.width[1] - kind.width[0]), d: kind.depth[0] + rand() * (kind.depth[1] - kind.depth[0]),
        h: h + foot, rot: rand() < 0.5 ? 0 : Math.PI / 2, seed: Math.floor(rand() * 1000),
        tint: outline.tints[Math.floor(rand() * outline.tints.length)], style: tall ? (rand() < outline.tower.glass ? 1 : 3) : 0
      });
    }
  }
  const material = createDistantBuildingMaterial(cityUniforms);
  for (const mesh of buildBuildingChunks(list, material, 2400, 'Suburbs')) group.add(mesh);

  for (const m of outline.mountains ?? []) {
    buildMountain(group, { ...m, ridge: m.ridge.map(([lat, lon, height]) => ({ ...nearer(project(lat, lon), m.distance), height: height * m.scale, smooth: m.smooth })) });
  }
  scene.add(group);
  return { group, colliders: [] };
}

// A far summit brought within the camera's reach on its own bearing
function nearer({ x, z }, distance) {
  const l = Math.hypot(x, z);
  return { x: (x / l) * distance, z: (z / l) * distance };
}

export { buildSurroundings };
