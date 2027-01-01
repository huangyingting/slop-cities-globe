import * as THREE from 'three/webgpu';
import { Fn, abs, color, float, fract, max, mix, positionLocal, smoothstep, step, fwidth } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityUniforms } from '../../../engine/city/tsl-materials.js';
import { mesh, box, cylinder, beam, tube, lathe } from '../../open-city/modelling.js';
import { surface, placeLandmarks, facing } from '../../open-city/landmarks.js';

// Paris's landmarks at their mapped places (tools/city/cities/paris.mjs leaves out what stands there)

const createPalette = () => ({
  iron: surface(0x64503f, 0.3, { roughness: 0.6, grain: 0.08, floodlit: 1.15, glow: 0xffa83c }),
  limestone: surface(0xd9cdb0, 0, { floodlit: 0.3, glow: 0xffd9a0 }),
  relief: surface(0xc4b696, 0, { grain: 0.5, floodlit: 0.26, glow: 0xffd9a0 }),
  shade: surface(0x4d4739),
  lead: surface(0x66717a, 0.25, { roughness: 0.55 }),
  gold: surface(0xd2a02e, 0.75, { roughness: 0.3, grain: 0.1, floodlit: 0.5, glow: 0xffc24a }),
  granite: surface(0xc98f78, 0, { floodlit: 0.3 })
});

// Straight iron members as one mesh: [from, to, thickness]
function lattice(g, material, members) {
  const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  return mesh(g, mergeGeometries(members.map(([from, to, r]) => {
    a.set(...from);
    v.set(...to).sub(a);
    const length = v.length();
    q.setFromUnitVectors(up, v.normalize());
    return new THREE.CylinderGeometry(r, r, length, 4, 1, true).applyMatrix4(m.compose(a.addScaledVector(v, length / 2), q, one));
  })), material);
}

// The Eiffel Tower, 330 m: four curving legs of lattice that become one
function eiffel(g, p) {
  // Half the width of the tower and the width of a leg, at each height
  const PROFILE = [[0, 62.5, 25], [20, 51, 21.5], [40, 41.5, 18], [57, 35.3, 15.5], [80, 27.5, 12.6], [100, 22, 10.6], [115, 18.8, 9.4], [140, 14.4, 8.6], [165, 11.3, 8.2], [190, 9, 9], [220, 7, 7], [250, 5.7, 5.7], [276, 4.9, 4.9]];
  const at = (y) => {
    const above = PROFILE.findIndex((k) => k[0] >= y), i = Math.max(1, above), a = PROFILE[i - 1], b = PROFILE[i], t = (y - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const members = [];
  const levels = [];
  for (let y = 0; y < 276;) { levels.push(y); y += y < 57 ? 9.5 : y < 115 ? 7.25 : 6.2; }
  levels.push(276);
  for (let i = 0; i + 1 < levels.length; i++) {
    const [y0, y1] = [levels[i], levels[i + 1]], [w0, l0] = at(y0), [w1, l1] = at(y1), thick = y0 < 57 ? 0.75 : y0 < 115 ? 0.55 : 0.38;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const corner = (w, l, y) => [[w, w], [w - l, w], [w - l, w - l], [w, w - l]].map(([x, z]) => [sx * x, y, sz * z]);
      const low = corner(w0, l0, y0), high = corner(w1, l1, y1);
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        members.push([low[k], high[k], thick], [low[k], high[n], thick * 0.5], [low[n], high[k], thick * 0.5], [high[k], high[n], thick * 0.5]);
      }
    }
  }
  // The arches between the legs
  for (let side = 0; side < 4; side++) {
    const turn = (x, y, z) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][side];
    const arch = (r, drop) => Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI, y = 13 + Math.sin(a) * r - drop;
      return turn(Math.cos(a) * r, y, at(y)[0] - 1);
    });
    const [outer, inner] = [arch(38, 0), arch(35, 0)];
    for (let i = 0; i < 20; i++) members.push([outer[i], outer[i + 1], 0.6], [inner[i], inner[i + 1], 0.45], [outer[i], inner[i + 1], 0.25], [inner[i], outer[i + 1], 0.25]);
  }
  lattice(g, p.iron, members);
  for (const [y, half, h] of [[57, 37, 4.4], [115, 20.6, 3.6], [276, 7.6, 3.4]]) {
    for (const s of [-1, 1]) for (const [w, d, x, z] of [[half * 2, 3.4, 0, s * (half - 1.7)], [3.4, half * 2, s * (half - 1.7), 0]]) box(g, p.iron, x, y - 1, z, w, h, d);
    box(g, p.iron, 0, y - 1.4, 0, half * 2, 0.7, half * 2);
    for (let k = -8; k <= 8; k++) for (const s of [-1, 1]) { box(g, p.shade, (k * half) / 8.8, y + 0.4, s * (half + 0.05), half / 14, h * 0.45, 0.15); box(g, p.shade, s * (half + 0.05), y + 0.4, (k * half) / 8.8, 0.15, h * 0.45, half / 14); }
  }
  box(g, p.iron, 0, 279, 0, 10, 7, 10);
  cylinder(g, p.iron, 0, 286, 0, 2.6, 4, 9, 12);
  cylinder(g, p.iron, 0, 295, 0, 0.5, 1.1, 35, 8);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, p.limestone, x * 50, 0, z * 50, 27, 3.2, 27);
}

