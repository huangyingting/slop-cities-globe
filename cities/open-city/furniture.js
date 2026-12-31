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

/** A tapered tub with a rim, full of leaves (each two triangles folded along its rib) with flowers standing over them */
export const planter = ({ tub = 0x9b968b, leaf = 0x3f6b33, flower = 0xc9557b } = {}) => () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const position = [], normal = [], colour = [], centre = new THREE.Vector3(0, 0.55, 0);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), out = new THREE.Vector3();
  const triangle = (p, q, r, hues) => {
    n.crossVectors(b.subVectors(q, p), c.subVectors(r, p)).normalize();
    out.addVectors(p, q).add(r).divideScalar(3).sub(centre).normalize();
    // Seen from outside, and shaded half as the leaf it is and half as the bush it belongs to
    const flip = n.dot(out) < 0;
    if (flip) n.negate();
    n.lerp(out, 0.45).normalize();
    for (const k of flip ? [0, 2, 1] : [0, 1, 2]) {
      [p, q, r][k].toArray(position, position.length);
      n.toArray(normal, normal.length);
      hues[k].toArray(colour, colour.length);
    }
  };
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const blade = (root, length, width, droop, dark, light) => {
    side.crossVectors(dir, up).normalize();
    const middle = root.clone().addScaledVector(dir, length * 0.5), tip = root.clone().addScaledVector(dir, length);
    tip.y -= length * droop;
    const left = middle.clone().addScaledVector(side, width), right = middle.clone().addScaledVector(side, -width);
    left.y += width * 0.45; right.y += width * 0.45;
    triangle(root, left, tip, [dark, light, light]);
    triangle(root, right, tip, [dark, light, light]);
  };
  for (let i = 0; i < 270; i++) {
    const turn = i * 2.39996, r = Math.sqrt((i + 0.5) / 270), y = 1 - r * r;
    const root = new THREE.Vector3(Math.cos(turn) * r * 0.5, 0.6 + y * 0.3 * (0.75 + random() * 0.4), Math.sin(turn) * r * 0.5);
    dir.set(Math.cos(turn) * (0.35 + r * 0.9) + (random() - 0.5), 0.75 * y + 0.1 + random() * 0.5, Math.sin(turn) * (0.35 + r * 0.9) + (random() - 0.5)).normalize();
    const tone = new THREE.Color(leaf).offsetHSL((random() - 0.5) * 0.05, (random() - 0.5) * 0.12, (random() - 0.45) * 0.1);
    blade(root, 0.13 + random() * 0.1, 0.022 + random() * 0.018, 0.15 + r * 0.5 * random(), tone.clone().multiplyScalar(0.4), tone);
  }
  const heart = new THREE.Color(0xe8c34a);
  for (let i = 0; i < 17; i++) {
    const turn = i * 2.39996 + 0.7, r = Math.sqrt((i + 0.4) / 17) * 0.46;
    const head = new THREE.Vector3(Math.cos(turn) * r, 0.8 + (0.21 - r * r) * 1.3 + random() * 0.06, Math.sin(turn) * r);
    const tone = new THREE.Color(flower).offsetHSL((random() - 0.5) * 0.03, 0, (random() - 0.4) * 0.12);
    for (let k = 0; k < 5; k++) {
      const at = (k / 5) * Math.PI * 2 + i;
      dir.set(Math.cos(at), 0.35, Math.sin(at)).normalize();
      blade(head, 0.055 + random() * 0.012, 0.024, 0.3, k ? tone.clone().multiplyScalar(0.75) : heart, tone);
    }
  }
  const plants = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries({ position, normal, color: colour })) plants.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  return mergeGeometries([
    tube(0.52, 0.41, 0.52, 0, 0.27, 0, tub, 20), tube(0.57, 0.55, 0.09, 0, 0.555, 0, tub, 20),
    tube(0.51, 0.51, 0.01, 0, 0.605, 0, 0x2e241b, 14), plants
  ]);
};

