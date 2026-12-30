import * as THREE from 'three/webgpu';

// Street railways: two tracks down the middle of the streets they run along. `lines`: [{ street, from, to ([latitude,
// longitude]) }], the stretch of a named street between two places

const TRACK = 1.8; // m, a track's middle from the street's
const HEIGHT = 0.012; // over the asphalt, as the road paint

/** `car`: what runs on them (engine/city/cable-car.js), `gauge` the width between the rails (m), `slot`: whether a cable
 * runs under them. Returns { car, segments: [{ a, b }], along(x, z, dx, dz): whether a street here, running that way, has tracks } */
export function findTracks({ links, project }, { car, gauge, slot, lines }) {
  const segments = [];
  for (const { street, from, to } of lines) {
    const p = project(...from), q = project(...to), pad = 25;
    const inside = ({ x, z }) => x > Math.min(p.x, q.x) - pad && x < Math.max(p.x, q.x) + pad && z > Math.min(p.z, q.z) - pad && z < Math.max(p.z, q.z) + pad;
    for (const l of links) {
      if (l.name !== street || l.level !== 0) continue;
      for (let i = 0; i + 1 < l.pts.length; i++) if (inside(l.pts[i]) && inside(l.pts[i + 1])) segments.push({ a: l.pts[i], b: l.pts[i + 1] });
    }
  }
  return {
    car, gauge, slot, segments,
    along: (x, z, dx, dz) => segments.some(({ a, b }) => {
      const ux = b.x - a.x, uz = b.z - a.z, length = Math.hypot(ux, uz) || 1;
      const s = ((x - a.x) * ux + (z - a.z) * uz) / length, off = ((x - a.x) * uz - (z - a.z) * ux) / length;
      return s > -4 && s < length + 4 && Math.abs(off) < 5 && Math.abs((dx * ux + dz * uz) / length) > 0.95;
    })
  };
}

/** Rails and the slot over the cable */
export function buildTracks(scene, { segments, gauge, slot }) {
  const group = new THREE.Group();
  group.name = 'Tracks';
  const cells = new Map();
  const strip = (a, b, off, width) => {
    const length = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
    const key = `${Math.floor(a.x / 400)},${Math.floor(a.z / 400)}`;
    if (!cells.has(key)) cells.set(key, []);
    const at = (p, o, along) => [p.x + uz * o + ux * along, HEIGHT, p.z - ux * o + uz * along];
    const [i, j, k, l] = [at(a, off - width / 2, -0.2), at(a, off + width / 2, -0.2), at(b, off + width / 2, 0.2), at(b, off - width / 2, 0.2)];
    cells.get(key).push(...i, ...k, ...j, ...i, ...l, ...k);
  };
  for (const { a, b } of segments) {
    if (Math.hypot(b.x - a.x, b.z - a.z) < 0.5) continue;
    for (const track of [-TRACK, TRACK]) for (const [off, width] of [[-gauge / 2, 0.09], [gauge / 2, 0.09], ...(slot ? [[0, 0.05]] : [])]) strip(a, b, track + off, width);
  }
  const steel = new THREE.MeshStandardNodeMaterial({ color: 0x7d8286, roughness: 0.34, metalness: 0.75 });
  steel.userData.snow = 0;
  for (const position of cells.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    const normal = new Float32Array(position.length);
    for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (position.length && facesDown(position)) flip(position, geometry);
    const mesh = new THREE.Mesh(geometry, steel);
    mesh.receiveShadow = true;
    mesh.userData.cullDistance = 420;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}

const facesDown = (p) => (p[5] - p[2]) * (p[6] - p[0]) - (p[3] - p[0]) * (p[8] - p[2]) < 0;
function flip(position, geometry) {
  const { array } = geometry.attributes.position;
  for (let i = 0; i < array.length; i += 9) for (let k = 0; k < 3; k++) [array[i + 3 + k], array[i + 6 + k]] = [array[i + 6 + k], array[i + 3 + k]];
}
