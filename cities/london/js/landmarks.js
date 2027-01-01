import * as THREE from 'three/webgpu';
import { Fn, abs, atan, color, float, fract, max, mix, positionLocal, smoothstep, fwidth } from 'three/tsl';
import { cityUniforms, createCurtainWallMaterial } from '../../../engine/city/tsl-materials.js';
import { mesh, box, cylinder, beam, tube, lathe, canvasMaterial, batchStatic } from '../../open-city/modelling.js';
import { surface, placeLandmarks, alongStreet } from '../../open-city/landmarks.js';

// London's landmarks at their mapped places (tools/city/cities/london.mjs leaves out what stands there)

const createPalette = () => ({
  stone: surface(0xd3c7a8, 0, { floodlit: 0.22, glow: 0xffd9a0 }),
  portland: surface(0xdbd8cc, 0, { floodlit: 0.26, glow: 0xffe9c8 }),
  shade: surface(0x5d5748),
  lead: surface(0x6f7c80, 0.3, { roughness: 0.5, floodlit: 0.12 }),
  slate: surface(0x3f474d),
  gold: surface(0xc79a3a, 0.7, { roughness: 0.35, floodlit: 0.4, glow: 0xffc860 }),
  white: surface(0xe9ecee, 0.3, { roughness: 0.4, floodlit: 0.35 }),
  blue: surface(0x6fa3c4, 0.2, { roughness: 0.45, floodlit: 0.3 }),
  steel: surface(0x8d969c, 0.6, { roughness: 0.4 })
});

const spire = (g, material, x, y, z, r, h, sides = 4) => {
  const m = mesh(g, new THREE.ConeGeometry(r, h, sides, 1).rotateY(Math.PI / sides), material, x, y + h / 2, z);
  return m;
};

function clockFace() {
  return canvasMaterial(512, 512, (c, w) => {
    c.fillStyle = '#b8923c';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#f7f0d2';
    c.beginPath();
    c.arc(256, 256, 232, 0, 7);
    c.fill();
    c.strokeStyle = c.fillStyle = '#1b2a45';
    c.lineWidth = 7;
    for (const r of [226, 172]) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
    c.font = '700 40px serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
      c.save();
      c.translate(256, 256);
      c.rotate((i * Math.PI) / 6);
      c.fillText(n, 0, -198);
      c.restore();
    });
    const hand = (angle, length, width) => {
      c.save();
      c.translate(256, 256);
      c.rotate(angle);
      c.fillRect(-width / 2, -length, width, length + 36);
      c.restore();
    };
    hand(5.4, 128, 20);
    hand(0.95, 206, 12);
  }, { glow: true });
}

// The Elizabeth Tower, 96 m, with the clock that everyone calls Big Ben
function bigBen(g, p) {
  const W = 12;
  box(g, p.stone, 0, 0, 0, W, 55, W);
  for (const side of [0, 1, 2, 3]) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;
    g.add(face);
    for (let i = -3; i <= 3; i++) box(face, p.stone, i * 1.62, 2, W / 2 + 0.12, 0.5, 52, 0.5);
    for (let i = -3; i < 3; i++) for (let k = 0; k < 6; k++) box(face, p.shade, (i + 0.5) * 1.62, 5 + k * 8.4, W / 2 + 0.03, 0.72, 6.2, 0.1);
    for (let k = 0; k <= 6; k++) box(face, p.stone, 0, 3 + k * 8.4, W / 2 + 0.2, W, 0.6, 0.6);
    mesh(face, new THREE.PlaneGeometry(8.6, 8.6), face.parent.userData.clock ??= clockFace(), 0, 61, W / 2 + 0.95);
    box(face, p.gold, 0, 66, W / 2 + 0.8, 12.6, 0.7, 0.5);
    for (let i = -3; i <= 3; i++) box(face, p.stone, i * 1.7, 67.2, W / 2 - 0.4, 0.55, 6, 0.7);
  }
  box(g, p.stone, 0, 55, 0, W + 1.7, 11.6, W + 1.7);
  for (const x of [-6.6, 6.6]) for (const z of [-6.6, 6.6]) { box(g, p.stone, x, 0, z, 1.5, 70, 1.5); spire(g, p.gold, x, 70, z, 0.9, 5); }
  box(g, p.shade, 0, 66.6, 0, 9, 6.6, 9);
  box(g, p.stone, 0, 73, 0, 12.6, 1, 12.6);
  const roof = (y, r0, r1, h) => mesh(g, new THREE.CylinderGeometry(r1, r0, h, 4, 1).rotateY(Math.PI / 4), p.slate, 0, y + h / 2, 0);
  roof(74, 8.6, 5, 8);
  box(g, p.gold, 0, 82, 0, 7.4, 0.6, 7.4);
  box(g, p.shade, 0, 82.6, 0, 5, 3.4, 5);
  for (const x of [-2.7, 2.7]) for (const z of [-2.7, 2.7]) box(g, p.gold, x, 82.6, z, 0.5, 3.6, 0.5);
  roof(86, 5, 0.3, 8);
  cylinder(g, p.gold, 0, 93.5, 0, 0.1, 0.16, 2.5, 6);
}