const ball = (r, x, y, z, hex, squash = 1) => painted(new THREE.SphereGeometry(r, 12, 8).scale(1, squash, 1).translate(x, y, z), hex);
const dome = (r, x, y, z, hex, squash = 1) => painted(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1).translate(x, y, z), hex);

// ---- London ----

/** A red telephone box: glazed in small panes on three sides, under a domed roof */
export const phoneBox = () => {
  const red = 0xb3141b, pane = 0x2b3a40, parts = [
    box(0.98, 0.14, 0.98, 0, 0.07, 0, 0x3a3a3a), box(0.92, 0.3, 0.92, 0, 0.29, 0, red), box(0.92, 0.26, 0.92, 0, 2.17, 0, red),
    box(0.7, 0.13, 0.96, 0, 2.18, 0, 0xf3efe0), box(0.96, 0.13, 0.7, 0, 2.18, 0, 0xf3efe0), box(1, 0.06, 1, 0, 2.33, 0, red),
    dome(0.5, 0, 2.36, 0, red, 0.42), box(0.78, 1.62, 0.78, 0, 1.25, 0, pane)
  ];
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) parts.push(box(0.12, 1.66, 0.12, x, 1.25, z, red));
  for (let k = 1; k < 7; k++) parts.push(box(0.84, 0.03, 0.84, 0, 0.44 + k * 0.235, 0, red));
  for (const t of [-0.17, 0.17]) parts.push(box(0.035, 1.6, 0.84, t, 1.25, 0, red), box(0.84, 1.6, 0.035, 0, 1.25, t, red));
  return mergeGeometries(parts);
};

export const pillarBox = () => mergeGeometries([
  tube(0.27, 0.27, 0.22, 0, 0.11, 0, 0x17181a, 18), tube(0.235, 0.235, 1.12, 0, 0.78, 0, 0xb3141b, 18), tube(0.28, 0.28, 0.07, 0, 1.37, 0, 0xb3141b, 18),
  dome(0.26, 0, 1.4, 0, 0xb3141b, 0.4), box(0.26, 0.05, 0.03, 0, 1.2, 0.235, 0x101112), box(0.17, 0.2, 0.02, 0, 0.98, 0.236, 0xf0ede2)
]);

/** The flashing amber globes at zebra crossings */
export const belishaBeacon = () => mergeGeometries([
  ...Array.from({ length: 7 }, (_, i) => tube(0.055, 0.055, 0.36, 0, 0.18 + i * 0.36, 0, i % 2 ? 0xf2f2ee : 0x141517, 10)),
  ball(0.19, 0, 2.7, 0, 0xffa51f)
]);

export const bollards = (hex = 0x16181a, band = 0xe9e6dc) => () => mergeGeometries([-0.75, 0.75].flatMap((x) => [
  tube(0.08, 0.11, 0.86, x, 0.43, 0, hex, 10), tube(0.1, 0.1, 0.07, x, 0.74, 0, band, 10), ball(0.1, x, 0.92, 0, hex)
]));

/** Hire bicycles at their dock */
export const cycleDock = (hex) => () => mergeGeometries([-0.75, 0, 0.75].flatMap((x) => [
  box(0.16, 0.85, 0.16, x + 0.2, 0.42, -0.75, 0x2b2f33),
  ...[-0.42, 0.55].map((z) => painted(new THREE.TorusGeometry(0.31, 0.03, 6, 18).rotateY(Math.PI / 2).translate(x, 0.34, z), 0x1a1c1e)),
  box(0.05, 0.05, 0.7, x, 0.5, 0.05, hex), box(0.05, 0.42, 0.05, x, 0.68, -0.2, hex), box(0.05, 0.55, 0.05, x, 0.72, 0.45, hex),
  box(0.14, 0.05, 0.24, x, 0.92, -0.22, 0x1a1c1e), box(0.46, 0.04, 0.04, x, 1.0, 0.45, 0x2b2f33), box(0.09, 0.2, 0.34, x, 0.6, -0.42, hex)
]));

