import * as THREE from 'three/webgpu';
import {
  Fn, If, Loop, Break, float, int, vec2, vec3, vec4, uvec3, uniform, texture3D, textureStore, instanceIndex, normalWorld, positionWorld,
  smoothstep, mix, max, renderGroup
} from 'three/tsl';
import { terrainHeight } from '../shared/terrain.js';
import { createHeightTexture, createLookUp } from './city-light.js';

// The light in the streets: how much of the sky each place sees, the sunlight that the buildings and the ground around it
// reflect and, at night, the light of the shops and windows. A compute shader traces rays through the height map of the buildings (city-light.js) from the
// cells of a volume around the camera, a slab of it a frame, and only while the camera or the sun moves. The volume wraps
// around, so what stays in reach stays where it is. The lighting takes two samples of it, three at night.

const CELL = 8; // m, across
const SIZE = 128; // cells across
const LEVELS = 16; // up to TOP, closer together near the ground
const TOP = 400; // m
const SLABS = 32;
const RAYS = 48;
const STEPS = 14;
const FIRST_STEP = 5; // m, each next one is longer
const STEP_GROWTH = 1.35;

const ALBEDO = [0.36, 0.32, 0.28]; // of the city: masonry, asphalt & glass
// Of the sky's light: what arrives where no sky is seen, by way of the walls and the ground
const REFLECTED_SKY = 0.16;
// What a wall of lit shop windows sends out, and of that: what the storeys above them do, and what the street reflects of
// the shops and of its lamps
const SHOP_LIGHT = [1.5, 1.08, 0.66];
const SHOP_TOP = 4.5, SHOP_REACH = 8; // m
const WINDOWS = 0.18, STREET = 0.35, LAMPS = 0.12;

/** Where the shops are that stay lit (`lights`: x, z of each), on the grid of the height map */
function createShopTexture(map, lights) {
  const data = new Uint8Array(map.width * map.depth);
  const reach = Math.ceil(SHOP_REACH / map.cell);
  for (let n = 0; n < lights.length; n += 2) {
    const x = (lights[n] - map.minX) / map.cell - 0.5, z = (lights[n + 1] - map.minZ) / map.cell - 0.5;
    for (let j = Math.round(z) - reach; j <= Math.round(z) + reach; j++) for (let i = Math.round(x) - reach; i <= Math.round(x) + reach; i++) {
      if (i < 0 || j < 0 || i >= map.width || j >= map.depth) continue;
      const light = 255 * Math.max(0, 1 - (Math.hypot(i - x, j - z) * map.cell / SHOP_REACH) ** 2);
      data[j * map.width + i] = Math.max(data[j * map.width + i], light);
    }
  }
  const shops = new THREE.DataTexture(data, map.width, map.depth, THREE.RedFormat);
  shops.needsUpdate = true;
  return shops;
}

const levelAt = (y) => y.div(TOP).clamp(0, 1).sqrt().mul(LEVELS);

/**
 * `distantVisibility`: a node for the share of the sky seen beyond the traced volume, per city.
 * `map` and `shade`: the height map, and the texture of the heights up to which each of its cells is in the shade.
 * `shopLights`: x, z of the shops that are lit at night.
 * Returns the share of the ambient light that arrives (`visibility`), the irradiance of the reflected sunlight and of the shops
 * (`bounce`) and update(), which traces.
 */
