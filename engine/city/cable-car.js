import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attribute, color, mix, smoothstep, step, vec3 } from 'three/tsl';
import { cityUniforms } from './tsl-materials.js';

// What runs along street tracks. San Francisco's cable cars: open benches in front, a closed cabin behind, a clerestory
// along the roof. Trams, for the cities that have them.

// What traffic.js needs to know of one, as BUS_SPEC does for the buses (m, m/s)
const CABLE_CAR = { speed: 4.6, half: 4.35, halfL: 4.2, halfWidth: 1.2, axle: 2.2, headlight: [0.32, 1.0], zFront: 4.15, zRear: -4.15, mass: 7000 };

const GLASS = 0x2a363c, MAROON = 0x7d1d27, CREAM = 0xe9dcbb, BLUE = 0x23446f, GOLD = 0xc79a3a, WOOD = 0x9a6436, IRON = 0x1d2023;

function painted(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new THREE.Color(hex);
  const colours = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) c.toArray(colours, i);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  // Panes and lamps glow at night
  const lit = hex === GLASS ? 1 : hex === 0xfff4d8 ? 2 : 0;
  g.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(colours.length / 3).fill(lit), 1));
  g.deleteAttribute('uv');
  return g;
}

function buildCableCarGeometry() {
  const parts = [];
  const box = (w, h, d, x, y, z, hex) => parts.push(painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex));
  box(2.0, 0.34, 7.6, 0, 0.5, 0, IRON); // frame and trucks
  for (const z of [-2.3, 2.3]) for (const x of [-0.6, 0.6]) {
    parts.push(painted(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14).rotateZ(Math.PI / 2).translate(x, 0.3, z), IRON));
    box(0.12, 0.3, 1.5, x * 1.35, 0.42, z, 0x3a2a22);
  }
  box(2.3, 0.1, 8.2, 0, 0.7, 0, WOOD);
  // Closed cabin
  box(2.25, 0.78, 4.0, 0, 1.13, -1.6, MAROON);
  box(2.29, 0.09, 4.04, 0, 1.5, -1.6, GOLD);
  box(2.27, 0.14, 4.02, 0, 0.84, -1.6, BLUE);
  box(2.12, 0.95, 3.9, 0, 2.0, -1.6, GLASS);
  for (let k = 0; k <= 5; k++) for (const x of [-1.08, 1.08]) box(0.1, 0.95, 0.12, x, 2.0, -3.55 + k * 0.78, CREAM);
  for (const x of [-1.05, -0.36, 0.36, 1.05]) for (const z of [-3.58, 0.38]) box(0.1, 0.95, 0.1, x, 2.0, z, CREAM);
  box(2.3, 0.34, 4.06, 0, 2.58, -1.6, CREAM);
  // Open part: benches back to back looking out, poles, the gripman's levers
  box(0.5, 0.36, 3.1, 0, 0.98, 2.0, WOOD);
  box(1.5, 0.07, 3.1, 0, 1.2, 2.0, WOOD);
  box(0.09, 0.62, 3.1, 0, 1.52, 2.0, WOOD);
  for (const z of [0.55, 1.5, 2.5, 3.6]) for (const x of [-1.08, 1.08]) box(0.05, 1.9, 0.05, x, 1.72, z, GOLD);
  box(2.2, 0.8, 0.1, 0, 1.12, 3.72, MAROON);
  box(2.22, 0.08, 0.12, 0, 1.5, 3.72, GOLD);
  box(2.0, 0.85, 0.05, 0, 2.0, 3.72, GLASS);
  for (const x of [-1.05, -0.36, 0.36, 1.05]) box(0.09, 0.95, 0.09, x, 2.0, 3.72, CREAM);
  for (const x of [-0.16, 0.16]) box(0.04, 1.2, 0.04, x, 1.5, 3.2, IRON);
  // Running boards
  for (const x of [-1.24, 1.24]) box(0.28, 0.05, 7.4, x, 0.46, 0, WOOD);
  // Roof
  box(2.36, 0.12, 8.3, 0, 2.8, 0, CREAM);
  box(2.2, 0.07, 8.1, 0, 2.89, 0, 0x8a8574);
  box(1.2, 0.3, 7.2, 0, 3.05, 0, GLASS);
  for (let k = 0; k <= 9; k++) box(1.24, 0.3, 0.07, 0, 3.05, -3.6 + k * 0.8, MAROON);
  box(1.36, 0.08, 7.5, 0, 3.23, 0, 0x8a8574);
  for (const [z, turn] of [[4.17, 1], [-4.17, -1]]) {
    box(1.7, 0.27, 0.05, 0, 2.62, z, BLUE); // its line
    box(1.5, 0.12, 0.06, 0, 2.62, z + turn * 0.004, CREAM);
  }
  parts.push(painted(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 16).rotateX(Math.PI / 2).translate(0, 1.12, 3.83), 0xfff4d8));
  parts.push(painted(new THREE.CylinderGeometry(0.13, 0.17, 0.2, 10).translate(0, 3.35, 2.4), GOLD)); // the bell
  return mergeGeometries(parts);
}

function createCableCarMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.42, metalness: 0.1 });
  const paint = attribute('color', 'vec3'), lit = attribute('lit', 'float');
  material.colorNode = paint;
  const night = smoothstep(0.5, 1.2, cityUniforms.uInteriorGlow);
  material.emissiveNode = mix(vec3(0), color(0xffc97a), step(0.5, lit)).mul(night).mul(mix(0.55, 5, step(1.5, lit)));
  return material;
}

// A tram 15 m long in white and blue, glazed all along, under its pantograph
const TRAM = { speed: 8, half: 7.6, halfL: 7.4, halfWidth: 1.2, axle: 3.6, headlight: [0.8, 0.85], zFront: 7.4, zRear: -7.4, mass: 22000 };
function buildTramGeometry(trim = 0x1f5fa8) {
  const parts = [], WHITE = 0xe9ecee, TRIM = trim, DARK = 0x22272b, LAMP = 0xfff4d8;
  const box = (w, h, d, x, y, z, hex) => parts.push(painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex));
  box(2.2, 0.4, 13.6, 0, 0.42, 0, DARK);
  box(2.4, 0.85, 14.2, 0, 1.0, 0, WHITE);
  box(2.42, 0.34, 14.22, 0, 0.72, 0, TRIM);
  box(2.34, 1.25, 14.1, 0, 2.05, 0, GLASS);
  box(2.42, 0.42, 14.3, 0, 2.86, 0, WHITE);
  box(2.0, 0.24, 13.2, 0, 3.18, 0, 0xb4babd);
  for (const x of [-1.19, 1.19]) for (const z of [-7, -4.6, -2.3, 0, 2.3, 4.6, 7]) box(0.06, 1.25, 0.16, x, 2.05, z, WHITE);
  for (const x of [-1.2, 1.2]) for (const z of [-5.8, -1.1, 3.4]) { box(0.05, 1.95, 1.3, x, 1.6, z, TRIM); box(0.06, 1.6, 0.52, x, 1.75, z - 0.3, GLASS); box(0.06, 1.6, 0.52, x, 1.75, z + 0.3, GLASS); }
  for (const s of [-1, 1]) { // noses
    box(2.2, 0.9, 0.5, 0, 0.98, s * 7.25, WHITE);
    box(2.1, 1.3, 0.3, 0, 2.05, s * 7.2, GLASS);
    box(1.5, 0.28, 0.12, 0, 2.86, s * 7.2, DARK);
    for (const x of [-0.8, 0.8]) box(0.26, 0.18, 0.08, x, 0.85, s * 7.52, s > 0 ? LAMP : 0x8e1218);
  }
  for (const x of [-0.5, 0.5]) { box(0.05, 0.05, 1.8, x, 3.75, 0.7, DARK); }
  box(1.7, 0.05, 0.12, 0, 4.2, 1.6, DARK);
  box(0.06, 0.95, 0.06, -0.5, 3.75, 1.6, DARK);
  box(0.06, 0.95, 0.06, 0.5, 3.75, 1.6, DARK);
  return mergeGeometries(parts);
}

export const RAILCARS = {
  cableCar: { name: 'Cable car', spec: CABLE_CAR, build: buildCableCarGeometry, material: createCableCarMaterial },
  tram: { name: 'Tram', spec: TRAM, build: () => buildTramGeometry(), material: createCableCarMaterial },
  streetcar: { name: 'Streetcar', spec: TRAM, build: () => buildTramGeometry(0xda292a), material: createCableCarMaterial }
};