/** An Underground entrance's totem */
export const undergroundSign = () => mergeGeometries([
  tube(0.06, 0.07, 3, 0, 1.5, 0, 0x1d2a5c, 10), painted(new THREE.TorusGeometry(0.4, 0.1, 8, 28).translate(0, 3.2, 0), 0xd0202e), box(1.16, 0.22, 0.12, 0, 3.2, 0, 0x1a2f86)
]);

// ---- Paris ----
const GREEN = 0x1f4434, GOLD = 0xb39545;

/** An advertising column under its little dome */
export const morrisColumn = () => {
  const posters = [0xd8b23a, 0xb23a2e, 0x2f5f86, 0xe8e2d0, 0x7a2f55, 0x3e7a5c];
  return mergeGeometries([
    tube(0.72, 0.78, 0.45, 0, 0.22, 0, GREEN, 18), tube(0.62, 0.62, 2.1, 0, 1.5, 0, 0x2a2c2e, 18),
    ...posters.map((hex, i) => painted(new THREE.CylinderGeometry(0.635, 0.635, 1.7, 6, 1, true, (i * Math.PI) / 3 + 0.08, Math.PI / 3 - 0.16).translate(0, 1.52, 0), hex)),
    tube(0.86, 0.68, 0.26, 0, 2.68, 0, GREEN, 18), dome(0.72, 0, 2.8, 0, GREEN, 0.85), tube(0.02, 0.1, 0.55, 0, 3.65, 0, GOLD, 8)
  ]);
};

/** A Wallace drinking fountain: four figures holding up a dome */
export const wallaceFountain = () => mergeGeometries([
  tube(0.5, 0.58, 0.32, 0, 0.16, 0, GREEN, 8), tube(0.36, 0.44, 0.7, 0, 0.66, 0, GREEN, 8), tube(0.5, 0.4, 0.14, 0, 1.08, 0, GREEN, 12),
  ...[0, 1, 2, 3].flatMap((i) => {
    const x = Math.cos((i * Math.PI) / 2 + 0.78) * 0.3, z = Math.sin((i * Math.PI) / 2 + 0.78) * 0.3;
    return [tube(0.07, 0.12, 0.85, x, 1.56, z, GREEN, 8), ball(0.085, x, 2.06, z, GREEN)];
  }),
  tube(0.48, 0.42, 0.1, 0, 2.2, 0, GREEN, 14), dome(0.46, 0, 2.24, 0, GREEN, 0.9), tube(0.03, 0.09, 0.34, 0, 2.8, 0, GREEN, 8)
]);

/** A newspaper kiosk, its papers along the front */
export const kiosk = () => mergeGeometries([
  box(2.9, 2.3, 1.7, 0, 1.15, -0.2, GREEN), box(2.5, 1.35, 0.06, 0, 1.45, 0.66, 0x20262a),
  ...Array.from({ length: 14 }, (_, i) => box(0.28, 0.36, 0.04, -1.08 + (i % 7) * 0.36, 1.1 + Math.floor(i / 7) * 0.5, 0.72, [0xe6e0cc, 0xc43c31, 0x3d6fa5, 0xe2b53c, 0x3c8a5f][(i * 3) % 5])),
  box(3.4, 0.12, 2.5, 0, 2.38, 0.1, GREEN), dome(1.05, 0, 2.42, -0.1, GREEN, 0.55), tube(0.02, 0.08, 0.4, 0, 3.15, -0.1, GOLD, 8), box(2.9, 0.75, 0.55, 0, 0.38, 0.9, 0x2c5a45)
]);

