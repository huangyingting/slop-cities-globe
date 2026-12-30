import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundAt } from '../../engine/shared/terrain.js';
import { hashPos } from '../../engine/shared/random.js';

// Concrete utility poles along one side of the narrow streets of some neighbourhoods, with their crossarms and
// transformers, and the wires sagging between them

const HEIGHT = 10.4, SPACING = 29; // m
const LINES = [[-0.75, 9.9], [0, 9.9], [0.75, 9.9], [0.25, 7.3], [0.32, 6.7], [0.2, 6.3]]; // across, up (m)
const SAG = 0.55, PARTS = 5, THICK = 0.035;

function poleGeometry() {
  const parts = [];
  const add = (g, hex) => {
    const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), n = flat.attributes.position.count;
    flat.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    flat.deleteAttribute('uv');
    parts.push(flat);
  };
  add(new THREE.CylinderGeometry(0.11, 0.17, HEIGHT, 9).translate(0, HEIGHT / 2, 0), 0x9b9a94);
  add(new THREE.CylinderGeometry(0.178, 0.178, 1.1, 9).translate(0, 1.6, 0), 0xd8b43a);
  add(new THREE.BoxGeometry(0.08, 0.08, 1.9).translate(0, 9.75, 0), 0x7d8284);
  add(new THREE.BoxGeometry(0.07, 0.07, 0.9).translate(0, 7.15, 0.2), 0x7d8284);
  for (const z of [-0.75, 0, 0.75]) add(new THREE.CylinderGeometry(0.05, 0.07, 0.16, 7).translate(0, 9.87, z), 0xe9e8e2);
  add(new THREE.CylinderGeometry(0.27, 0.27, 0.85, 12).translate(0, 8.5, -0.42), 0xb4b7b6);
  add(new THREE.BoxGeometry(0.24, 0.42, 0.3).translate(0, 6.9, 0.42), 0xc9cac5);
  return mergeGeometries(parts);
}

/** `styles`: the neighbourhoods that have them. `onCurb`, `clearOf` & `stand` are street.js's */
export function buildWires(group, streets, blockAt, { styles, widest = 9 }, { onCurb, clearOf, stand }) {
  const poles = [], cells = new Map();
  const wire = (a, b, side) => {
    const key = `${Math.floor(a.x / 250)},${Math.floor(a.z / 250)}`;
    if (!cells.has(key)) cells.set(key, []);
    const out = cells.get(key), length = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length;
    for (const [across, up] of LINES) {
      const at = (t) => [
        a.x + (b.x - a.x) * t + nx * across * side, a.y + (b.y - a.y) * t + up - SAG * 4 * t * (1 - t), a.z + (b.z - a.z) * t + nz * across * side
      ];
      for (let k = 0; k < PARTS; k++) { // a ribbon on edge
        const [p, q] = [at(k / PARTS), at((k + 1) / PARTS)], [r, s] = [[p[0], p[1] + THICK, p[2]], [q[0], q[1] + THICK, q[2]]];
        out.push(...p, ...q, ...s, ...p, ...s, ...r);
      }
    }
  };
  for (const l of streets) {
    if (l.highway || l.w > widest || l.pts.length < 2) continue;
    const middle = l.pts[l.pts.length >> 1], side = hashPos(middle.x, 1.7, middle.z) < 0.5 ? -1 : 1;
    let due = 5, travelled = 0, last = null;
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const a = l.pts[i], b = l.pts[i + 1], length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 0.1) continue;
      const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
      for (; due <= travelled + length; due += SPACING) {
        const s = due - travelled, o = side * (l.w / 2 + 0.45), x = a.x + ux * s - uz * o, z = a.z + uz * s + ux * o;
        const block = blockAt(x, z);
        if (!block || !styles.includes(block.style) || !onCurb(x, z, 0.2) || !clearOf(x, z, 1.4)) { last = null; continue; }
        stand(x, z, 0.2, HEIGHT);
        const pole = { x, y: groundAt(x, z) + 0.2, z };
        poles.push({ ...pole, yaw: Math.atan2(-uz, ux) });
        if (last && Math.hypot(last.x - x, last.z - z) > 8) wire(last, pole, 1);
        last = pole;
      }
      travelled += length;
    }
  }
  if (!poles.length) return;
  const mesh = new THREE.InstancedMesh(poleGeometry(), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8 }), poles.length);
  const m = new THREE.Matrix4();
  poles.forEach((p, i) => mesh.setMatrixAt(i, m.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)));
  mesh.name = 'UtilityPoles';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  mesh.userData.cullDistance = 420;
  group.add(mesh);
  const cable = new THREE.MeshStandardNodeMaterial({ color: 0x16181a, roughness: 0.8, side: THREE.DoubleSide });
  for (const points of cells.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    const lines = new THREE.Mesh(geometry, cable);
    lines.name = 'Wires';
    lines.userData.cullDistance = 190;
    group.add(lines);
  }
}
