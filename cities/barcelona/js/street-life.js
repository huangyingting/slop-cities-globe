import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// What fills Barcelona's sidewalks between the trees: rows of parked scooters, café terraces under parasols and
// recycling containers, along the curbs. scene-culling.js draws only the ones nearby.

const STEP = 7.5; // m between the places along a curb where something may stand

function painted(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv');
  const { r, g: green, b } = new THREE.Color(hex);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, green, b], i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
const box = (w, h, d, x, y, z, hex, tilt = 0) => painted(new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), hex);
const rod = (r, length, x, y, z, hex, tilt = 0, sides = 6) => painted(new THREE.CylinderGeometry(r, r, length, sides).rotateX(tilt).translate(x, y, z), hex);

// White parts take the instance's colour. A scooter faces +z, 1.8 m long.
function scooterGeometry() {
  const wheel = (z) => [
    painted(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 10).rotateZ(Math.PI / 2).translate(0, 0.24, z), 0x17181a),
    painted(new THREE.CylinderGeometry(0.13, 0.13, 0.13, 6).rotateZ(Math.PI / 2).translate(0, 0.24, z), 0x9a9da0)
  ];
  return mergeGeometries([
    ...wheel(0.64), ...wheel(-0.6),
    box(0.3, 0.1, 0.55, 0, 0.36, 0.14, 0x2a2b2d), // footboard
    box(0.34, 0.36, 0.72, 0, 0.58, -0.48, 0xffffff), // body
    box(0.28, 0.12, 0.74, 0, 0.8, -0.42, 0x1c1c1e), // seat
    box(0.38, 0.62, 0.08, 0, 0.66, 0.44, 0xffffff, -0.22), // leg shield
    box(0.18, 0.08, 0.42, 0, 0.5, 0.64, 0xffffff), // front mudguard
    rod(0.035, 0.7, 0, 0.76, 0.52, 0x3a3c3f, -0.35, 4),
    box(0.62, 0.05, 0.05, 0, 1.06, 0.38, 0x222325), // handlebar
    box(0.24, 0.18, 0.14, 0, 1.0, 0.45, 0xffffff), // headlamp
    box(0.15, 0.09, 0.03, 0, 1.0, 0.53, 0xe8ecef),
    box(0.34, 0.28, 0.32, 0, 1.0, -0.82, 0x2b2c2f), // top case
    box(0.2, 0.07, 0.03, 0, 0.68, -0.85, 0xb3221c)
  ]);
}

function terraceGeometry() {
  const parts = [
    painted(new THREE.CylinderGeometry(0.36, 0.36, 0.035, 18).translate(0, 0.73, 0), 0xc9ccce),
    rod(0.03, 0.72, 0.0, 0.36, 0, 0x6f7376), painted(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 12).translate(0, 0.02, 0), 0x55585b)
  ];
  for (let i = 0; i < 4; i++) {
    const chair = mergeGeometries([
      box(0.42, 0.04, 0.42, 0, 0.45, 0.72, 0xb9bdc0), box(0.42, 0.42, 0.035, 0, 0.7, 0.93, 0xb9bdc0, 0.12),
      ...[[-0.18, 0.54], [0.18, 0.54], [-0.18, 0.9], [0.18, 0.9]].map(([x, z]) => rod(0.014, 0.45, x, 0.225, z, 0x8d9194, 0, 3))
    ]);
    parts.push(chair.rotateY((i * Math.PI) / 2 + Math.PI / 4));
  }
  return mergeGeometries(parts);
}

const parasolGeometry = () => mergeGeometries([
  painted(new THREE.ConeGeometry(1.75, 0.5, 8, 1, true).rotateY(Math.PI / 8).translate(0, 2.65, 0), 0xffffff),
  painted(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 8, 1, true).rotateY(Math.PI / 8).translate(0, 2.32, 0), 0xf2f2f2),
  rod(0.028, 2.8, 0, 1.4, 0, 0xd8d8d4), painted(new THREE.CylinderGeometry(0.26, 0.3, 0.1, 10).translate(0, 0.05, 0), 0x707274)
]);

const containerGeometry = () => mergeGeometries([
  box(1.5, 1.2, 1.15, 0, 0.78, 0, 0x6b7074), box(1.56, 0.06, 1.2, 0, 1.4, 0, 0x53575a),
  painted(new THREE.CylinderGeometry(0.6, 0.6, 1.5, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.55, 0.98).translate(0, 1.42, 0), 0xffffff),
  box(0.7, 0.2, 0.04, 0, 1.1, 0.59, 0xffffff), box(1.3, 0.16, 0.9, 0, 0.12, 0, 0x2b2d2f)
]);