/** Three tables of a café terrace with rattan chairs */
export const cafeTables = () => mergeGeometries([-1.25, 0, 1.25].flatMap((x, i) => [
  tube(0.3, 0.3, 0.03, x, 0.73, 0, 0xe4ded0, 16), tube(0.03, 0.03, 0.7, x, 0.36, 0, 0x202224, 8), tube(0.2, 0.22, 0.03, x, 0.02, 0, 0x202224, 12),
  ...[-0.52, 0.52].flatMap((z) => [
    box(0.38, 0.05, 0.36, x, 0.46, z, [0xb23a2e, 0xc79a4d, 0x2f6b4d][i]), box(0.38, 0.4, 0.04, x, 0.7, z + Math.sign(z) * 0.18, 0xc79a4d),
    ...[-0.16, 0.16].flatMap((u) => [-0.15, 0.15].map((v) => box(0.03, 0.45, 0.03, x + u, 0.22, z + v, 0x8d6a35)))
  ])
]));

/** A way down to the Métro between green iron railings and two lamps on stalks */
export const metroEntrance = () => {
  const iron = 0x2f6a4c, parts = [box(1.5, 0.05, 3.4, 0, 0.03, 0, 0x1b1c1e), box(1.9, 0.7, 0.08, 0, 0.5, -1.7, iron), box(2.2, 0.5, 0.1, 0, 2.75, 1.7, 0xe3c65a), box(2.36, 0.08, 0.13, 0, 3.03, 1.7, iron), box(2.36, 0.08, 0.13, 0, 2.47, 1.7, iron)];
  for (const x of [-0.95, 0.95]) {
    parts.push(box(0.06, 0.08, 3.4, x, 0.98, 0, iron), box(0.06, 0.08, 3.4, x, 0.2, 0, iron));
    for (let k = 0; k <= 10; k++) parts.push(box(0.04, 0.9, 0.04, x, 0.52, -1.7 + k * 0.34, iron));
    const stalk = new THREE.CatmullRomCurve3([[x, 0, 1.7], [x * 1.12, 1.4, 1.7], [x * 1.05, 2.6, 1.7], [x * 0.98, 3.5, 1.9], [x * 0.85, 3.7, 2.3]].map((p) => new THREE.Vector3(...p)));
    parts.push(painted(new THREE.TubeGeometry(stalk, 16, 0.06, 6), iron), ball(0.16, x * 0.85, 3.6, 2.36, 0xf0923c, 1.4));
  }
  return mergeGeometries(parts);
};

// ---- Hong Kong ----

/** The steel railings between sidewalk and roadway */
export const curbRailing = () => mergeGeometries([
  box(2.6, 0.05, 0.05, 0, 1.02, 0.55, 0xa9b0b3), box(2.6, 0.04, 0.04, 0, 0.2, 0.55, 0xa9b0b3),
  ...Array.from({ length: 15 }, (_, i) => box(0.025, 0.8, 0.025, -1.23 + i * 0.176, 0.6, 0.55, 0xa9b0b3)), ...[-1.3, 1.3].map((x) => tube(0.04, 0.04, 1.08, x, 0.54, 0.55, 0x8c9396, 8))
]);

/** A street market stall under a striped tarpaulin */
export const marketStall = () => {
  const goods = [0xd8432f, 0xe8b62c, 0x3c8a5f, 0x2f6fb0, 0xd66a9a, 0xe9e4d6];
  return mergeGeometries([
    ...[-1.1, 1.1].flatMap((x) => [-0.7, 0.7].map((z) => box(0.06, 2.3, 0.06, x, 1.15, z, 0x3d6b4b))),
    ...Array.from({ length: 6 }, (_, i) => painted(new THREE.BoxGeometry(0.42, 0.05, 2).rotateX(0.12).translate(-1.05 + i * 0.42, 2.38, 0.1), [0xb9322b, 0xe9e6dc, 0x2c569b][i % 3])),
    box(2.3, 0.08, 1.3, 0, 0.82, 0, 0x7a5f3c), box(2.2, 0.74, 1.1, 0, 0.4, 0, 0x35543f),
    ...Array.from({ length: 15 }, (_, i) => box(0.36, 0.2, 0.32, -0.9 + (i % 5) * 0.45, 0.96, -0.4 + Math.floor(i / 5) * 0.4, goods[(i * 7) % 6])),
    ...Array.from({ length: 6 }, (_, i) => box(0.3, 0.55, 0.05, -0.95 + i * 0.38, 1.85, -0.72, goods[(i * 5 + 2) % 6]))
  ]);
};

