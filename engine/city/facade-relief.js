import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Fn, attribute, color, float, fract, max, mix, normalWorldGeometry, positionWorld, smoothstep, step, vec2, varying } from 'three/tsl';
import { terrainHeight } from '../shared/terrain.js';
import { AC_UNIT, STRING_COURSE, WALL_KINDS, buildingLook, filteredPulse, noise2D } from './tsl-materials.js';

// What stands out of the flat walls near the camera: window sills and heads, air conditioners, string courses, plinths,
// doorsteps and door hoods on masonry, balconies with iron railings where the style has them, mullions and transoms on
// curtain walls. All of it is worked out from the walls'
// own attributes (building-footprints.js), on the very grid that their shaders draw windows on, into one instanced box.

const CELL = 64; // m
const STEP = 5; // m the camera moves before it is worked out again
const RISE = 0.22; // m, of the ground floor over the street
const DRESSED = 0, LIMESTONE = 1, PAINTED = 2, METAL = 3, PLASTIC = 4; // how `facadePart` gets its colour

const { fround, floor, hypot, min, max: most } = Math;
const share = (x) => fround(x - floor(x));

/** roomCell().x in the shaders (tsl-materials.js), in their precision */
function roomRandom(x, y) {
  const p = [share(fround(x * 0.1031)), share(fround(y * 0.1030)), share(fround(x * 0.0973)), share(fround(y * 0.1099))];
  const d = fround(p[0] * (p[3] + 33.33) + p[1] * (p[2] + 33.33) + p[2] * (p[0] + 33.33) + p[3] * (p[1] + 33.33));
  return share(fround(fround(p[0] + d + p[1] + d) * fround(p[2] + d)));
}

function createReliefMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial();
  const paint = varying(attribute('reliefPaint', 'vec4')); // its colour & the seed of its building
  const part = attribute('reliefPart', 'float');
  const look = buildingLook(paint.w);
  const is = (kind) => varying(step(kind - 0.5, part).mul(step(part, kind + 0.5)));
  const metal = is(METAL), plastic = is(PLASTIC);
  mat.colorNode = Fn(() => {
    // As the walls colour their own dressed stone and frames
    const dressed = mix(paint.xyz, color(0xb3aea2), look.y.mul(0.75).mul(is(LIMESTONE)));
    const trim = mix(dressed, color(0xe6e0d3), look.z.mul(0.25).add(0.55).mul(is(PAINTED))).mul(0.94);
    const along = positionWorld.x.add(positionWorld.z);
    const upright = smoothstep(0.7, 0.4, normalWorldGeometry.y.abs());
    const tone = noise2D(vec2(along.mul(1.9), positionWorld.y.mul(2.3))).sub(0.5).mul(0.2).add(1.0);
    const soot = smoothstep(0.45, 0.9, noise2D(vec2(along.mul(3.1), positionWorld.y.mul(0.3)).add(17.0))).mul(0.24).mul(upright)
      .add(smoothstep(1.6, 0.2, positionWorld.y.sub(terrainHeight(positionWorld.xz))).mul(0.16)).add(upright.oneMinus().mul(0.1));
    const stone = mix(trim.mul(tone), color(0x4a4236), soot);
    const slats = filteredPulse(fract(positionWorld.y.mul(16.0)), 0.0, 0.55, positionWorld.y.mul(16.0).fwidth());
    const casing = paint.xyz.mul(mix(1.0, 0.62, slats.mul(upright)));
    return mix(mix(stone, paint.xyz.mul(look.x.mul(0.5).add(0.72)), metal), casing, plastic);
  })();
  mat.roughnessNode = mix(float(0.78), float(0.46), max(metal, plastic));
  mat.metalnessNode = metal.mul(0.6);
  // Undersides see the street, not the sky
  mat.aoNode = smoothstep(-1.0, 0.0, normalWorldGeometry.y).mul(0.55).add(0.45);
  return mat;
}

