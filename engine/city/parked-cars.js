import * as THREE from 'three/webgpu';
import { BODY_SPECS, buildCarGeometry, buildCarProxyGeometry, createLoftedCarMaterial, carStyleCode, withCarSeed } from './cars.js';
import { CITY } from './active-city.js';
import { flagRange } from '../shared/batching.js';
import { drapeInstances } from '../shared/terrain.js';

// Cars parked along the curb: fully modelled near the player, coarse further out

const MIX = ['sedan', 'suv', 'sedan', 'minivan', 'suv', 'sedan', 'pickup', 'van'];
const PAINTS = [0xeceef0, 0x14171c, 0x8d9298, 0x4a4f56, 0xc4c8cc, 0x223a63, 0x7a1f22, 0x2f4a3b, 0x5d6b7a, 0xb8a88c];
const NEAR = { range: 75, count: 40 }, FAR = { range: 420, count: 260 }; // a kind
const RESTREAM = 12; // m the player moves before the cars are sorted again

/** `spots`: [{ x, z, heading }]; returns { colliders, update(position) } */
function createParkedCars(group, spots) {
  const mix = CITY.vehicles.pickups ? MIX : MIX.filter((k) => k !== 'pickup');
  const kinds = [...new Set(mix)];
  const meshes = Object.fromEntries(kinds.map((kind) => {
    const spec = BODY_SPECS[kind];
    const material = createLoftedCarMaterial(spec);
    return [kind, [[buildCarGeometry(spec), NEAR.count], [buildCarProxyGeometry(spec), FAR.count]].map(([geometry, count], far) => {
      geometry.setAttribute('paintColor', new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
      geometry.setAttribute('carState', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4));
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.name = `ParkedCars_${kind}_${far ? 'far' : 'near'}`;
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = !far;
      mesh.receiveShadow = true;
      group.add(mesh);
      return drapeInstances(mesh);
    })];
  }));

  const cars = spots.map((s, i) => {
    const kind = mix[(i * 7 + (i >> 3)) % mix.length];
    const paint = new THREE.Color(kind === 'van' ? 0xeceef0 : PAINTS[(i * 13 + (i >> 2)) % PAINTS.length]);
    const spec = BODY_SPECS[kind];
    return {
      ...s, kind, paint, style: withCarSeed(carStyleCode({ livery: 0, metallic: i % 3 ? 1 : 0, trim: i % 3, wheel: i % 4 }), i * 97 + 13),
      halfL: (spec.zFront - spec.zRear) / 2
    };
  });
  const colliders = cars.map(({ x, z, heading, halfL }) => {
    const sn = Math.sin(heading), cs = Math.cos(heading), hx = 0.92, hz = halfL;
    const ex = Math.abs(cs) * hx + Math.abs(sn) * hz, ez = Math.abs(sn) * hx + Math.abs(cs) * hz;
    return { minX: x - ex, maxX: x + ex, minZ: z - ez, maxZ: z + ez, minY: 0, maxY: 1.5, obb: { cx: x, cz: z, hx, hz, cs, sn } };
  });

  const matrix = new THREE.Matrix4();
  let lastX = Infinity, lastZ = Infinity;
  return {
    colliders,
    update({ x, z }) {
      if (Math.hypot(x - lastX, z - lastZ) < RESTREAM) return;
      lastX = x;
      lastZ = z;
      const near = cars.map((car) => ({ car, distance: Math.hypot(car.x - x, car.z - z) }))
        .filter((c) => c.distance < FAR.range).sort((a, b) => a.distance - b.distance);
      const counts = Object.fromEntries(kinds.map((k) => [k, [0, 0]]));
      for (const { car, distance } of near) {
        const count = counts[car.kind];
        const lod = distance < NEAR.range && count[0] < NEAR.count ? 0 : 1;
        const mesh = meshes[car.kind][lod], i = count[lod];
        if (i >= mesh.instanceMatrix.count) continue;
        count[lod]++;
        mesh.setMatrixAt(i, matrix.makeRotationY(car.heading).setPosition(car.x, 0, car.z));
        mesh.geometry.attributes.paintColor.setXYZ(i, car.paint.r, car.paint.g, car.paint.b);
        mesh.geometry.attributes.carState.setXYZW(i, 0, 0, 0, car.style);
      }
      for (const kind of kinds) {
        meshes[kind].forEach((mesh, lod) => {
          mesh.count = counts[kind][lod];
          for (const attribute of [mesh.instanceMatrix, mesh.geometry.attributes.paintColor, mesh.geometry.attributes.carState]) flagRange(attribute, mesh.count);
        });
      }
    }
  };
}

export { createParkedCars };