// The Arc de Triomphe, 50 m high, its great arch along z
function arc(g, p) {
  const shape = new THREE.Shape();
  shape.moveTo(-22.4, 0); shape.lineTo(-7.3, 0); shape.lineTo(-7.3, 21.8);
  shape.absarc(0, 21.8, 7.3, Math.PI, 0, true);
  shape.lineTo(7.3, 0); shape.lineTo(22.4, 0); shape.lineTo(22.4, 37); shape.lineTo(-22.4, 37);
  mesh(g, new THREE.ExtrudeGeometry(shape, { depth: 22, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -11), p.limestone);
  box(g, p.limestone, 0, 37, 0, 47, 1.8, 24.4);
  box(g, p.relief, 0, 33.6, 0, 45.2, 2.6, 22.5);
  box(g, p.limestone, 0, 38.8, 0, 43.6, 9.6, 21);
  box(g, p.limestone, 0, 48.4, 0, 45, 1.5, 22.6);
  for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) box(g, p.relief, i * 3.3, 41, s * 10.6, 2.1, 5, 0.4);
  // The passage across it, and the groups of figures on the piers
  for (const s of [-1, 1]) {
    box(g, p.shade, s * 22.45, 0, 0, 0.2, 14.5, 8.4);
    const lunette = mesh(g, new THREE.CircleGeometry(4.2, 20, 0, Math.PI).rotateY((s * Math.PI) / 2), p.shade, s * 22.56, 14.5, 0);
    lunette.castShadow = false;
    for (const x of [-14.9, 14.9]) {
      box(g, p.limestone, x, 0, s * 11.8, 9.6, 7, 2);
      for (let k = 0; k < 5; k++) cylinder(g, p.relief, x + (k - 2) * 1.5, 7, s * (11.7 + (k % 2) * 0.5), 0.45, 1, 6 + (k % 3) * 1.7, 7);
      box(g, p.relief, x, 21, s * 11.15, 9, 5, 0.5);
    }
  }
}