/** A minibus stop's pole with its route boards */
export const minibusStop = () => mergeGeometries([
  tube(0.04, 0.05, 2.7, 0, 1.35, 0, 0x8c9396, 8), box(0.5, 0.36, 0.06, 0, 2.55, 0, 0x2c8f4d), box(0.5, 0.36, 0.06, 0, 2.14, 0, 0xf0ede2), box(0.42, 0.6, 0.05, 0, 1.45, 0.02, 0xf0ede2), tube(0.2, 0.22, 0.06, 0, 0.03, 0, 0x5c6164, 12)
]);

// ---- Seattle & Singapore ----

/** A coffee cart under its umbrella */
export const coffeeCart = () => mergeGeometries([
  box(1.7, 0.85, 0.85, 0, 0.62, 0, 0x2f5a4d), box(1.8, 0.05, 0.95, 0, 1.07, 0, 0x9a7650), box(0.6, 0.42, 0.42, -0.4, 1.3, 0, 0xb9bec1), ...[0.15, 0.32, 0.49, 0.66].map((x) => tube(0.045, 0.035, 0.13, x, 1.16, 0.2, 0xf0ede2, 8)),
  tube(0.03, 0.03, 1.5, 0.75, 1.8, -0.3, 0xd9d6cc, 8), painted(new THREE.ConeGeometry(1.25, 0.5, 8, 1, true).translate(0.4, 2.65, -0.1), 0xd9b23c), ...[-0.55, 0.55].map((x) => painted(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14).rotateX(Math.PI / 2).translate(x, 0.2, 0.44), 0x1a1c1e))
].map((g) => (g.index ? g.toNonIndexed() : g)));

/** Plastic tables and stools of a kopitiam under an umbrella */
export const kopitiamTables = () => mergeGeometries([-0.95, 0.95].flatMap((x, i) => [
  tube(0.42, 0.42, 0.04, x, 0.74, 0, 0xe8e4d8, 16), tube(0.04, 0.05, 0.72, x, 0.36, 0, 0x8b9094, 8),
  ...[0, 1, 2, 3].map((k) => tube(0.15, 0.19, 0.44, x + Math.cos(k * 1.57 + 0.6) * 0.62, 0.22, Math.sin(k * 1.57 + 0.6) * 0.62, [0xc23a30, 0x2d6fae][i], 10)),
  tube(0.025, 0.025, 1.7, x, 1.6, 0, 0xc9ced1, 8), painted(new THREE.ConeGeometry(1.05, 0.42, 8, 1, true).translate(x, 2.5, 0), [0xd8432f, 0x2f7d4a][i])
]));

// ---- Tokyo ----

/** Two or three drinks machines side by side */
export const vendingMachines = () => mergeGeometries([[-1.04, 0xe9ebe8], [0, 0xc4242b], [1.04, 0x2a5fa8]].flatMap(([x, hex], m) => [
  box(1, 1.83, 0.72, x, 0.95, -0.1, hex), box(0.84, 0.86, 0.02, x, 1.36, 0.265, 0xf6f8f4),
  ...Array.from({ length: 21 }, (_, i) => box(0.07, 0.19, 0.03, x - 0.36 + (i % 7) * 0.12, 1.03 + Math.floor(i / 7) * 0.28, 0.285, [0x2f7d4a, 0xb23a2e, 0xd9a92c, 0x2f5f9e, 0x5a3a28, 0xe9e4d6][(i * 5 + m) % 6])),
  box(0.6, 0.17, 0.03, x, 0.4, 0.265, 0x15181b), box(0.13, 0.3, 0.03, x + 0.32, 0.72, 0.265, 0x2b2f33)
]));

