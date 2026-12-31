import * as THREE from 'three/webgpu';
import { abs, color, float, floor, fract, fwidth, hash, max, mix, smoothstep, step, uv } from 'three/tsl';
import { cityUniforms } from '../../engine/city/tsl-materials.js';
import { mesh } from './modelling.js';

// Skyscrapers of a shape of their own: plans at rising heights, joined by a wall of windows

/**
 * A wall of windows on what prism() builds: `glass` and `frame` colours, a window's `width` and a storey's `height` (m),
 * how much of either is frame (`mullion`, `slab`), and the share of windows `lit` at night. `crown`: { from, glow }, a top floodlit
 * from some height on (m).
 */
export function towerSkin({ glass, frame, width = 1.6, height = 4, mullion = 0.12, slab = 0.22, lit = 0.42, warmth = 0xffdfb0, roughness = 0.16, metalness = 0.55, crown = null, seed = 1 }) {
  const material = new THREE.MeshStandardNodeMaterial();
  const at = uv(), u = at.x.div(width), v = at.y.div(height);
  const bar = (x, share) => { // antialiased, and only its mean from afar
    const w = fwidth(x).max(1e-4), edge = abs(fract(x).sub(0.5)).mul(2), line = smoothstep(float(1 - share).sub(w), float(1 - share).add(w), edge);
    return mix(line, float(share), smoothstep(0.35, 0.9, w));
  };
  const framed = max(bar(u, mullion), bar(v, slab)).toVar();
  const pane = hash(floor(u).add(floor(v).mul(157)).add(seed * 31)), room = hash(floor(u.div(3)).add(floor(v).mul(61)).add(seed * 17));
  material.colorNode = mix(color(glass).mul(pane.mul(0.3).add(0.85)), color(frame), framed);
  material.roughnessNode = mix(float(roughness), float(0.6), framed);
  material.metalnessNode = mix(float(metalness), float(0.1), framed);
  const night = smoothstep(0.4, 1.2, cityUniforms.uInteriorGlow);
  const blur = smoothstep(0.5, 1.4, max(fwidth(u), fwidth(v)));
  let light = color(warmth).mul(mix(step(1 - lit, room.mul(0.7).add(pane.mul(0.3))).mul(pane.mul(0.6).add(0.5)), float(lit * 0.7), blur)).mul(framed.oneMinus()).mul(night).mul(0.8);
  if (crown) light = light.add(color(crown.glow).mul(smoothstep(crown.from, crown.from + 12, at.y)).mul(night).mul(crown.strength ?? 0.7));
  material.emissiveNode = light;
  return material;
}

/** `sections`: [[height, [[x, z], ...]], ...] from the ground up, all with as many corners, anticlockwise from above; closed at the top */
export function prism(parent, material, sections, { x = 0, z = 0, roof = null, smooth = false } = {}) {
  const position = [], normal = [], tex = [], n = sections[0][1].length;
  const widest = sections.reduce((a, b) => (perimeter(b[1]) > perimeter(a[1]) ? b : a))[1], along = [0];
  for (let i = 0; i < n; i++) along.push(along[i] + distance(widest[i], widest[(i + 1) % n]));
  const facing = (a, b, c) => {
    const p = new THREE.Vector3().subVectors(b, a), q = new THREE.Vector3().subVectors(c, a);
    return p.cross(q).normalize();
  };
  const rows = sections.map(([y, pts]) => pts.map(([px, pz]) => new THREE.Vector3(px, y, pz)));
  // Turned the way that faces out
  const turn = signedArea(sections[0][1]) > 0 ? 1 : -1;
  const round = smooth && rows.map((row) => row.map((p) => new THREE.Vector3(p.x, 0, p.z).normalize()));
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, quad = [[k, i], [k, j], [k + 1, j], [k + 1, i]];
    if (turn > 0) quad.reverse();
    for (const three of [[0, 1, 2], [0, 2, 3]]) {
      const [a, b, c] = three.map((q) => rows[quad[q][0]][quad[q][1]]);
      const flat = facing(a, b, c);
      if (flat.lengthSq() < 0.5) continue;
      for (const q of three) {
        const [row, corner] = quad[q], p = rows[row][corner], m = smooth ? round[row][corner] : flat;
        position.push(p.x, p.y, p.z);
        normal.push(m.x, m.y, m.z);
        tex.push(corner === j && j === 0 ? along[n] : along[corner], p.y);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  mesh(parent, geometry, material, x, 0, z);
  const [top, plan] = sections[sections.length - 1];
  if (roof) mesh(parent, new THREE.ShapeGeometry(new THREE.Shape(plan.map(([px, pz]) => new THREE.Vector2(px, -pz)))).rotateX(-Math.PI / 2), roof, x, top, z);
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const perimeter = (pts) => pts.reduce((sum, p, i) => sum + distance(p, pts[(i + 1) % pts.length]), 0);
const signedArea = (pts) => pts.reduce((sum, [x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; return sum + x * v - u * z; }, 0) / 2;

/** A rectangle, `w` and `d` across */
export const rectangle = (w, d, x = 0, z = 0) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
/** A rectangle with its corners cut off by `c` */
export const chamfered = (w, d, c) => [[-w / 2 + c, -d / 2], [w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c], [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c]];
/** `n` points at `radius(angle)` round the middle */
export const round = (n, radius) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = typeof radius === 'function' ? radius(a) : radius; return [Math.cos(a) * r, Math.sin(a) * r]; });

