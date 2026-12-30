import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Street furniture as vertex-coloured geometry standing at the origin, its front towards the roadway (+z)

function painted(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(hex), colours = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) c.toArray(colours, i);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
  return g;
}
const box = (w, h, d, x, y, z, hex) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const tube = (r0, r1, h, x, y, z, hex, sides = 10) => painted(new THREE.CylinderGeometry(r0, r1, h, sides).translate(x, y, z), hex);

export const bench = ({ wood = 0x8a6646, metal = 0x33383c } = {}) => () => mergeGeometries([
  ...[-0.2, -0.05, 0.1].map((z) => box(1.7, 0.05, 0.12, 0, 0.45, z, wood)),
  ...[0.62, 0.8].map((y) => box(1.7, 0.13, 0.04, 0, y, -0.3, wood)),
  ...[-0.7, 0.7].flatMap((x) => [box(0.06, 0.45, 0.42, x, 0.22, -0.06, metal), box(0.06, 0.5, 0.05, x, 0.66, -0.33, metal)])
]);

export const bin = (hex, lid = 0x24282b) => () => mergeGeometries([
  tube(0.29, 0.26, 0.86, 0, 0.45, 0, hex, 14), tube(0.31, 0.31, 0.07, 0, 0.92, 0, lid, 14), box(0.3, 0.12, 0.03, 0, 0.78, 0.28, 0x111315)
]);

export const hydrant = (hex, caps) => () => mergeGeometries([
  tube(0.17, 0.2, 0.08, 0, 0.04, 0, hex), tube(0.12, 0.13, 0.6, 0, 0.36, 0, hex), painted(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.66, 0), caps),
  painted(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8).rotateZ(Math.PI / 2).translate(0, 0.5, 0), caps), painted(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 8).rotateX(Math.PI / 2).translate(0, 0.42, 0.14), caps)
]);

export const newsBoxes = () => mergeGeometries([[-0.5, 0x2c5f9e], [0, 0xb4342d], [0.5, 0xd6a32c]].flatMap(([x, hex]) => [
  box(0.42, 0.75, 0.4, x, 0.72, 0, hex), box(0.34, 0.3, 0.02, x, 0.86, 0.2, 0x1a1d20), box(0.3, 0.36, 0.28, x, 0.18, 0, 0x3a3f43)
]));

export const bikeRack = () => mergeGeometries([-0.8, 0, 0.8].map((x) =>
  painted(new THREE.TorusGeometry(0.34, 0.03, 8, 16, Math.PI).rotateY(Math.PI / 2).translate(x, 0.5, 0), 0x8f969b))
  .concat([-0.8, 0, 0.8].flatMap((x) => [-0.34, 0.34].map((z) => tube(0.03, 0.03, 0.5, x, 0.25, z, 0x8f969b, 8)))));

/** A glazed shelter with a bench and a timetable, 4 m along the curb */
export const busShelter = ({ frame = 0x3d4449, roof = 0x586067, seat = 0x8b9196 } = {}) => () => mergeGeometries([
  box(4.2, 0.1, 1.5, 0, 2.55, -0.1, roof),
  ...[-2, 0, 2].map((x) => box(0.08, 2.5, 0.08, x, 1.25, -0.75, frame)),
  ...[-2, 2].map((x) => box(0.07, 2.5, 0.07, x, 1.25, 0.5, frame)),
  box(3.9, 0.06, 0.06, 0, 0.35, -0.75, frame), box(3.9, 0.06, 0.06, 0, 2.2, -0.75, frame),
  box(3.9, 1.75, 0.015, 0, 1.27, -0.76, 0x8fa5ad), box(2.6, 0.06, 0.36, -0.4, 0.5, -0.5, seat),
  box(0.12, 1.75, 1.15, 2, 1.25, -0.14, 0xe6e9ea), box(0.13, 1.55, 0.98, 2, 1.25, -0.14, 0x2f6f8f)
]);

export const postBox = (hex) => () => mergeGeometries([
  box(0.55, 0.9, 0.5, 0, 0.62, 0, hex), painted(new THREE.CylinderGeometry(0.25, 0.25, 0.55, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 1.07, 0), hex),
  ...[-0.22, 0.22].map((x) => box(0.05, 0.2, 0.4, x, 0.1, 0, 0x22262a)), box(0.36, 0.05, 0.03, 0, 1.0, 0.25, 0x15181b)
]);

export const planter = ({ tub = 0x9b968b, leaf = 0x3f6b33, flower = 0xc9557b } = {}) => () => mergeGeometries([
  tube(0.55, 0.42, 0.6, 0, 0.3, 0, tub, 12),
  ...Array.from({ length: 9 }, (_, i) => painted(new THREE.IcosahedronGeometry(0.24, 1).translate(Math.cos(i * 2.4) * 0.34 * (i / 9 + 0.3), 0.72 + (i % 3) * 0.12, Math.sin(i * 2.4) * 0.34 * (i / 9 + 0.3)), i % 3 ? leaf : flower))
].map((g) => (g.index ? g.toNonIndexed() : g)));