const SCOOTERS = [0xe9e9e6, 0x1d1f22, 0x9b1c20, 0xb9bdc2, 0x24507c, 0xe9e9e6, 0x3a3d40, 0x1d1f22, 0x5f7a4a, 0xd8a21f].map((c) => new THREE.Color(c));
const PARASOLS = [0xece4d2, 0xa32a2a, 0xece4d2, 0x274b3c, 0xe8e8e6, 0x1f3a5c].map((c) => new THREE.Color(c));
const WASTE = [0xf0c419, 0x2064b0, 0x2e8b43, 0x7a4a24, 0x5b6064].map((c) => new THREE.Color(c)); // packaging, paper, glass, organic, rest

/**
 * `edges`: the curbs, { x, z, ux, uz, inX, inZ, length }: from (x, z) along (ux, uz), the sidewalk towards (inX, inZ).
 * `isFree(x, z, radius)`: on an open sidewalk, clear of trees & poles.
 */
export function createStreetLife({ edges, isFree, addFootprint, group }) {
  const places = { scooter: [], terrace: [], parasol: [], container: [] };
  const hash = (x, z, n) => {
    const s = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453;
    return s - Math.floor(s);
  };

  for (const e of edges) {
    const along = (s, inward) => [e.x + e.ux * s + e.inX * inward, e.z + e.uz * s + e.inZ * inward];
    const facing = Math.atan2(e.inX, e.inZ); // +z into the sidewalk
    for (let s = STEP; s < e.length - STEP; s += STEP) {
      const [x, z] = along(s, 1.3);
      const roll = hash(x, z, 1);
      if (roll < 0.13) {
        const row = 3 + Math.floor(hash(x, z, 2) * 5);
        for (let i = 0; i < row; i++) {
          const [px, pz] = along(s + (i - (row - 1) / 2) * 0.82, 1.15);
          if (!isFree(px, pz, 1.0)) continue;
          const lean = (hash(px, pz, 3) - 0.5) * 0.24;
          places.scooter.push({ x: px, z: pz, yaw: facing + Math.PI + 0.32 + lean, tint: SCOOTERS[Math.floor(hash(px, pz, 4) * SCOOTERS.length)] });
          addFootprint(px, pz, 1.5, 1.5, true);
        }
      } else if (roll < 0.2) {
        const tint = PARASOLS[Math.floor(hash(x, z, 5) * PARASOLS.length)];
        for (const at of [-2.1, 2.1]) {
          const [px, pz] = along(s + at, 2.0);
          if (!isFree(px, pz, 1.7)) continue;
          places.terrace.push({ x: px, z: pz, yaw: hash(px, pz, 6) * 3, tint: WASTE[4], plain: true });
          places.parasol.push({ x: px, z: pz, yaw: 0, tint });
          addFootprint(px, pz, 2.4, 2.4, true);
        }
      } else if (roll > 0.97) {
        for (let i = 0; i < WASTE.length; i++) {
          const [px, pz] = along(s + (i - 2) * 1.7, 0.95);
          if (!isFree(px, pz, 1.0)) continue;
          places.container.push({ x: px, z: pz, yaw: facing, tint: WASTE[i] });
          addFootprint(px, pz, 1.7, 1.5, true);
        }
      }
    }
  }

  const white = new THREE.Color(0xffffff);
  const material = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
  const cloth = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const models = {
    scooter: [scooterGeometry(), material, 120, new THREE.BoxGeometry(0.36, 0.95, 1.6).translate(0, 0.5, 0)],
    terrace: [terraceGeometry(), material, 100, null],
    parasol: [parasolGeometry(), cloth, 240, new THREE.ConeGeometry(1.75, 0.65, 6).translate(0, 2.55, 0)],
    container: [containerGeometry(), material, 200, new THREE.BoxGeometry(1.5, 1.7, 1.15).translate(0, 0.9, 0)]
  };
  const dummy = new THREE.Object3D();
  for (const [kind, [geometry, mat, cullDistance, shadow]] of Object.entries(models)) {
    const spots = places[kind];
    if (!spots.length) continue;
    const mesh = new THREE.InstancedMesh(geometry, mat, spots.length);
    mesh.name = `StreetLife_${kind}`;
    spots.forEach((spot, i) => {
      dummy.position.set(spot.x, 0.2, spot.z);
      dummy.rotation.set(0, spot.yaw, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, spot.plain ? white : spot.tint);
    });
    mesh.castShadow = !!shadow;
    mesh.userData.shadowStandIn = shadow; // a coarser shape for the shadow maps (scene-culling.js)
    mesh.receiveShadow = true;
    mesh.userData.cullDistance = cullDistance;
    group.add(mesh);
  }
}
