import * as THREE from 'three/webgpu';
import { positionWorld, color, sin, smoothstep } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCurtainWallMaterial, createPreWarBuildingMaterial, cityUniforms, noise2D } from '../../../engine/city/tsl-materials.js';
import { mesh, box, cylinder, beam, tube, lathe, sign, canvasMaterial, batchStatic } from './modelling.js';

// Seattle's landmarks at their mapped places (tools/city/cities/seattle.mjs leaves out what stands there), after
// treycausey/slop-seattle (MIT)

// A plain surface with the unevenness of its material
function surface(tint, metalness = 0, { roughness = 0.72, grain = 0.16, planks = false, floodlit = 0 } = {}) {
  const material = new THREE.MeshStandardNodeMaterial({ metalness, roughness });
  const p = positionWorld;
  let tone = noise2D(p.xz.add(p.y).mul(0.9)).mul(grain).add(1 - grain / 2);
  if (planks) tone = tone.mul(sin(p.x.mul(18)).mul(0.08).add(0.92));
  material.colorNode = color(tint).mul(tone);
  if (floodlit) material.emissiveNode = color(0xfff0da).mul(smoothstep(0.6, 1.3, cityUniforms.uInteriorGlow)).mul(floodlit);
  return material;
}

const createPalette = () => ({
  limestone: surface(0xd9d3bf),
  white: surface(0xe2e4d9, 0.25, { roughness: 0.45, grain: 0.06, floodlit: 0.16 }),
  steel: surface(0x818c8b, 0.7, { roughness: 0.4 }),
  dark: surface(0x263038, 0.5, { roughness: 0.5 }),
  copper: surface(0x5b8b73, 0.4, { grain: 0.4 }),
  timber: surface(0x887458, 0, { planks: true }),
  roof: surface(0x884c3d, 0.1),
  blueRoof: surface(0x9caeba, 0.4),
  concrete: surface(0xaaa99c),
  leaf: surface(0x315d41, 0, { grain: 0.5 })
});

function needle(g, p) {
  const glass = createCurtainWallMaterial({
    glassTint: 0x31525c,
    windowWidth: 1.25,
    floorHeight: 5.4,
  });
  // Three paired, inward-curving legs, a narrow elevator core, and a lenticular saucer.
  for (let i = 0; i < 3; i++)
    for (const side of [-1, 1]) {
      const a = (i * Math.PI * 2) / 3,
        rad = (r, y, s = side * 0.8) => [
          Math.cos(a) * r + Math.sin(a) * s,
          y,
          Math.sin(a) * r - Math.cos(a) * s,
        ];
      tube(
        g,
        p.white,
        [rad(16, 0), rad(9, 53), rad(3.4, 103), rad(6.3, 130), rad(12.5, 149)],
        0.95,
        40,
      );
      beam(g, p.steel, rad(3.4, 100), rad(6.3, 130), 0.18);
    }
  cylinder(g, p.dark, 0, 4, 0, 1.45, 1.8, 143, 12);
  box(g, p.white, 1.8, 2, 0, 1.1, 145, 1.1);
  box(g, p.white, -1.8, 2, 0, 1.1, 145, 1.1);
  cylinder(g, p.copper, 0, 68, 0, 1.9, 1.9, 4, 12);
  lathe(g, p.white, [
    [0, 146.5],
    [8, 146.5],
    [13, 148],
    [18, 151],
    [20.5, 152],
    [21, 153],
    [19, 154],
    [0, 154],
  ]);
  cylinder(g, glass, 0, 153, 0, 18.5, 18.5, 7.2, 64);
  lathe(
    g,
    p.white,
    [
      [0, 160.2],
      [20.4, 160.2],
      [21.4, 161],
      [20.8, 162],
      [17, 164.5],
      [10, 166.7],
      [0, 167.3],
    ],
    64,
  );
  lathe(
    g,
    p.white,
    [
      [0, 166.4],
      [2.3, 166.4],
      [1.4, 173],
      [0.65, 180],
      [0, 184],
    ],
    24,
  );
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      x = Math.cos(a) * 18.8,
      z = Math.sin(a) * 18.8;
    beam(g, p.steel, [x, 153, z], [x, 160.2, z], 0.095);
    // Outer observation deck balustrade and its uninterrupted handrail.
    beam(g, p.steel, [x * 1.08, 152.7, z * 1.08], [x * 1.08, 154, z * 1.08], 0.04);
    beam(
      g,
      p.white,
      [Math.cos(a) * 20.4, 160.4, Math.sin(a) * 20.4],
      [Math.cos(a) * 20.4, 161.6, Math.sin(a) * 20.4],
      0.07,
    );
  }
  mesh(g, new THREE.TorusGeometry(20.3, 0.065, 4, 96), p.steel, 0, 154, 0).rotation.x = Math.PI / 2;
  cylinder(g, p.concrete, 0, 0, 0, 22, 24, 1, 48);
  cylinder(g, glass, 0, 1, 0, 17, 20, 4.5, 48);
  sign(g, 'SPACE NEEDLE', 0, 4, 20.2, 14, '#293c40');
}