/** A red paper lantern and a banner outside a bar */
export const barLantern = () => mergeGeometries([
  tube(0.035, 0.035, 2.2, 0.35, 1.1, 0, 0x2a2422, 8), box(0.5, 1.5, 0.02, 0.62, 1.35, 0, 0xb3242c), box(0.34, 1.2, 0.03, 0.62, 1.35, 0, 0xf0ebdd),
  ball(0.23, -0.25, 1.55, 0, 0xd23a2a, 1.35), tube(0.12, 0.12, 0.06, -0.25, 1.87, 0, 0x17181a), tube(0.12, 0.12, 0.06, -0.25, 1.23, 0, 0x17181a), box(0.75, 0.05, 0.05, 0, 2.1, 0, 0x2a2422)
]);

// ---- Amsterdam ----

/** A row of upright black bicycles, some with a crate in front */
export const dutchBikes = () => mergeGeometries([-0.9, -0.45, 0, 0.45, 0.9].flatMap((x, i) => {
  const hex = [0x17191b, 0x1d3a2e, 0x17191b, 0x7a1f1c, 0x24324a][i], z = (i % 2) * 0.12;
  return [
    ...[-0.52, 0.52].map((w) => painted(new THREE.TorusGeometry(0.33, 0.025, 5, 16).rotateY(Math.PI / 2).translate(x, 0.35, z + w), 0x111315)),
    painted(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 5).rotateX(0.3).translate(x, 0.62, z - 0.2), hex), painted(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 5).rotateX(-1.0).translate(x, 0.55, z + 0.08), hex),
    painted(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 5).rotateX(-0.3).translate(x, 0.68, z + 0.42), hex), box(0.03, 0.03, 0.5, x, 0.36, z - 0.28, hex),
    box(0.17, 0.07, 0.26, x, 0.97, z - 0.3, 0x2b2220), box(0.56, 0.03, 0.05, x, 1.06, z + 0.3, 0x9aa0a3), box(0.13, 0.03, 0.42, x, 0.72, z - 0.56, 0x1c1e20),
    ...(i % 2 ? [box(0.36, 0.22, 0.28, x, 0.92, z + 0.56, i === 1 ? 0x2f6fae : 0xc9a13a)] : [])
  ];
}));

// ---- Shanghai, Chicago, Istanbul & Rio ----

/** Shared bicycles left in a row */
export const sharedBikes = () => mergeGeometries([[-0.9, 0x2f86d8], [-0.3, 0xf2c21a], [0.3, 0x2f86d8], [0.9, 0x36b06a]].flatMap(([x, hex]) => [
  ...[-0.52, 0.52].map((z) => painted(new THREE.TorusGeometry(0.31, 0.025, 5, 16).rotateY(Math.PI / 2).translate(x, 0.33, z), 0x22262a)),
  painted(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6).rotateX(Math.PI / 2).translate(x, 0.52, 0), hex), box(0.05, 0.55, 0.05, x, 0.68, -0.24, hex), box(0.05, 0.62, 0.05, x, 0.72, 0.46, hex),
  box(0.15, 0.06, 0.26, x, 0.98, -0.24, 0x22262a), box(0.5, 0.04, 0.05, x, 1.04, 0.44, 0x33383c), box(0.3, 0.2, 0.24, x, 0.86, 0.68, 0x9aa1a5)
]));

