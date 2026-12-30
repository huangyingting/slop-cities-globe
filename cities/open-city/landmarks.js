import * as THREE from 'three/webgpu';
import { positionWorld, color, sin, smoothstep } from 'three/tsl';
import { cityUniforms, noise2D } from '../../engine/city/tsl-materials.js';
import { batchStatic } from './modelling.js';

/** A plain surface with the unevenness of its material; `floodlit`: how brightly it is lit at night, in `glow`'s colour */
export function surface(tint, metalness = 0, { roughness = 0.72, grain = 0.16, planks = false, floodlit = 0, glow = 0xfff0da } = {}) {
  const material = new THREE.MeshStandardNodeMaterial({ metalness, roughness });
  const p = positionWorld;
  let tone = noise2D(p.xz.add(p.y).mul(0.9)).mul(grain).add(1 - grain / 2);
  if (planks) tone = tone.mul(sin(p.x.mul(18)).mul(0.08).add(0.92));
  material.colorNode = color(tint).mul(tone);
  if (floodlit) material.emissiveNode = color(glow).mul(smoothstep(0.6, 1.3, cityUniforms.uInteriorGlow)).mul(floodlit);
  return material;
}

/**
 * Landmarks at their mapped places (tools/city/cities/<city>.mjs leaves out what stands there). `sites`: [build(group,
 * palette, animations), latitude, longitude, turn (or (config, x, z) => turn), colliders: [x, z, half width, half depth,
 * height, underside] in the model's frame]
 */
export function placeLandmarks(scene, config, sites, palette) {
  const group = new THREE.Group();
  group.name = 'Landmarks';
  const animations = [], colliders = [], footprints = [];
  for (const [build, lat, lon, turning, boxes] of sites) {
    const { x, z } = config.project(lat, lon);
    const turn = typeof turning === 'function' ? turning(config, x, z) : turning;
    const model = new THREE.Group();
    build(model, palette, animations);
    model.position.set(x, 0.2, z);
    model.rotation.y = turn;
    group.add(model);
    batchStatic(model);
    const cs = Math.cos(turn), sn = Math.sin(turn);
    for (const [bx, bz, hx, hz, maxY, minY = 0] of boxes) {
      const cx = x + bx * cs + bz * sn, cz = z - bx * sn + bz * cs;
      const ex = Math.abs(cs) * hx + Math.abs(sn) * hz, ez = Math.abs(sn) * hx + Math.abs(cs) * hz;
      colliders.push({ minX: cx - ex, maxX: cx + ex, minZ: cz - ez, maxZ: cz + ez, minY, maxY, obb: { cx, cz, hx, hz, cs, sn } });
      if (minY) continue;
      footprints.push({ h: maxY, pts: [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => ({ x: cx + u * cs + v * sn, z: cz - u * sn + v * cs })) });
    }
  }
  scene.add(group);
  return { colliders, footprints, update: (elapsed) => animations.forEach((move) => move(elapsed)) };
}

/** A turn that points a model's +z at another place */
export const facing = (lat, lon) => (config, x, z) => {
  const to = config.project(lat, lon);
  return Math.atan2(to.x - x, to.z - z);
};
/** A turn that lays a model's z axis along the street that runs through it */
export const alongStreet = (config, x, z) => {
  const [ux, uz] = config.streetDirection(x, z) ?? [0, 1];
  return Math.atan2(ux, uz);
};