function market(g, p) {
  const brick = createPreWarBuildingMaterial({
    stoneColor: 0xac8b71,
    windowWidth: 3.2,
    floorHeight: 3.1,
    seed: 84,
  });
  box(g, brick, 0, 0, -3, 44, 9.4, 20);
  box(g, p.roof, 0, 9.4, -3, 45.5, 0.5, 21.5);
  // Open arcade, timber stalls, striped awnings, glazed clerestory and produce crates.
  const awning = canvasMaterial(128, 128, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#e0d5b6' : '#3a634b';
      c.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  for (let x = -17.2; x <= 17.3; x += 8.6) {
    box(g, p.dark, x, 0, 10, 6.4, 5.2, 0.4);
    box(g, p.limestone, x - 3.5, 0, 11.2, 0.8, 6, 0.9);
    const cover = box(g, awning, x, 5.5, 14.2, 7.8, 0.22, 5);
    cover.rotation.x = 0.12;
    box(g, p.timber, x, 0.7, 13.7, 5, 1.05, 1.6);
    // A shaded market stall has depth, stock and shelf edges rather than a featureless black opening.
    box(g,p.timber,x,1.4,10.45,5.8,.14,.6);
    box(g,p.timber,x,3.4,10.45,5.8,.14,.6);
    for(const dx of [-2.4,-1.2,0,1.2,2.4]){
      box(g,(Math.round(x*10)+Math.round(dx*10))%3?p.copper:p.roof,x+dx,1.6,10.55,.7,.7,.45);
      box(g,p.limestone,x+dx,3.6,10.55,.5,.55,.35);
    }
    for(const dx of [-2.8,2.8])box(g,p.timber,x+dx,.2,10.5,.12,4.8,.7);
    for (let j = 0; j < 3; j++) {
      box(g, p.timber, x - 1.65 + j * 1.65, 1.75, 13.7, 1.5, 0.15, 1.4);
      for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
        const fruit = mesh(g, new THREE.IcosahedronGeometry(0.16, 0), j % 2 ? p.leaf : p.roof,
          x - 2.15 + j * 1.65 + col * 0.33, 1.98, 13.3 + row * 0.34);
        fruit.scale.y = 0.8;
      }
    }
  }
  const neon = canvasMaterial(
    1024,
    400,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 128px sans-serif';
      for (const [text, y] of [
        ['PUBLIC MARKET', 115],
        ['CENTER', 292],
      ]) {
        c.shadowColor = '#ff3b21';
        c.shadowBlur = 10;
        c.strokeStyle = '#872d24';
        c.lineWidth = 9;
        c.strokeText(text, w / 2, y, w - 30);
        c.shadowBlur = 0;
        c.strokeStyle = '#ff6b45';
        c.lineWidth = 3;
        c.strokeText(text, w / 2, y, w - 30);
      }
    },
    { transparent: true, glow: true },
  );
  const frame = new THREE.Group();
  g.add(frame);
  frame.position.set(0, 13.2, 6.5);
  frame.scale.setScalar(0.72);
  mesh(frame, new THREE.PlaneGeometry(44, 17.2), neon, 0, 4, 0);
  for (const x of [-24, 24]) {
    beam(frame, p.dark, [x, -6, -0.5], [x, 14, -0.5], 0.15);
    beam(frame, p.dark, [x, -5, -5], [x, 13, -0.5], 0.1);
  }
  for (const y of [-3, 4, 11]) beam(frame, p.dark, [-24, y, -0.5], [24, y, -0.5], 0.13);
  const clock = canvasMaterial(
    512,
    512,
    (c, w, h) => {
      c.fillStyle = '#1e2828';
      c.beginPath();
      c.arc(w / 2, h / 2, 250, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#d84e37';
      c.lineWidth = 16;
      c.beginPath();
      c.arc(w / 2, h / 2, 227, 0, Math.PI * 2);
      c.stroke();
      c.font = 'bold 65px sans-serif';
      c.fillStyle = '#f4e4c1';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) {
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        c.fillText(String(i), 256 + Math.cos(a) * 169, 256 + Math.sin(a) * 169);
      }
      c.strokeStyle = '#ec6a45';
      c.lineCap = 'round';
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(256, 256);
      c.lineTo(185, 183);
      c.moveTo(256, 256);
      c.lineTo(355, 198);
      c.stroke();
    },
    { glow: true },
  );
  mesh(frame, new THREE.CircleGeometry(5.6, 64), clock, 30, 5, 0.15);
  sign(g, 'PIKE PLACE MARKET', 0, 7.4, 7.2, 24, '#304e42');
  // Bronze pig silhouette at the arcade entrance, built from primitives.
  const bronze = new THREE.MeshStandardNodeMaterial({
    color: 0x8b7550,
    metalness: 0.7,
    roughness: 0.42,
  });
  const pig = mesh(g, new THREE.SphereGeometry(0.65, 12, 8), bronze, 11, 1, 16);
  pig.scale.set(1.5, 0.8, 0.7);
  mesh(g, new THREE.SphereGeometry(0.35, 10, 8), bronze, 12, 1.2, 16);
  for (const x of [10.5, 11.5])
    for (const z of [15.7, 16.3]) cylinder(g, bronze, x, 0.1, z, 0.09, 0.1, 0.7, 6);
}