// Notre-Dame, its west front at -x
function notreDame(g, p) {
  const body = (x, z, w, d, h) => box(g, p.limestone, x, 0, z, w, h, d);
  body(8, 0, 112, 41, 12);
  body(6, 0, 108, 14, 34);
  body(12, 0, 14, 48, 34);
  // Lead roofs over the nave and the transepts
  const gable = (w, d, x, z, y, h, turned) => {
    const s = new THREE.Shape();
    s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h);
    const m = mesh(g, new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), p.lead, x, y, z);
    m.rotation.y = turned ? 0 : Math.PI / 2;
  };
  gable(108, 14.6, 6, 0, 34, 10);
  gable(48, 14.6, 12, 0, 34, 10, true);
  const apse = cylinder(g, p.limestone, 60, 0, 0, 7, 7, 34, 10);
  apse.receiveShadow = true;
  mesh(g, new THREE.ConeGeometry(7.4, 10, 10), p.lead, 60, 39, 0);
  cylinder(g, p.limestone, 62, 0, 0, 20.4, 20.4, 12, 14);
  // The west front: two square towers, three portals, the gallery and the rose
  for (const s of [-1, 1]) {
    box(g, p.limestone, -54, 0, s * 13.8, 14, 69, 13.4);
    for (const y of [15, 21, 34, 45, 67]) box(g, p.relief, -54, y, s * 13.8, 15, 1.1, 14.4);
    for (const dz of [-2.6, 2.6]) {
      box(g, p.shade, -61.05, 47.5, s * 13.8 + dz, 0.2, 17.5, 2.7);
      box(g, p.shade, -54 + dz, 47.5, s * 20.55, 2.7, 17.5, 0.2);
    }
    for (const dz of [-6.2, 6.2]) for (const dx of [-6.4, 6.4]) box(g, p.limestone, -54 + dx, 0, s * 13.8 + dz, 2, 69, 2);
  }
  box(g, p.limestone, -54, 0, 0, 13.4, 45, 15);
  box(g, p.shade, -61.1, 36, 0, 0.3, 7.5, 40);
  for (let i = -10; i <= 10; i++) {
    cylinder(g, p.relief, -61.5, 36, i * 2, 0.22, 0.28, 7.5, 8);
    if (i < 10) mesh(g, new THREE.TorusGeometry(1, 0.22, 6, 12, Math.PI).rotateY(-Math.PI / 2), p.relief, -61.5, 42.5, i * 2 + 1);
  }
  for (const z of [-13.8, 0, 13.8]) {
    for (const s of [-1, 1]) {
      for (const r of [3.2, 3.9, 4.6]) {
        cylinder(g, p.relief, -61.5, 0, z + s * r, 0.24, 0.28, 8, 8);
        tube(g, p.relief, [[-61.5, 8, z + s * r], [-61.5, 8 + r * 0.85, z + s * r * 0.65], [-61.5, 8 + r * 1.5, z]], 0.25, 10);
      }
      if (z) box(g, p.shade, -61.2, 23, z + s * 1.7, 0.3, 8.6, 2.2);
    }
    box(g, p.shade, -61.1, 0, z, 0.3, 8, 5.6);
    mesh(g, new THREE.CircleGeometry(2.8, 16, 0, Math.PI).rotateY(-Math.PI / 2).scale(1, 1.5, 1), p.shade, -61.28, 8, z);
  }
  for (let i = -13; i <= 13; i++) box(g, p.relief, -61.3, 16.3, i * 1.5, 0.6, 4, 0.8);
  mesh(g, new THREE.RingGeometry(4.9, 5.7, 32).rotateY(-Math.PI / 2), p.relief, -61.2, 28.5, 0);
  const rose = new THREE.MeshStandardNodeMaterial({ color: 0x24324a, roughness: 0.4 });
  rose.emissiveNode = color(0x7fa0ff).mul(smoothstep(0.6, 1.2, cityUniforms.uInteriorGlow)).mul(0.35);
  mesh(g, new THREE.CircleGeometry(4.9, 32).rotateY(-Math.PI / 2), rose, -61.12, 28.5, 0);
  for (let i = 0; i < 12; i++) beam(g, p.relief, [-61.2, 28.5, 0], [-61.2, 28.5 + Math.sin(i * 0.524) * 4.9, Math.cos(i * 0.524) * 4.9], 0.14);
  for (const s of [-1, 1]) {
    mesh(g, new THREE.CircleGeometry(5, 32).rotateY(s > 0 ? 0 : Math.PI), rose, 12, 23, s * 24.1);
    // Flying buttresses down both sides
    for (let i = 0; i < 12; i++) {
      const x = -40 + i * 8.6;
      if (Math.abs(x - 12) < 8) continue;
      box(g, p.limestone, x, 0, s * 21.5, 1.4, 20, 3.4);
      mesh(g, new THREE.ConeGeometry(1.1, 4, 4), p.relief, x, 22, s * 21.5);
      tube(g, p.limestone, [[x, 18, s * 21], [x, 23, s * 15], [x, 27, s * 7.4]], 0.65, 8);
      box(g, p.shade, x + 4.3, 15, s * 7.05, 3, 15, 0.2);
      box(g, p.shade, x + 4.3, 3, s * 20.55, 3, 7, 0.2);
    }
  }
  mesh(g, new THREE.ConeGeometry(2.6, 50, 8), p.lead, 12, 69, 0);
  cylinder(g, p.lead, 12, 40, 0, 2.4, 3, 6, 8);
  cylinder(g, p.gold, 12, 93.6, 0, 0.1, 0.3, 3, 6);
}

// The pyramid of the Louvre: glass in a net of steel
function pyramid(g) {
  const glass = new THREE.MeshStandardNodeMaterial({ metalness: 0.55, roughness: 0.1 });
  const p = positionLocal;
  const along = mix(p.x, p.z, step(abs(p.z), abs(p.x))); // each side's own
  const [a, b] = [1, -1].map((way) => along.mul(way).add(p.y.mul(0.82)).div(2.4));
  const line = (v) => smoothstep(0.06, 0.03, abs(fract(v).sub(0.5))).mul(smoothstep(0.9, 0.3, fwidth(v)));
  const net = max(line(a), line(b)).toVar();
  glass.colorNode = Fn(() => mix(color(0x7f99a4), color(0xd5dadc), net))();
  glass.emissiveNode = Fn(() => color(0xffcf86).mul(smoothstep(0.5, 1.2, cityUniforms.uInteriorGlow)).mul(net.oneMinus().mul(0.6)))();
  glass.roughnessNode = mix(float(0.08), float(0.4), net);
  mesh(g, new THREE.ConeGeometry(17.7 * Math.SQRT2, 21.6, 4, 1).rotateY(Math.PI / 4).toNonIndexed(), glass, 0, 10.8, 0);
}