// The London Eye: 32 capsules on a wheel of 120 m, held by two legs leaning out from the bank
function londonEye(g, p, animations) {
  const wheel = new THREE.Group();
  wheel.userData.dynamic = true;
  const R = 60, Y = 70.5;
  wheel.position.y = Y;
  g.add(wheel);
  const rim = new THREE.Group();
  for (const [r, z, t] of [[R, 2.6, 0.4], [R, -2.6, 0.4], [R - 5.5, 0, 0.5]]) mesh(rim, new THREE.TorusGeometry(r, t, 6, 96), p.white, 0, 0, z);
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32, b = a + Math.PI / 64;
    const at = (r, angle, z) => [Math.cos(angle) * r, Math.sin(angle) * r, z];
    for (const z of [-2.6, 2.6]) beam(rim, p.white, at(R, a, z), at(R - 5.5, b, 0), 0.16);
    if (i % 2) continue;
    beam(rim, p.steel, at(1.8, a, i % 4 ? 4 : -4), at(R - 5.5, a, 0), 0.07);
  }
  const hub = mesh(rim, new THREE.CylinderGeometry(1.9, 1.9, 12, 20).rotateX(Math.PI / 2), p.white);
  hub.position.z = 2;
  wheel.add(rim);
  const pods = [], glass = new THREE.MeshStandardNodeMaterial({ color: 0x8fb2c4, metalness: 0.5, roughness: 0.12 });
  glass.emissiveNode = color(0xb8d8ff).mul(smoothstep(0.6, 1.2, cityUniforms.uInteriorGlow)).mul(0.5);
  const pod = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.9, 4, 6, 14).rotateX(Math.PI / 2), glass, 32);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    pods.push([Math.cos(a) * (R + 2.6), Math.sin(a) * (R + 2.6)]);
    pod.setMatrixAt(i, matrix.makeTranslation(...pods[i], 0));
  }
  pod.castShadow = pod.receiveShadow = true;
  wheel.add(pod);
  for (const x of [-22, 22]) beam(g, p.white, [x, 0, 26], [x * 0.06, Y, 6], 1.3);
  for (const x of [-20, 20]) beam(g, p.steel, [x, 0, 46], [x * 0.05, Y, 7], 0.18);
  box(g, p.steel, 0, -2, 4, 46, 3, 9);
  batchStatic(rim);
  animations.push((elapsed) => {
    wheel.rotation.z = elapsed * 0.012;
    wheel.updateMatrixWorld();
  });
}

// The Shard, 310 m: eight leaning planes of glass that never meet
function shard(g, p) {
  const glass = createCurtainWallMaterial({ glassTint: 0x6d8796, frameTint: 0xb8c4ca, windowWidth: 1.5, floorHeight: 3.9, litProbability: 0.5, warmth: 0.6, reflectivity: 0.95, seed: 23.7 });
  const plan = [[-27, -18], [-12, -29], [14, -27], [29, -13], [26, 14], [12, 28], [-16, 25], [-29, 10]];
  const tops = [286, 304, 279, 310, 290, 300, 272, 296];
  const position = [];
  plan.forEach((a, i) => {
    const b = plan[(i + 1) % 8], h = tops[i], t = 1 - h / 330, gap = 0.94;
    const lean = ([x, z]) => [x * t, h, z * t];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], near = ([x, z]) => [mid[0] + (x - mid[0]) * gap, mid[1] + (z - mid[1]) * gap];
    const [p0, p1] = [near(a), near(b)], [q0, q1] = [lean(near(a)), lean(near(b))];
    position.push(p0[0], 0, p0[1], ...q0, ...q1, p0[0], 0, p0[1], ...q1, p1[0], 0, p1[1]);
  });
  const planes = new THREE.BufferGeometry();
  planes.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  planes.computeVertexNormals();
  glass.side = THREE.DoubleSide;
  mesh(g, planes, glass);
  mesh(g, new THREE.CylinderGeometry(4, 27.5, 268, 8), p.steel, 0, 134, 0);
  for (let y = 246; y < 292; y += 5) box(g, p.steel, 0, y, 0, 9.5 - (y - 246) * 0.13, 0.4, 9.5 - (y - 246) * 0.13);
}