function wheel(g, p, animations) {
  for (const z of [-4, 4])
    for (const x of [-14, 14]) beam(g, p.white, [x, 0, z * 2], [0, 28, z], 0.72);
  const rotor = new THREE.Group();
  rotor.position.y = 28;
  rotor.userData.dynamic = true;
  g.add(rotor);
  for (const z of [-2.1, 2.1]) {
    mesh(rotor, new THREE.TorusGeometry(25, 0.25, 6, 96), p.white, 0, 0, z);
    for (let i = 0; i < 42; i++) {
      const a = (i * Math.PI * 2) / 42;
      beam(rotor, p.white, [0, 0, z], [Math.cos(a) * 25, Math.sin(a) * 25, z], 0.09);
    }
  }
  cylinder(g, p.white, 0, 25, 0, 1.3, 1.3, 6, 16).rotation.x = Math.PI / 2;
  // One instanced draw per cabin layer; translation follows the wheel but cabins stay upright.
  const shell = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 2.6, 2.8), p.white, 42);
  const glass = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.54, 1.45, 2.84),
    new THREE.MeshStandardNodeMaterial({ color: 0x345363, metalness: 0.55, roughness: 0.22 }),
    42,
  );
  shell.userData.dynamic = glass.userData.dynamic = true;
  g.add(shell, glass);
  const dummy = new THREE.Object3D();
  const update = (t) => {
    const turn = t * 0.025;
    rotor.rotation.z = turn;
    for (let i = 0; i < 42; i++) {
      const a = (i * Math.PI * 2) / 42 + turn;
      dummy.position.set(Math.cos(a) * 25, 28 + Math.sin(a) * 25 - 1.5, 0);
      dummy.updateMatrix();
      shell.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.2;
      dummy.updateMatrix();
      glass.setMatrixAt(i, dummy.matrix);
    }
    shell.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    rotor.updateMatrixWorld();
  };
  update(0);
  animations.push(update);
  batchStatic(rotor);
}