// 1 m x 1 m of wrought iron
function railingGeometry() {
  const strip = (x, y, w, h) => new THREE.PlaneGeometry(w, h).translate(x, y, 0);
  return mergeGeometries([
    new THREE.BoxGeometry(1, 0.045, 0.05).translate(0, 0.98, 0), strip(0, 0.07, 1, 0.03), strip(0, 0.74, 1, 0.022),
    ...Array.from({ length: 9 }, (_, i) => strip((i - 4) / 9, 0.5, 0.018, 0.96)),
    ...Array.from({ length: 4 }, (_, i) => new THREE.RingGeometry(0.065, 0.09, 8).translate((i - 1.5) / 4, 0.86, 0)),
    ...Array.from({ length: 4 }, (_, i) => new THREE.RingGeometry(0.07, 0.095, 8).translate((i - 1.5) / 4, 0.3, 0))
  ]);
}

/**
 * `chunks`: the wall meshes of createBuildingFootprints(), before anything splits them up. update(camera, detail) follows
 * the camera; `detail` (0..1) is how much of it there is.
 */
function createFacadeRelief(group, chunks, capacity = 9000) {
  const cells = new Map();
  const walls = [];
  for (const { geometry, material } of chunks) {
    const style = material.userData.facade;
    if (!style) continue;
    const { position, normal, facadeWall } = geometry.attributes;
    for (let v = 0; v + 3 < position.count; v++) {
      // Every wall is a quad of its own, from its foot at a & b to its top; roofs come in between
      if (normal.array[v * 3 + 1] !== 0 || facadeWall.array[v * 4 + 2] === WALL_KINDS.lotLine) continue;
      const p = position.array, o = v * 3;
      const id = walls.push({ geometry, style, v }) - 1;
      const x0 = floor(min(p[o], p[o + 3]) / CELL), x1 = floor(most(p[o], p[o + 3]) / CELL);
      const z0 = floor(min(p[o + 2], p[o + 5]) / CELL), z1 = floor(most(p[o + 2], p[o + 5]) / CELL);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
        const key = i + ',' + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(id);
      }
      v += 3;
    }
  }

  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5); // stands on the wall, out along +z
  const paints = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const parts = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
  box.setAttribute('reliefPaint', paints);
  box.setAttribute('reliefPart', parts);
  const mesh = new THREE.InstancedMesh(box, createReliefMaterial(), capacity);
  mesh.name = 'FacadeRelief';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  for (const a of [mesh.instanceMatrix, paints, parts]) a.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);

  // Railings, in lengths of a metre or so: rails, bars and a row of scrolls between them
  const RAILINGS = [...chunks].some((c) => c.material.userData.facade?.balconies) ? 5000 : 0;
  let railings = null, railCount = 0;
  if (RAILINGS) {
    railings = new THREE.InstancedMesh(railingGeometry(), new THREE.MeshStandardNodeMaterial({ color: 0x1b1d20, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide }), RAILINGS);
    railings.name = 'BalconyRailings';
    railings.castShadow = railings.receiveShadow = true;
    railings.frustumCulled = false;
    railings.count = 0;
    railings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(railings);
  }

  const matrices = mesh.instanceMatrix.array;
  const tint = new THREE.Color();
  let count = 0;
  const wall = { ax: 0, az: 0, tx: 0, tz: 0, nx: 0, nz: 0, r: 0, g: 0, b: 0, seed: 0, footing: 0 };

  /** A box w x h x d on the wall, its middle `s` m from a and `y` up */
  function put(s, y, w, h, d, part) {
    if (count === capacity || w <= 0 || h <= 0) return;
    const o = count * 16, { tx, tz, nx, nz } = wall;
    matrices[o] = tx * w; matrices[o + 1] = 0; matrices[o + 2] = tz * w; matrices[o + 3] = 0;
    matrices[o + 4] = 0; matrices[o + 5] = h; matrices[o + 6] = 0; matrices[o + 7] = 0;
    matrices[o + 8] = nx * d; matrices[o + 9] = 0; matrices[o + 10] = nz * d; matrices[o + 11] = 0;
    matrices[o + 12] = wall.ax + tx * s; matrices[o + 13] = y + wall.footing; matrices[o + 14] = wall.az + tz * s; matrices[o + 15] = 1;
    paints.array.set([wall.r, wall.g, wall.b, wall.seed], count * 4);
    parts.array[count++] = part;
  }

  /** `w` m of railing, 1 m high, `out` m from the wall */
  function rail(s, y, w, h, out) {
    const pieces = Math.max(1, Math.round(w / 1.1)), step = w / pieces, { tx, tz, nx, nz } = wall;
    for (let i = 0; i < pieces && railCount < RAILINGS; i++) {
      const at = s - w / 2 + (i + 0.5) * step;
      railings.instanceMatrix.array.set([tx * step, 0, tz * step, 0, 0, h, 0, 0, nx, 0, nz, 0,
        wall.ax + tx * at + nx * out, y + wall.footing, wall.az + tz * at + nz * out, 1], railCount++ * 16);
    }
  }

  // `reach`: how far from the camera (cx, eyeY, cz) parts are still drawn
  function dress({ geometry, style, v }, cx, eyeY, cz, reach) {
    const { position, normal, box: size, facadeWall, wallPaint } = geometry.attributes;
    const p = position.array, o = v * 3;
    // Heights are over the ground that the building stands on
    const footing = facadeWall.array[v * 4 + 3], cy = eyeY - footing;
    const ax = p[o], az = p[o + 2], bottom = p[o + 1] - footing, top = p[o + 7] - footing;
    const nx = normal.array[o], nz = normal.array[o + 2];
    const away = (cx - ax) * nx + (cz - az) * nz;
    if (away <= 0 || away > reach) return; // seen from behind
    const width = size.array[v * 4], seedTone = size.array[v * 4 + 3], seed = floor(seedTone);
    const kind = facadeWall.array[v * 4 + 2], reverse = facadeWall.array[v * 4] > 0.5;
    const tx = (p[o + 3] - ax) / width, tz = (p[o + 5] - az) / width;
    const along = (cx - ax) * tx + (cz - az) * tz;
    if (along < -reach || along > width + reach || width < 1.2) return;
    Object.assign(wall, { ax, az, tx, tz, nx, nz, seed, footing });

    const { windowWidth, floorHeight, masonry } = style;
    const pier = style.cornerPier > 0 ? min(style.cornerPier, width * 0.2) : 0;
    const inner = width - pier * 2, bays = most(floor(inner / windowWidth + 0.497), 1), bay = inner / bays;
    const across = Math.sqrt(reach * reach - away * away);
    const first = most(0, floor((along - across - pier) / bay)), last = min(bays - 1, floor((along + across - pier) / bay));
    const from = most(0, floor(bottom / floorHeight + 0.2)), up = Math.sqrt(reach * reach - away * away);
    // Whole storeys only, below the coping
    const storeys = floor((top + 0.05) / floorHeight);
    const lowest = most(from, floor((cy - up) / floorHeight)), highest = min(storeys - 1, floor((cy + up) / floorHeight));
    const front = kind < WALL_KINDS.rear, shop = kind === WALL_KINDS.shop && bottom > 1;
    const left = most(0, along - across), right = min(width, along + across);
    const middle = (left + right) / 2, length = right - left;

    if (!masonry) {
      tint.setHex(style.frameTint);
      [wall.r, wall.g, wall.b] = [tint.r, tint.g, tint.b];
      const base = most(bottom, floorHeight, cy - up), crown = min(top - 0.33, cy + up);
      for (let i = first; i <= last + 1; i++) put(min(most(i * bay, 0.04), width - 0.04), (base + crown) / 2, 0.075, crown - base, 0.16, METAL);
      for (let j = most(1, lowest); j <= highest; j++) put(middle, (j + style.spandrelRatio) * floorHeight, length, 0.07, 0.09, METAL);
      if (shop) put(middle, floorHeight + 0.12, length, 0.24, 0.3, METAL);
      return;
    }

    const painted = !!wallPaint;
    const brick = painted ? wallPaint.array[v * 4 + 3] > 0.5 && wallPaint.array[v * 4 + 3] < 1.5 : style.brickShare > 0.99;
    if (painted) [wall.r, wall.g, wall.b] = wallPaint.array.subarray(v * 4, v * 4 + 3);
    else {
      tint.setHex(brick ? style.trimColor : style.stoneColor);
      [wall.r, wall.g, wall.b] = [tint.r, tint.g, tint.b];
    }
    const stone = painted ? PAINTED : brick ? DRESSED : LIMESTONE;
    const x0 = (1 - style.windowRatioX) / 2, y0 = (1 - style.windowRatioY) / 2;
    const wallSeed = floor(seedTone + nx * 17 + nz * 37);
    const doors = most(floor(width / 28 + 0.5), 1), unit = width / doors;
    // One building in three has heads like little cornices over its windows
    const hoods = front && roomRandom(seed, 11) < 0.35;

    for (let j = lowest; j <= highest; j++) {
      for (let i = first; i <= last; i++) {
        const cell = reverse ? bays - 1 - i : i; // the shader counts them along the world's axes
        const s = pier + (i + 0.5) * bay;
        // (the bays of the doors have no windows)
        if (j === 0 && front && Math.abs((s / unit) % 1 - 0.5) * unit <= min(0.95, unit / 2 - 0.28) + 0.3 + bay * 0.4) continue;
        const dy = (j + 0.5) * floorHeight - cy, ds = s - along;
        const distance = hypot(away, ds, dy);
        if (distance > reach) continue;
        const opening = bay * style.windowRatioX, wide = opening + bay * 0.09;
        if (style.balconies && front && j > 0 && distance < reach * 0.62 && !style.balconies.includes(j)) rail(s, (j + y0) * floorHeight, opening + 0.1, 0.85, 0.12);
        put(s, (j + y0 - 0.016) * floorHeight, wide, 0.034 * floorHeight, front ? 0.13 : 0.08, stone);
        if (style.ledges && front && j > 0 && distance < reach * 0.75) {
          put(s, (j + 1 - y0 + 0.025) * floorHeight, wide + 0.14, 0.09, 0.28, stone);
        } else if (hoods) {
          put(s, (j + 1 - y0 + 0.02) * floorHeight, wide, 0.04 * floorHeight, 0.08, stone);
          put(s, (j + 1 - y0 + 0.05) * floorHeight, wide + 0.12, 0.025 * floorHeight, 0.19, stone);
        } else if (front && brick && distance < reach * 0.7) put(s, (j + 1 - y0 + 0.029) * floorHeight, wide, 0.058 * floorHeight, 0.035, stone);
        if (j > 0 && roomRandom(fround(cell + wallSeed + fround(style.seed * 1.3 + 7.1)), fround(j + 91.7)) >= 1 - style.airConditioners) {
          const { r, g, b } = wall;
          [wall.r, wall.g, wall.b] = [0.72, 0.7, 0.66];
          put(s, (j + y0 + AC_UNIT.height / 2) * floorHeight + 0.01, bay * (AC_UNIT.x1 - AC_UNIT.x0) + 0.02, AC_UNIT.height * floorHeight, 0.3, PLASTIC);
          if (style.ledges && distance < reach * 0.65) {
            [wall.r, wall.g, wall.b] = [0.32, 0.34, 0.36];
            put(s, (j + y0) * floorHeight - 0.02, bay * (AC_UNIT.x1 - AC_UNIT.x0) + 0.08, 0.05, 0.34, METAL);
          }
          Object.assign(wall, { r, g, b });
        }
      }
    }
    if (!front) return;
    for (const j of style.balconies ?? []) {
      const y = (j + y0) * floorHeight - 0.12;
      if (j >= storeys || Math.abs(y - cy) > up) continue;
      put(middle, y, length - 0.1, 0.16, 0.62, stone);
      if (away < reach * 0.8) rail(middle, y + 0.08, length - 0.1, 0.95, 0.56);
    }
    const bandEvery = style.ledges ? 3 : 6;
    for (let k = 1; k * bandEvery <= storeys; k++) {
      const high = (1 - STRING_COURSE) * 6 * floorHeight, y = k * bandEvery * floorHeight - high / 2;
      if (Math.abs(y - cy) > up || y + high > top - 0.6) continue;
      put(middle, y - high * 0.12, length, high * 0.7, style.ledges ? 0.2 : 0.14, stone);
      put(middle, y + high * 0.36, length, high * 0.24, style.ledges ? 0.3 : 0.24, stone);
    }
    if (cy > up) return;
    if (shop) {
      put(middle, bottom + 0.1, length, style.ledges ? 0.24 : 0.2, style.ledges ? 0.56 : 0.26, stone); // over the shop signs
      return;
    }
    if (bottom > 1) return;
    // A plinth, open where the doors are (createBuildingEntrance), each with its step & hood
    const half = min(unit >= 18 ? 0.95 : 0.56, unit / 2 - 0.28) + 0.2;
    const doorTop = min(2.48, top - 0.74) + 0.2 + RISE;
    const hasDoors = unit >= 1.3 && doorTop > 1.9 + RISE;
    let start = 0;
    for (let i = 0; i < doors && hasDoors; i++) {
      const s = (i + 0.5) * unit;
      put((start + s - half) / 2, RISE + 0.3, s - half - start, 0.6, 0.09, stone);
      start = s + half;
      if (hypot(away, s - along) > reach) continue;
      put(s, RISE + 0.04, half * 2 + 0.3, 0.12, 0.42, stone);
      if (hoods || roomRandom(seed, 23 + i) < 0.5) put(s, doorTop + 0.09, half * 2 + 0.36, 0.16, 0.5, stone);
      for (const side of [-1, 1]) put(s + side * (half + 0.07), (doorTop + RISE) / 2, 0.16, doorTop - RISE, 0.07, stone);
    }
    put((start + width) / 2, RISE + 0.3, width - start, 0.6, 0.09, stone);
  }

  const last = new THREE.Vector3(Infinity, 0, 0);
  let lastDetail = -1;
  const near = new Map(); // id -> distance
  function update({ position: { x, y, z } }, detail) {
    if (detail === lastDetail && hypot(x - last.x, y - last.y, z - last.z) < STEP) return;
    last.set(x, y, z);
    lastDetail = detail;
    const reach = 40 + 65 * detail, room = floor(capacity * (0.1 + 0.9 * detail));
    near.clear();
    for (let i = floor((x - reach) / CELL); i <= floor((x + reach) / CELL); i++) {
      for (let j = floor((z - reach) / CELL); j <= floor((z + reach) / CELL); j++) {
        for (const id of cells.get(i + ',' + j) ?? []) {
          if (near.has(id)) continue;
          const { geometry, v } = walls[id], p = geometry.attributes.position.array, o = v * 3;
          const dx = p[o + 3] - p[o], dz = p[o + 5] - p[o + 2];
          const t = min(most(((x - p[o]) * dx + (z - p[o + 2]) * dz) / (dx * dx + dz * dz), 0), 1);
          near.set(id, hypot(p[o] + dx * t - x, p[o + 2] + dz * t - z));
        }
      }
    }
    count = railCount = 0;
    // The nearest walls first, should there be too many
    for (const [id, distance] of [...near].sort((a, b) => a[1] - b[1])) {
      if (distance > reach || count >= room) break;
      dress(walls[id], x, y, z, reach);
    }
    mesh.count = count;
    if (railings) {
      railings.count = railCount;
      railings.instanceMatrix.clearUpdateRanges();
      railings.instanceMatrix.addUpdateRange(0, railCount * 16);
      railings.instanceMatrix.needsUpdate = true;
    }
    for (const [a, size] of [[mesh.instanceMatrix, 16], [paints, 4], [parts, 1]]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * size);
      a.needsUpdate = true;
    }
  }

  return { update };
}

export { createFacadeRelief };