// 30 St Mary Axe, the Gherkin: dark spirals winding up through lozenges of glass
function gherkin(g) {
  const material = new THREE.MeshStandardNodeMaterial({ metalness: 0.6, roughness: 0.14 });
  const p = positionLocal, angle = atan(p.z, p.x).div(Math.PI * 2);
  const [a, b] = [1, -1].map((way) => angle.mul(18).add(p.y.mul(way / 22)));
  const line = (v, width) => smoothstep(width, width * 0.5, abs(fract(v).sub(0.5))).mul(smoothstep(0.8, 0.2, fwidth(v)));
  const spiral = smoothstep(0.2, 0.24, abs(fract(angle.mul(6).add(p.y.div(66))).sub(0.5)));
  const frame = max(line(a, 0.05), line(b, 0.05)).toVar();
  material.colorNode = Fn(() => mix(mix(color(0x11242e), color(0x6f97a6), spiral), color(0xdfe6e8), frame))();
  material.emissiveNode = Fn(() => {
    const lit = smoothstep(0.35, 0.75, fract(p.y.div(4).floor().mul(0.37).add(angle.mul(18).floor().mul(0.61))));
    return mix(color(0xffd89a), color(0xcfe6ff), 0.4).mul(lit).mul(spiral).mul(frame.oneMinus()).mul(smoothstep(0.5, 1.2, cityUniforms.uInteriorGlow)).mul(0.55);
  })();
  material.roughnessNode = mix(float(0.12), float(0.45), frame);
  const profile = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, y = t * 180;
    const r = t < 0.36 ? 24.5 + 4 * Math.sin((t / 0.36) * Math.PI / 2) : 28.5 * Math.sqrt(Math.max(0, 1 - ((t - 0.36) / 0.645) ** 2.25));
    profile.push([Math.max(r, 0.02), y]);
  }
  lathe(g, material, profile, 72);
}