function roundedTower(g, mat, x, z, w, d, height, r = 6) {
  const s = new THREE.Shape(),
    a = -w / 2,
    b = -d / 2;
  s.moveTo(a + r, b);
  s.lineTo(a + w - r, b);
  s.quadraticCurveTo(a + w, b, a + w, b + r);
  s.lineTo(a + w, b + d - r);
  s.quadraticCurveTo(a + w, b + d, a + w - r, b + d);
  s.lineTo(a + r, b + d);
  s.quadraticCurveTo(a, b + d, a, b + d - r);
  s.lineTo(a, b + r);
  s.quadraticCurveTo(a, b, a + r, b);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  return mesh(g, geo, mat, x, 0, z);
}
function columbia(g, p) {
  const glass = createCurtainWallMaterial({
    glassTint: 0x172c37,
    frameTint: 0x161c22,
    windowWidth: 2.35,
    floorHeight: 3.7,
    reflectivity: 0.86,
    seed: 172,
  });
  for (const [x, z, w, d, h] of [
    [-19, 3, 31, 48, 284],
    [4, 0, 31, 48, 273],
    [25, -3, 24, 48, 258],
  ]) {
    roundedTower(g, glass, x, z, w, d, h, 8);
    box(g, p.dark, x, h, z, w - 3, 1.5, d - 3);
    for (let y = 15; y < h - 4; y += 3.7)
      roundedTower(g, p.dark, x, z, w + 0.08, d + 0.08, 0.13, 8).position.y = y;
  }
  box(g, p.dark, 1, 0, 0, 78, 14, 60);
  sign(g, 'COLUMBIA CENTER', -5, 7, 30.2, 28, '#263334');
}
function smith(g, p) {
  const terra = createPreWarBuildingMaterial({
    stoneColor: 0xe3ddc7,
    trimColor: 0xbdb49c,
    windowWidth: 2.3,
    floorHeight: 3.2,
    windowRatioX: 0.46,
    seed: 108,
  });
  box(g, p.concrete, 0, 0, 0, 39, 6, 35);
  box(g, terra, 0, 6, 0, 39, 28, 35);
  box(g, terra, 0, 34, 0, 24, 82, 25);
  for (const y of [6, 31.5, 34, 110, 115.5, 119])
    box(g, p.limestone, 0, y, 0, y < 35 ? 41 : 27, 1.4, y < 35 ? 37 : 28);
  for (const side of [-1, 1]) for (let x = -10; x <= 10; x += 5)
    box(g, p.limestone, x, 35, side * 12.6, 0.38, 75, 0.3);
  box(g, p.dark, 0, 117, 0, 21, 6, 22);
  for (const x of [-12.5, 12.5])
    for (let z = -11; z <= 11; z += 4.4) box(g, p.limestone, x, 116, z, 0.85, 7.5, 0.85);
  for (const z of [-13, 13])
    for (let x = -10; x <= 10; x += 4) box(g, p.limestone, x, 116, z, 0.85, 7.5, 0.85);
  box(g, p.limestone, 0, 123, 0, 27, 1.5, 28);
  const roof = cylinder(g, p.copper, 0, 124, 0, 0.6, 17.7, 15, 4);
  roof.rotation.y = Math.PI / 4;
  cylinder(g, p.limestone, 0, 138, 0, 1.2, 1.6, 2, 8);
  cylinder(g, p.copper, 0, 140, 0, 0, 1.4, 2, 8);
  sign(g, 'SMITH TOWER', 0, 5.4, 17.8, 21, '#71624d');
}

