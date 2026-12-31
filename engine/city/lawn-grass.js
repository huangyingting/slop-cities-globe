import * as THREE from 'three/webgpu';
import { groundAt } from '../shared/terrain.js';
import { pointInPolygon, polygonBounds } from '../shared/polygon.js';
import { prand } from '../shared/random.js';
import { createLawnBladeMaterial, LAWN_BLADES_REACH } from './tsl-materials.js';

// Blades of grass standing on the lawns around the camera: one draw of as many tufts as fit within reach. The tufts belong to
// the squares of a grid over the city. When the camera moves on, those left behind are planted anew ahead.

const CELL = 0.16; // m
const ACROSS = Math.ceil((LAWN_BLADES_REACH * 2) / CELL);
const HIGHEST = 9; // m over the ground: from further up nobody sees them
const BUCKET = 40; // m
const BLADES = 11;

/** One tuft: blades of two pieces each. aBlade: how far up it (0..1), and a number of its own */
function tuftGeometry() {
  const position = [], blade = [], index = [];
  for (let i = 0; i < BLADES; i++) {
    const turn = prand(i * 3 + 1) * Math.PI * 2, r = Math.sqrt(prand(i * 3 + 2)) * CELL * 0.75, own = prand(i * 3 + 3);
    const x = Math.cos(i * 2.4) * r, z = Math.sin(i * 2.4) * r, tall = 0.026 + own * 0.026, wide = 0.0017 + own * 0.0013, lean = 0.008 + prand(i + 70) * 0.03;
    const first = position.length / 3;
    for (const [t, w] of [[0, 1], [0.55, 0.85], [1, 0]]) {
      const cx = x + Math.cos(turn) * lean * t * t, cz = z + Math.sin(turn) * lean * t * t;
      for (const side of w ? [-1, 1] : [0]) {
        position.push(cx - Math.sin(turn) * wide * w * side, tall * t, cz + Math.cos(turn) * wide * w * side);
        blade.push(t, own);
      }
    }
    index.push(first, first + 1, first + 3, first, first + 3, first + 2, first + 2, first + 3, first + 4);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('aBlade', new THREE.Float32BufferAttribute(blade, 2));
  geometry.setIndex(index);
  return geometry;
}

/** `lawns`: [{ ring, y }], y over the ground. Returns { update( eye, wanted ) }. */
export function createLawnGrass(scene, lawns) {
  const buckets = new Map();
  for (const { ring, y } of lawns) {
    const b = polygonBounds(ring), lawn = { ring, y, ...b };
    for (let i = Math.floor(b.minX / BUCKET); i <= Math.floor(b.maxX / BUCKET); i++) for (let j = Math.floor(b.minZ / BUCKET); j <= Math.floor(b.maxZ / BUCKET); j++) {
      const key = `${i},${j}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(lawn);
    }
  }
  const lawnAt = (x, z) => buckets.get(`${Math.floor(x / BUCKET)},${Math.floor(z / BUCKET)}`)
    ?.find((l) => x > l.minX && x < l.maxX && z > l.minZ && z < l.maxZ && pointInPolygon(l.ring, x, z));

  const geometry = tuftGeometry();
  // The foot of each tuft and its own number, which is negative where none grows
  const places = new THREE.InstancedBufferAttribute(new Float32Array(ACROSS * ACROSS * 4).fill(-1), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aTuft', places);
  geometry.instanceCount = ACROSS * ACROSS;
  const mesh = new THREE.Mesh(geometry, createLawnBladeMaterial());
  mesh.name = 'LawnGrass';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  scene.add(mesh);

  const planted = new Int32Array(ACROSS * ACROSS * 2).fill(0x7fffffff); // the square that each tuft stands for
  let atX = null, atZ = null, growing = 0;
  const wrap = (i) => ((i % ACROSS) + ACROSS) % ACROSS;
  function plant(i, j) {
    const slot = wrap(j) * ACROSS + wrap(i);
    if (planted[slot * 2] === i && planted[slot * 2 + 1] === j) return;
    planted[slot * 2] = i;
    planted[slot * 2 + 1] = j;
    const own = prand(i * 7919 + j * 104729), x = (i + 0.2 + own * 0.6) * CELL, z = (j + 0.2 + prand(i * 31 + j * 6151) * 0.6) * CELL;
    const lawn = lawnAt(x, z);
    if (places.array[slot * 4 + 3] >= 0) growing--;
    if (lawn) growing++;
    places.array.set([x, lawn ? groundAt(x, z) + lawn.y : 0, z, lawn ? own : -1], slot * 4);
    places.needsUpdate = true;
  }

  return {
    update(eye, wanted) {
      if (!wanted || eye.y - groundAt(eye.x, eye.z) > HIGHEST) {
        mesh.visible = false;
        return;
      }
      const i0 = Math.round(eye.x / CELL), j0 = Math.round(eye.z / CELL);
      if (i0 !== atX || j0 !== atZ) {
        atX = i0;
        atZ = j0;
        const half = ACROSS >> 1;
        for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) plant(i0 - half + i, j0 - half + j);
      }
      mesh.visible = growing > 0;
    }
  };
}