// St Paul's: the nave and transepts under Wren's dome, two towers at the west front (-x)
function stPauls(g, p) {
  const wall = (x, z, w, d, h) => {
    box(g, p.portland, x, 0, z, w, h, d);
    box(g, p.portland, x, h, z, w + 1.4, 1, d + 1.4);
    box(g, p.portland, x, h * 0.5, z, w + 0.9, 0.8, d + 0.9);
    const windows = (n, along, at) => {
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5);
        for (const s of [-1, 1]) for (const y of [h * 0.12, h * 0.62]) {
          if (along) box(g, p.shade, x + t * w, y, z + s * (d / 2 + 0.08), 2.4, h * 0.27, 0.2);
          else box(g, p.shade, x + s * (w / 2 + 0.08), y, z + t * d, 0.2, h * 0.27, 2.4);
        }
      }
      return at;
    };
    windows(Math.round(w / 8), true);
    windows(Math.round(d / 9), false);
  };
  wall(0, 0, 150, 36, 30);
  wall(4, 0, 34, 74, 30);
  for (const s of [-1, 1]) {
    const roof = mesh(g, new THREE.CylinderGeometry(0.4, 9, 6, 4, 1).rotateY(Math.PI / 4).scale(5.4, 1, 1), p.lead, s * 40, 34, 0);
    roof.castShadow = false;
    // The west towers
    box(g, p.portland, -72, 0, s * 17, 13, 38, 13);
    cylinder(g, p.portland, -72, 38, s * 17, 5, 5.6, 13, 12);
    for (let i = 0; i < 8; i++) cylinder(g, p.portland, -72 + Math.cos(i * 0.785) * 5.6, 38, s * 17 + Math.sin(i * 0.785) * 5.6, 0.5, 0.55, 12, 8);
    cylinder(g, p.portland, -72, 51, s * 17, 6.2, 6.2, 1, 16);
    mesh(g, new THREE.SphereGeometry(4.6, 16, 8, 0, 7, 0, Math.PI / 2).scale(1, 1.3, 1), p.lead, -72, 52, s * 17);
    cylinder(g, p.gold, -72, 57.6, s * 17, 0.2, 1, 6, 8);
  }
  // The portico: two rows of paired columns under a pediment
  for (const [y, h, n] of [[1, 14, 6], [17, 12, 4]]) {
    for (let i = 0; i < n; i++) for (const o of [-0.9, 0.9]) cylinder(g, p.portland, -78.5, y, (i - (n - 1) / 2) * 5 + o, 0.62, 0.7, h, 12);
    box(g, p.portland, -77.5, y + h, 0, 5, 1.8, n * 5 + 3);
  }
  const pediment = mesh(g, new THREE.CylinderGeometry(0.1, 12, 6, 3, 1).rotateY(Math.PI / 2), p.portland, -77, 34.5, 0);
  pediment.scale.set(0.24, 1, 1);
  // The drum, its colonnade, the dome and lantern
  cylinder(g, p.portland, 4, 30, 0, 21, 21, 9, 40);
  cylinder(g, p.portland, 4, 39, 0, 16, 16.4, 16, 40);
  for (let i = 0; i < 32; i++) cylinder(g, p.portland, 4 + Math.cos((i * Math.PI) / 16) * 19, 39, Math.sin((i * Math.PI) / 16) * 19, 0.62, 0.7, 13, 8);
  cylinder(g, p.portland, 4, 52, 0, 20.4, 20.4, 1.6, 40);
  cylinder(g, p.portland, 4, 55, 0, 16, 16, 7, 40);
  const dome = lathe(g, p.lead, [[16.4, 62], [16.2, 68], [14.6, 75], [11.6, 81], [7.4, 85.6], [3.6, 87.6], [0, 88]], 48);
  dome.position.x = 4;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    tube(g, p.lead, [[16.5, 62], [16.3, 68], [14.7, 75], [11.7, 81], [7.5, 85.7], [3.7, 87.7]].map(([r, y]) => [4 + Math.cos(a) * r, y, Math.sin(a) * r]), 0.28, 14);
  }
  cylinder(g, p.gold, 4, 87.4, 0, 4.6, 4.6, 0.6, 20);
  cylinder(g, p.portland, 4, 88, 0, 2.5, 3.1, 10, 12);
  mesh(g, new THREE.SphereGeometry(2.4, 12, 8, 0, 7, 0, Math.PI / 2), p.lead, 4, 98, 0);
  cylinder(g, p.gold, 4, 100, 0, 0.16, 0.5, 7, 8);
  mesh(g, new THREE.SphereGeometry(1, 12, 8), p.gold, 4, 106, 0);
  box(g, p.gold, 4, 107, 0, 0.3, 3.6, 0.3);
  box(g, p.gold, 4, 108.6, 0, 0.3, 0.4, 2.2);
}