function spheres(g, p) {
  const glass = new THREE.MeshStandardNodeMaterial({
    color: 0x759e98,
    metalness: 0.42,
    roughness: 0.19,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const plants = [];
  for (const [x, r] of [
    [-24, 15],
    [0, 20],
    [25, 14],
  ]) {
    const geometry = new THREE.IcosahedronGeometry(r, 3);
    mesh(g, geometry, glass, x, r * 0.64, 0);
    const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r + 0.05, 2), 1).attributes.position;
    for (let i = 0; i < edges.count; i += 2) {
      const [q, s] = [i, i + 1].map((k) => [edges.getX(k) + x, edges.getY(k) + r * 0.64, edges.getZ(k)]);
      if (Math.max(q[1], s[1]) > 0) beam(g, p.white, q, s, 0.07);
    }
    // Pentagonal rosettes give the framework its distinctive organic character.
    const nodes = new THREE.IcosahedronGeometry(1, 0).attributes.position,
      seen = new Set();
    for (let i = 0; i < nodes.count; i++) {
      const n = new THREE.Vector3().fromBufferAttribute(nodes, i).normalize(),
        key = n
          .toArray()
          .map((v) => v.toFixed(2))
          .join(':');
      if (seen.has(key) || n.y < -0.4) continue;
      seen.add(key);
      const tangent = new THREE.Vector3(0, 1, 0).cross(n).normalize();
      if (tangent.length() < 0.1) tangent.set(1, 0, 0);
      const bitangent = n.clone().cross(tangent);
      const pts = [];
      for (let j = 0; j <= 5; j++) {
        const a = (j * Math.PI * 2) / 5;
        pts.push(
          n
            .clone()
            .multiplyScalar(0.96)
            .addScaledVector(tangent, Math.cos(a) * 0.25)
            .addScaledVector(bitangent, Math.sin(a) * 0.25)
            .normalize()
            .multiplyScalar(r + 0.18)
            .add(new THREE.Vector3(x, r * 0.64, 0))
            .toArray(),
        );
      }
      for (let j = 1; j < pts.length; j++) beam(g, p.white, pts[j - 1], pts[j], 0.09);
    }
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4,
        rad = (j % 4) * r * 0.17,
        y = 2 + (j % 3) * 2.5;
      const leaf = new THREE.SphereGeometry(r * 0.22, 7, 5);
      leaf.translate(x + Math.cos(a) * rad, y + 3, Math.sin(a) * rad);
      plants.push(leaf);
    }
    box(g, p.concrete, x, 0, 0, r * 1.6, 1.5, r * 1.5);
  }
  mesh(g, mergeGeometries(plants), p.leaf);
  plants.forEach((g) => g.dispose());
  sign(g, 'THE SPHERES', 0, 2, 16, 14, '#425f4f');
}

function stadium(g, p) {
  const field = canvasMaterial(512, 1024, (c, w, h) => {
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#355f3d' : '#3b6a42';
      c.fillRect(0, (i * h) / 12, w, h / 12);
    }
    c.fillStyle = '#173c55';
    c.fillRect(0, 0, w, 85);
    c.fillRect(0, h - 85, w, 85);
    c.strokeStyle = '#e3e4ce';
    c.lineWidth = 3;
    c.strokeRect(15, 14, w - 30, h - 28);
    for (let i = 1; i < 12; i++) {
      const y = (i * h) / 12;
      c.beginPath();
      c.moveTo(15, y);
      c.lineTo(w - 15, y);
      c.stroke();
    }
    c.fillStyle = '#e3e4ce';
    c.textAlign = 'center';
    c.font = 'bold 36px sans-serif';
    for (let i = 2; i < 11; i++) {
      const y = (i * h) / 12 + 13,
        n = String(Math.min(i - 1, 11 - i) * 10);
      c.fillText(n, 75, y);
      c.fillText(n, w - 75, y);
    }
    c.font = 'bold 54px sans-serif';
    c.fillText('SEATTLE', w / 2, 60);
    c.fillText('SEATTLE', w / 2, h - 27);
    for (let i = 1; i < 98; i++)
      for (const x of [w * 0.42, w * 0.58]) c.fillRect(x, (i * h) / 100, 10, 2);
  });
  const pitch = mesh(g, new THREE.PlaneGeometry(49, 110), field, 0, 1, 0);
  pitch.rotation.x = -Math.PI / 2;
  for (const end of [-1, 1]) {
    beam(g, p.white, [0, 1, end * 58], [0, 6, end * 58], 0.12);
    beam(g, p.white, [-2.8, 6, end * 58], [2.8, 6, end * 58], 0.1);
    for (const x of [-2.8, 2.8]) beam(g, p.white, [x, 6, end * 58], [x, 12, end * 58], 0.09);
  }
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 8; tier++)
      box(
        g,
        tier % 2 ? p.blueRoof : p.dark,
        side * (30 + tier * 4.2),
        2 + tier * 2.9,
        0,
        4.4,
        1.5,
        145 + tier * 5,
      );
    const rows = [];
    for (let j = 0; j <= 20; j++) {
      const z = -118 + (j * 236) / 20,
        y = 37 + 21 * Math.sin((Math.PI * j) / 20);
      rows.push([side * 66, y, z]);
    }
    for (const offset of [-2.5, 2.5])
      tube(
        g,
        p.white,
        rows.map(([x, y, z]) => [x + offset, y, z]),
        0.65,
        40,
      );
    for (let j = 1; j < rows.length; j++) {
      const [x, y, z] = rows[j],
        prev = rows[j - 1];
      beam(g, p.white, [x - 2.5, y, z], [x + 2.5, prev[1], prev[2]], 0.16);
      beam(g, p.white, [x - 2.5, y, z], [x + 2.5, y, z], 0.2);
      const roof = box(
        g,
        p.blueRoof,
        x,
        32 + 8 * Math.sin((Math.PI * j) / 20),
        z - 5.9,
        44,
        1,
        12.1,
      );
      roof.rotation.z = side * 0.1;
    }
    for (const z of [-92, -45, 0, 45, 92])
      beam(g, p.concrete, [side * 86, 0, z], [side * 86, 36, z], 1.3);
  }
  for (const z of [-100, 100]) {
    for (let i = 0; i < 5; i++)
      box(g, i % 2 ? p.dark : p.blueRoof, 0, 2 + i * 3, z + Math.sign(z) * i * 4, 60, 1.5, 5);
    box(g, p.dark, 0, 25, z, 48, 15, 2);
    sign(g, 'SEATTLE', 0, 32, z + Math.sign(z) * 1.1, 38, '#163a51');
  }
  sign(g, 'LUMEN FIELD', 0, 25, 123, 60, '#234a55');
}