// The obelisk of Luxor, 23 m on its pedestal
function obelisk(g, p) {
  box(g, p.limestone, 0, 0, 0, 9, 1, 9);
  box(g, p.granite, 0, 1, 0, 3.6, 4.6, 3.6);
  mesh(g, new THREE.CylinderGeometry(1.1, 1.75, 20, 4, 1).rotateY(Math.PI / 4), p.granite, 0, 15.6, 0);
  mesh(g, new THREE.ConeGeometry(1.12, 2.4, 4).rotateY(Math.PI / 4), p.gold, 0, 26.8, 0);
  for (const x of [-4.2, 4.2]) for (const z of [-4.2, 4.2]) cylinder(g, p.lead, x, 1, z, 0.1, 0.12, 1.3, 8);
}

// The gilded dome of the Invalides, 107 m
function invalides(g, p) {
  box(g, p.limestone, 0, 0, 0, 54, 24, 54);
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) for (const y of [3, 14]) { box(g, p.shade, i * 7, y, s * 27.05, 2.4, 6.5, 0.2); box(g, p.shade, s * 27.05, y, i * 7, 0.2, 6.5, 2.4); }
  box(g, p.limestone, 0, 24, 0, 56, 1.3, 56);
  cylinder(g, p.limestone, 0, 25, 0, 17, 18, 18, 40);
  for (let i = 0; i < 20; i++) { const a = (i * Math.PI) / 10; for (const o of [-0.05, 0.05]) cylinder(g, p.limestone, Math.cos(a + o) * 18.6, 25, Math.sin(a + o) * 18.6, 0.6, 0.7, 14, 8); }
  cylinder(g, p.limestone, 0, 39, 0, 20, 20, 1.4, 40);
  cylinder(g, p.limestone, 0, 43, 0, 15.6, 16, 9, 40);
  const profile = [[15.4, 52], [15.3, 58], [13.8, 65], [10.8, 71], [6.6, 75.4], [3, 77]];
  lathe(g, p.lead, profile, 48);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    for (const o of [-0.13, 0, 0.13]) tube(g, p.gold, profile.map(([r, y]) => [Math.cos(a + o) * (r + 0.1), y, Math.sin(a + o) * (r + 0.1)]), o ? 0.7 : 1.1, 14);
  }
  cylinder(g, p.gold, 0, 76.6, 0, 3.8, 4.2, 1.4, 16);
  for (let i = 0; i < 8; i++) cylinder(g, p.gold, Math.cos(i * 0.785) * 2.6, 78, Math.sin(i * 0.785) * 2.6, 0.32, 0.36, 9, 8);
  cylinder(g, p.gold, 0, 87, 0, 3.4, 3.4, 0.8, 16);
  mesh(g, new THREE.ConeGeometry(2.1, 17, 8), p.gold, 0, 96, 0);
  cylinder(g, p.gold, 0, 104, 0, 0.12, 0.2, 3, 6);
}

const SITES = [
  [eiffel, 48.85837, 2.29448, Math.PI / 4, [[-50, -50, 13.5, 13.5, 57], [50, -50, 13.5, 13.5, 57], [-50, 50, 13.5, 13.5, 57], [50, 50, 13.5, 13.5, 57], [0, 0, 36, 36, 115, 56], [0, 0, 17, 17, 190, 115], [0, 0, 7, 7, 330, 190]]],
  [arc, 48.87379, 2.29503, facing(48.8656, 2.3212), [[-14.9, 0, 7.6, 11, 50], [14.9, 0, 7.6, 11, 50], [0, 0, 22.4, 11, 50, 29]]],
  [notreDame, 48.85296, 2.34990, -0.42, [[8, 0, 58, 21, 34], [-54, 0, 7.5, 21, 69]]],
  [pyramid, 48.86101, 2.33582, -0.46, [[0, 0, 17.5, 17.5, 9]]],
  [obelisk, 48.86548, 2.32113, 0.4, [[0, 0, 4.5, 4.5, 24]]],
  [invalides, 48.85502, 2.31251, 0.02, [[0, 0, 27, 27, 25], [0, 0, 17, 17, 76]]]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());