// Tower Bridge along z, the roadway running through both of its towers
function towerBridge(g, p) {
  for (const s of [-1, 1]) {
    const z = s * 41;
    box(g, p.stone, 0, -4, z, 31, 4.6, 24); // the pier in the river
    for (const x of [-1, 1]) box(g, p.stone, x * 8.6, 0, z, 6.4, 13, 15);
    box(g, p.stone, 0, 9.5, z, 23.6, 34, 15);
    for (const y of [13.6, 23, 32.4, 43]) box(g, p.portland, 0, y, z, 24.6, 0.9, 16);
    for (const face of [-1, 1]) {
      for (let i = -2; i <= 2; i++) for (const y of [15.6, 25, 34.4]) {
        box(g, p.shade, i * 3.6, y, z + face * 7.55, 1.7, 5.6, 0.16);
        if (Math.abs(i) < 2) {
          box(g, p.shade, face * 11.85, y, z + i * 3.8, 0.16, 5.6, 1.7);
          box(g, p.portland, face * 12, y, z + i * 3.8, 0.28, 5.6, 0.16);
          box(g, p.portland, face * 12, y - 0.3, z + i * 3.8, 0.6, 0.3, 2.2);
        }
      }
    }
    for (const x of [-11.4, 11.4]) for (const dz of [-7, 7]) {
      cylinder(g, p.stone, x, 0, z + dz, 1.9, 2.1, 49, 8);
      spire(g, p.slate, x, 49, z + dz, 2.2, 9, 8);
      cylinder(g, p.gold, x, 57.6, z + dz, 0.08, 0.14, 2.4, 6);
    }
    mesh(g, new THREE.CylinderGeometry(3.4, 13.4, 15, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.68), p.slate, 0, 51, z);
    spire(g, p.slate, 0, 58.4, z, 3.2, 6);
    cylinder(g, p.gold, 0, 64, z, 0.1, 0.2, 4, 6);
    // The chains, from the towers down to the banks
    for (const x of [-9.4, 9.4]) {
      const chain = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return [x, 33 - 27 * Math.sin((t * Math.PI) / 2) + 3 * t * t, z + s * (8 + t * 78)];
      });
      tube(g, p.blue, chain, 0.6, 40);
      tube(g, p.blue, chain.map(([a, y, c], i) => [a, y - 3.2 * Math.sin((i / 8) * Math.PI), c]), 0.42, 40);
      for (let i = 1; i < 16; i++) {
        const t = i / 16, y = 33 - 27 * Math.sin((t * Math.PI) / 2) + 3 * t * t, at = z + s * (8 + t * 78);
        beam(g, p.white, [x, 0.6, at], [x, y - 3.2 * Math.sin(t * Math.PI), at], 0.13);
      }
      box(g, p.blue, x, 0, z + s * 47, 0.5, 1.5, 78);
      for (let i = 1; i < 16; i++) beam(g, p.white, [x, 1.5, z + s * (8 + i * 5)], [x, 0.2, z + s * (3 + i * 5)], 0.11);
    }
    box(g, p.stone, -10.4, 0, z + s * 88, 5, 15, 8);
    box(g, p.stone, 10.4, 0, z + s * 88, 5, 15, 8);
  }
  // High up between the towers, and the parapets of the bascules
  for (const x of [-6, 6]) {
    box(g, p.white, x, 34, 0, 3.4, 0.7, 68);
    box(g, p.blue, x, 34.7, 0, 3.6, 0.5, 68);
    box(g, p.slate, x, 38.6, 0, 3.8, 0.6, 68);
    for (let k = -8; k <= 8; k++) {
      beam(g, p.white, [x - 1.7, 35, k * 4 - 2], [x - 1.7, 38.6, k * 4 + 2], 0.14);
      beam(g, p.white, [x + 1.7, 35, k * 4 + 2], [x + 1.7, 38.6, k * 4 - 2], 0.14);
    }
  }
  for (const x of [-9.4, 9.4]) box(g, p.blue, x, 0, 0, 0.5, 1.5, 68);
}

const SITES = [
  [bigBen, 51.50072, -0.12462, -0.36, [[0, 0, 7, 7, 96]]],
  [londonEye, 51.50332, -0.11955, Math.PI / 2 - 0.12, [[-22, 26, 1.6, 1.6, 20], [22, 26, 1.6, 1.6, 20], [0, 0, 65, 4, 113, 28], [0, 0, 49, 4, 135, 113], [0, 0, 49, 4, 28, 6]]],
  [shard, 51.50450, -0.08650, 0.2, [[0, 0, 29, 29, 120], [0, 0, 19, 19, 220, 120], [0, 0, 10, 10, 280, 220], [0, 0, 5, 5, 310, 280]]],
  [gherkin, 51.51447, -0.08030, 0, [[0, 0, 24, 24, 180]]],
  [stPauls, 51.51383, -0.09835, -0.16, [[0, 0, 75, 18.5, 32], [4, 0, 17.5, 37.5, 32], [-72, -17, 7, 7, 64], [-72, 17, 7, 7, 64], [4, 0, 20, 20, 88], [4, 0, 4.6, 4.6, 111, 88]]],
  [towerBridge, 51.50548, -0.07536, alongStreet, [[-8.6, -41, 3.2, 8, 50], [8.6, -41, 3.2, 8, 50], [-8.6, 41, 3.2, 8, 50], [8.6, 41, 3.2, 8, 50], [0, -41, 12, 8, 58, 9.5], [0, 41, 12, 8, 58, 9.5], [0, 0, 8, 34, 39.2, 34], [0, -41, 3.2, 3.2, 68, 58], [0, 41, 3.2, 3.2, 68, 58]]]
];
export const buildLandmarks = (scene, config) => placeLandmarks(scene, config, SITES, createPalette());
