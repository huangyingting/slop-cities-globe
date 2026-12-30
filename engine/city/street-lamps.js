import * as THREE from 'three/webgpu';
import { cityUniforms } from './tsl-materials.js';
import { groundAt } from '../shared/terrain.js';

// The light of the street lamps nearest to and ahead of the camera, from two pools of real lights

const POOLS = { spot: 36, point: 48 };
const RANGE = 112; // m
const CELL = 128;

/** `sites`: { x, y, z } lamps; a spot also has { tx, tz }, where it points, and a point { color, intensity, reach } */
function createStreetLamps(scene, { spots, points }) {
  const lights = new THREE.Group();
  lights.name = 'StreetClusteredLights';
  scene.add(lights);
  const park = (light) => {
    light.intensity = 0;
    light.position.set(0, -1000, 0);
  };
  const spotPool = Array.from({ length: POOLS.spot }, () => {
    const spot = new THREE.SpotLight(0xffe8c2, 0, 25, 0.96, 0.82, 1.25);
    lights.add(spot, spot.target);
    return spot;
  });
  const pointPool = Array.from({ length: POOLS.point }, () => {
    const point = new THREE.PointLight(0xffe4b4, 0, 12, 1.35);
    lights.add(point);
    return point;
  });
  [...spotPool, ...pointPool].forEach(park);

  const index = (sites) => {
    const cells = new Map();
    for (const s of sites) {
      const key = `${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(s);
    }
    return cells;
  };
  const spotCells = index(spots), pointCells = index(points);
  const nearest = [];

  // The lamps in range by distance, those behind the camera last; they fade out towards the first left without a light
  function light(cells, pool, camera, apply) {
    const { x, y, z } = camera.position;
    const ground = groundAt(x, z), e = camera.matrixWorld.elements;
    nearest.length = 0;
    for (let ix = Math.floor((x - RANGE) / CELL); ix <= Math.floor((x + RANGE) / CELL); ix++) {
      for (let iz = Math.floor((z - RANGE) / CELL); iz <= Math.floor((z + RANGE) / CELL); iz++) {
        for (const site of cells.get(`${ix},${iz}`) ?? []) {
          const dx = site.x - x, dz = site.z - z;
          const distance = Math.hypot(dx, y - ground, dz) + Math.max(0, 6 + dx * e[8] + dz * e[10]) * 2.8;
          if (distance < RANGE) nearest.push({ site, distance });
        }
      }
    }
    nearest.sort((a, b) => a.distance - b.distance);
    const cutoff = nearest[pool.length]?.distance ?? RANGE;
    pool.forEach((l, i) => {
      if (i < nearest.length) apply(l, nearest[i].site, 1 - THREE.MathUtils.smoothstep(nearest[i].distance, cutoff * 0.62, cutoff));
      else park(l);
    });
  }

  let off = true;
  return {
    update(camera) {
      const level = Math.min(1.25, Math.max(0, (cityUniforms.uInteriorGlow.value - 0.36) * 1.15));
      if (level < 0.001) {
        if (!off) [...spotPool, ...pointPool].forEach(park);
        off = true;
        return;
      }
      off = false;
      light(spotCells, spotPool, camera, (spot, s, fade) => {
        spot.position.set(s.x, s.y, s.z);
        spot.target.position.set(s.tx, groundAt(s.tx, s.tz), s.tz);
        spot.target.updateMatrixWorld();
        spot.intensity = 88 * level * fade;
      });
      light(pointCells, pointPool, camera, (point, s, fade) => {
        point.position.set(s.x, s.y, s.z);
        point.color.setHex(s.color);
        point.distance = s.reach;
        point.intensity = s.intensity * level * fade;
      });
    }
  };
}

export { createStreetLamps };