/** A red cart of sesame rings */
export const simitCart = () => mergeGeometries([
  box(1.5, 0.75, 0.8, 0, 0.75, 0, 0xb8231f), box(1.56, 0.06, 0.86, 0, 1.15, 0, 0xd9a83a), box(1.4, 0.5, 0.04, 0, 1.44, 0.36, 0xb9cdd2), box(1.4, 0.04, 0.7, 0, 1.42, 0, 0xe9e6dc),
  ...Array.from({ length: 10 }, (_, i) => painted(new THREE.TorusGeometry(0.09, 0.03, 5, 10).rotateX(Math.PI / 2).translate(-0.56 + (i % 5) * 0.28, 1.21 + Math.floor(i / 5) * 0.24, 0.02), 0xa8672c)),
  ...[-0.7, 0.7].flatMap((x) => [-0.36, 0.36].map((z) => box(0.04, 1.1, 0.04, x, 1.7, z, 0xd9a83a))),
  ...Array.from({ length: 6 }, (_, i) => box(0.3, 0.06, 1.1, -0.75 + i * 0.3, 2.26, 0, i % 2 ? 0xf1ede2 : 0xb8231f)),
  ...[-0.5, 0.5].map((x) => painted(new THREE.TorusGeometry(0.3, 0.035, 5, 14).translate(x, 0.33, 0.43), 0x2a2d30))
]);

/** A hot dog stand under a striped umbrella */
export const hotDogCart = () => mergeGeometries([
  box(1.6, 0.8, 0.8, 0, 0.72, 0, 0xc9ced1), box(1.7, 0.05, 0.9, 0, 1.14, 0, 0xe5e8ea), box(1.5, 0.3, 0.04, 0, 0.75, 0.42, 0xf2c21a), box(0.5, 0.3, 0.5, 0.45, 1.3, 0, 0x9aa1a5),
  tube(0.03, 0.03, 1.5, -0.3, 1.85, 0, 0xd9d6cc, 8), ...Array.from({ length: 8 }, (_, i) => painted(new THREE.ConeGeometry(1.2, 0.5, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4).translate(-0.3, 2.7, 0), i % 2 ? 0xf1ede2 : 0x2456a8)),
  ...[-0.55, 0.55].map((x) => painted(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14).rotateX(Math.PI / 2).translate(x, 0.2, 0.42), 0x1a1c1e))
]);

/** Rio's telephone under its egg of orange plastic */
export const orelhao = () => mergeGeometries([
  tube(0.05, 0.07, 1.5, 0, 0.75, -0.25, 0x8b9094, 8),
  painted(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(-0.55).scale(0.9, 1.05, 0.95).translate(0, 1.72, 0), 0xe8731f),
  painted(new THREE.SphereGeometry(0.58, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(-1, 1, 1).rotateX(-0.55).scale(0.9, 1.05, 0.95).translate(0, 1.71, 0), 0x2a5fa8),
  box(0.26, 0.42, 0.16, 0, 1.5, -0.2, 0x2456a8)
]);

/** A kiosk with coconuts and folding chairs */
export const coconutKiosk = () => mergeGeometries([
  box(1.9, 1.05, 1.1, 0, 0.55, -0.1, 0x2f8f5a), box(2.1, 0.06, 1.35, 0, 1.1, 0, 0xf1ede2), ...[-0.95, 0.95].flatMap((x) => [-0.6, 0.45].map((z) => box(0.06, 1.3, 0.06, x, 1.75, z, 0xf1ede2))),
  ...Array.from({ length: 7 }, (_, i) => box(0.36, 0.06, 1.9, -1.08 + i * 0.36, 2.45, 0, i % 2 ? 0xf1ede2 : 0xe2b21c)),
  ...Array.from({ length: 8 }, (_, i) => painted(new THREE.SphereGeometry(0.13, 8, 6).translate(-0.7 + (i % 4) * 0.3, 1.24 + Math.floor(i / 4) * 0.2, 0.2), 0x4f8f35))
].map((g) => (g.index ? g.toNonIndexed() : g)));