function createStreetLight(map, shade, distantVisibility, shopLights = []) {
  const heights = createHeightTexture(map);
  const shops = createShopTexture(map, shopLights);
  // Mean (w) and direction (xyz), of the sky in the lowest third, of the reflected sunlight above it and of the shops' light on top
  const volume = new THREE.Storage3DTexture(SIZE, LEVELS * 3, SIZE);
  volume.type = THREE.HalfFloatType;
  volume.format = THREE.RGBAFormat;
  volume.wrapS = volume.wrapR = THREE.RepeatWrapping;
  volume.generateMipmaps = false;

  const center = uniform(new THREE.Vector2()); // the camera's cell
  const slab = uniform(0);
  const sun = uniform(new THREE.Vector3(0, 1, 0));
  const sunlight = uniform(new THREE.Color(0)).setGroup(renderGroup);
  const night = uniform(0).setGroup(renderGroup);
  const middle = uniform(new THREE.Vector2()).setGroup(renderGroup); // the camera's, m

  const lookUp = createLookUp(map);
  const trace = Fn(() => {
    const index = int(instanceIndex).toConst();
    const i = index.mod(SIZE).toConst(), j = index.div(SIZE).mod(LEVELS).toConst();
    const k = index.div(SIZE * LEVELS).add(int(slab).mul(SIZE / SLABS)).toConst();
    // The cell nearest to the camera of those that share this place in the volume
    const place = vec2(float(i), float(k)).toConst();
    const offset = place.sub(center).add(SIZE / 2).toConst();
    const cell = center.add(offset.sub(offset.div(SIZE).floor().mul(SIZE))).sub(SIZE / 2);
    const y = float(j).add(0.5).div(LEVELS).pow2().mul(TOP).toConst();
    const from = cell.add(0.5).mul(CELL).toVar();
    // Cells in a building take the light beside it, which the filtering mixes into that of its walls
    If(lookUp(heights, from).greaterThan(y), () => {
      const open = from.toVar();
      const found = float(0).toVar();
      for (const distance of [CELL * 0.6, CELL * 1.2]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const beside = from.add(vec2(x, z).mul(distance)).toConst();
        If(found.equal(0).and(lookUp(heights, beside).lessThanEqual(y)), () => {
          open.assign(beside);
          found.assign(1);
        });
      }
      from.assign(open);
    });
    const origin = vec3(from.x, y, from.y).toConst();

    const sky = vec4(0).toVar(), bounce = vec4(0).toVar(), glow = vec4(0).toVar();
    Loop(RAYS, ({ i: ray }) => {
      // Evenly over the sphere
      const up = float(ray).add(0.5).mul(2 / RAYS).oneMinus().toConst();
      const angle = float(ray).mul(2.399963).toConst();
      const across = up.pow2().oneMinus().sqrt();
      const direction = vec3(angle.cos().mul(across), up, angle.sin().mul(across)).toConst();
      const weight = vec4(direction.mul(0.5), 0.25).mul(4 * Math.PI / RAYS / Math.PI).toConst();
      const distance = float(FIRST_STEP).toVar(), last = float(0).toVar();
      const light = float(-1).toVar(); // that of what the ray hits, or none
      const lamp = float(0).toVar(); // what it sends out itself at night
      Loop(STEPS, () => {
        const p = origin.add(direction.mul(distance)).toConst();
        If(p.y.lessThan(0), () => {
          const ground = origin.add(direction.mul(origin.y.div(direction.y.negate()))).toConst();
          light.assign(smoothstep(3, 0, lookUp(shade, ground.xz)).mul(sun.y));
          lamp.assign(lookUp(shops, ground.xz).mul(STREET).add(LAMPS));
          Break();
        });
        const height = lookUp(heights, p.xz).toConst();
        If(height.greaterThan(p.y), () => {
          // On a roof that it comes down on, or else on a wall that is taken to face it
          const before = origin.add(direction.mul(last)).toConst();
          const facing = before.y.greaterThan(height).select(sun.y, max(sun.xz.dot(direction.xz.normalize().negate()), 0));
          const at = before.y.greaterThan(height).select(height, p.y);
          const dark = lookUp(shade, before.xz).toConst();
          light.assign(smoothstep(dark.sub(2), dark.add(2), at.add(2)).mul(facing));
          If(before.y.lessThanEqual(height), () => {
            const shop = max(lookUp(shops, p.xz), lookUp(shops, before.xz)).mul(smoothstep(SHOP_TOP + 1, SHOP_TOP - 0.5, p.y));
            lamp.assign(max(shop, WINDOWS));
          });
          Break();
        });
        If(p.y.greaterThan(TOP * 1.4), () => { Break(); });
        last.assign(distance);
        distance.mulAssign(STEP_GROWTH);
      });
      If(light.greaterThanEqual(0), () => {
        bounce.addAssign(weight.mul(light));
        glow.addAssign(weight.mul(lamp));
      }).ElseIf(up.greaterThan(0), () => {
        sky.addAssign(weight);
      }).Else(() => {
        bounce.addAssign(weight.mul(sun.y)); // far away, on the ground
        glow.addAssign(weight.mul(LAMPS));
      });
    });
    textureStore(volume, uvec3(i, j, k), sky).toWriteOnly();
    textureStore(volume, uvec3(i, j.add(LEVELS), k), bounce).toWriteOnly();
    textureStore(volume, uvec3(i, j.add(LEVELS * 2), k), glow).toWriteOnly();
  })().compute(SIZE * LEVELS * SIZE / SLABS);

  const sampleVolume = (third) => {
    const at = positionWorld.add(normalWorld.mul(CELL * 0.6)).toConst();
    const level = levelAt(max(at.y.sub(terrainHeight(at.xz)), 0)).clamp(0.5, LEVELS - 0.5).add(third * LEVELS);
    const uvw = vec3(at.x.div(CELL * SIZE), level.div(LEVELS * 3), at.z.div(CELL * SIZE));
    return max(texture3D(volume, uvw).level(0).dot(vec4(normalWorld, 1)), 0);
  };
  const away = positionWorld.xz.sub(middle).abs();
  const inReach = smoothstep(CELL * SIZE * 0.47, CELL * SIZE * 0.4, max(away.x, away.y));

  const visibility = Fn(() => {
    // Of the light that the same surface would get in the open, which the environment and the hemisphere light hold
    const open = normalWorld.y.mul(0.5).add(0.5);
    const seen = sampleVolume(0).add(0.06).div(open.add(0.06)).clamp();
    return mix(distantVisibility(), mix(float(REFLECTED_SKY), float(1), seen), inReach);
  })();
  const bounce = Fn(() => {
    const light = sunlight.mul(vec3(...ALBEDO)).mul(sampleVolume(1)).toVar();
    If(night.greaterThan(0), () => { light.addAssign(vec3(...SHOP_LIGHT).mul(night).mul(sampleVolume(2))); });
    return light.mul(inReach);
  })();

  let pending = 0, next = 0, version = -1, traced = false;
  const cellNow = new THREE.Vector2(), sunNow = new THREE.Vector3();

  /** `glow`: the level of the city's own lights */
  function update(renderer, camera, light, glow) {
    night.value = THREE.MathUtils.smoothstep(glow, 0.5, 1.4);
    middle.value.set(camera.x, camera.z);
    sunlight.value.copy(light.color).multiplyScalar(light.intensity);
    cellNow.set(Math.floor(camera.x / CELL), Math.floor(camera.z / CELL));
    sunNow.copy(light.position).normalize();
    const jump = !traced || cellNow.distanceTo(center.value) > SIZE / 8;
    // The shade is ready before the sun is where it is going, as the time of day changes
    const moved = sunNow.distanceToSquared(sun.value) > 1e-6;
    if (shade.version !== version || moved || !cellNow.equals(center.value) || !traced) {
      version = shade.version;
      center.value.copy(cellNow);
      sun.value.copy(sunNow);
      pending = SLABS;
      traced = true;
    }
    // All of it at once after a jump across the city
    for (let count = jump ? SLABS : Math.min(pending, 1); count > 0; count--, pending--) {
      slab.value = next;
      next = (next + 1) % SLABS;
      renderer.compute(trace);
    }
  }

  return { heights, visibility, bounce, update };
}

export { createStreetLight };