// [model, latitude, longitude, turn, colliders: [x, z, half width, half depth, height] in the model's frame]
const SITES = [
  [needle, 47.62051, -122.3493, 0, [[0, 0, 13, 13, 6], [0, 0, 4.5, 4.5, 146], [0, 0, 18, 18, 167, 146]]],
  [market, 47.60895, -122.34055, 2.1, [[0, -3, 22, 10, 10]]],
  [wheel, 47.6062, -122.34255, Math.PI / 2, [[-14, 8, 1, 1, 12], [14, 8, 1, 1, 12], [-14, -8, 1, 1, 12], [14, -8, 1, 1, 12]]],
  [columbia, 47.6046, -122.3306, 0.52, [[-19, 3, 15.5, 24, 284], [4, 0, 15.5, 24, 273], [25, -3, 12, 24, 258], [1, 0, 39, 30, 14]]],
  [smith, 47.6019, -122.3318, 0, [[0, 0, 19.5, 17.5, 34], [0, 0, 12, 12.5, 138]]],
  [spheres, 47.61575, -122.33935, 0.52, [[-24, 0, 13, 13, 22], [0, 0, 17, 17, 31], [25, 0, 12, 12, 21]]],
  [stadium, 47.5952, -122.3316, 0, [[-58, 0, 30, 95, 34], [58, 0, 30, 95, 34], [0, -112, 30, 14, 34], [0, 112, 30, 14, 34]]]
];

export function buildLandmarks(scene, { project }) {
  const group = new THREE.Group();
  group.name = 'Landmarks';
  const palette = createPalette();
  const animations = [], colliders = [], footprints = [];
  for (const [build, lat, lon, turn, boxes] of SITES) {
    const { x, z } = project(lat, lon);
    const model = new THREE.Group();
    build(model, palette, animations);
    model.position.set(x, 0.2, z);
    model.rotation.y = turn;
    group.add(model);
    batchStatic(model);
    const cs = Math.cos(turn), sn = Math.sin(turn);
    for (const [bx, bz, hx, hz, maxY, minY = 0] of boxes) {
      const cx = x + bx * cs + bz * sn, cz = z - bx * sn + bz * cs;
      const ex = Math.abs(cs) * hx + Math.abs(sn) * hz, ez = Math.abs(sn) * hx + Math.abs(cs) * hz;
      colliders.push({ minX: cx - ex, maxX: cx + ex, minZ: cz - ez, maxZ: cz + ez, minY, maxY, obb: { cx, cz, hx, hz, cs, sn } });
      if (minY) continue;
      footprints.push({ h: maxY, pts: [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => ({ x: cx + u * cs + v * sn, z: cz - u * sn + v * cs })) });
    }
  }
  scene.add(group);
  return { colliders, footprints, update: (elapsed) => animations.forEach((move) => move(elapsed)) };
}
