import * as THREE from 'three/webgpu';
import { color, mix, smoothstep, uniform, attribute, texture, uv, vec2 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityUniforms, createTreeGrateMaterial } from '../../engine/city/tsl-materials.js';
import { createSignalLensMaterial, createWalkSignalMaterial, createSignalGeometry, HEAD_Y } from '../../engine/city/signals.js';
import { createStreetLamps } from '../../engine/city/street-lamps.js';
import { createParkedCars } from '../../engine/city/parked-cars.js';
import { createTreeField, treeSpecies, TREE_HEIGHTS } from '../../engine/shared/trees.js';
import { buildWires } from './wires.js';
import { hashPos } from '../../engine/shared/random.js';
import { beachesOf, holds } from './ground.js';
import { groundAt, leanWithGround, slopeAt } from '../../engine/shared/terrain.js';

// What stands on the streets of a city built from OpenStreetMap: its mapped trees and traffic signals, street lamps and
// furniture along every sidewalk, name signs at the corners and cars parked at the curb

const SIDEWALK_Y = 0.22;
const POLE_CELL = 8;

function buildStreet(scene, renderer, config, colliders, options) {
  const { lamps, furniture, housing, sign, parkTrees, streetTrees, minTreeHeight = 4 } = options;
  const { GEO, blockAt, onRails } = config;
  const group = new THREE.Group();
  group.name = 'StreetDetails';
  const footprints = [], ownColliders = [];
  const matrix = new THREE.Matrix4(), dummy = new THREE.Object3D();
  const signalClock = uniform(0);

  const instances = (geometry, material, matrices, { shadow = true, cull, tilt = false } = {}) => {
    if (!matrices.length) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, tilt ? leanWithGround(m) : m));
    mesh.castShadow = mesh.receiveShadow = shadow;
    if (cull) { mesh.computeBoundingSphere(); mesh.userData.cullDistance = cull; }
    group.add(mesh);
    return mesh;
  };
  // On the ground's height at `foot` where it hangs from something that stands there, else at its own place
  const place = (x, y, z, yaw = 0, sx = 1, sy = 1, sz = 1, foot = null) => {
    dummy.position.set(x, y + (foot ? groundAt(...foot) : groundAt(x, z)), z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    return dummy.matrix.clone();
  };

  // Poles and furniture keep their distance from each other
  const poles = new Map();
  const clearOf = (x, z, r) => {
    for (let ix = Math.floor((x - r) / POLE_CELL); ix <= Math.floor((x + r) / POLE_CELL); ix++) {
      for (let iz = Math.floor((z - r) / POLE_CELL); iz <= Math.floor((z + r) / POLE_CELL); iz++) {
        if (poles.get(ix * 100000 + iz)?.some((p) => Math.hypot(p.x - x, p.z - z) < r)) return false;
      }
    }
    return true;
  };
  function stand(x, z, half, height) {
    const key = Math.floor(x / POLE_CELL) * 100000 + Math.floor(z / POLE_CELL);
    if (!poles.has(key)) poles.set(key, []);
    poles.get(key).push({ x, z });
    const box = { minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half };
    footprints.push({ ...box, pedestrianOnly: true });
    ownColliders.push({ ...box, minY: 0, maxY: height });
  }
  const onCurb = (x, z, pad = 0.45) => !onRails(x, z) && !!blockAt(x, z) && !!blockAt(x - pad, z) && !!blockAt(x + pad, z) && !!blockAt(x, z - pad) && !!blockAt(x, z + pad);

  // Calls fn(x, z, ux, uz, side) every `spacing` m along both curbs of a street, `back` m behind them
  function alongCurbs(link, spacing, back, start, fn) {
    let due = start, travelled = 0;
    for (let i = 0; i + 1 < link.pts.length; i++) {
      const a = link.pts[i], b = link.pts[i + 1];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 0.1) continue;
      const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
      for (; due <= travelled + length; due += spacing) {
        const s = due - travelled;
        for (const side of [-1, 1]) {
          const o = side * (link.w / 2 + back);
          fn(a.x + ux * s - uz * o, a.z + uz * s + ux * o, ux, uz, side);
        }
      }
      travelled += length;
    }
  }
  const streets = config.links.filter((l) => l.level === 0 && !l.bridge);

  if (options.wires) buildWires(group, streets, blockAt, options.wires, { onCurb, clearOf, stand });

  // ---- Lamps ----
  const metal = new THREE.MeshStandardNodeMaterial({ color: lamps.color, roughness: 0.5, metalness: 0.6 });
  const evening = smoothstep(0.4, 1.1, cityUniforms.uInteriorGlow);
  const lensGlow = new THREE.MeshBasicNodeMaterial();
  lensGlow.colorNode = mix(color(0x8f918c), color(0xfff1d6).mul(2.1), evening);
  const globeGlow = new THREE.MeshBasicNodeMaterial();
  globeGlow.colorNode = mix(color(0xd4d2c8), color(0xffe4b0).mul(1.95), evening);
  const masts = [], posts = [], spotSites = [], pointSites = [];
  streets.forEach((l, i) => {
    const wide = l.w >= lamps.mastFrom || l.highway;
    alongCurbs(l, wide ? 34 : 27, wide ? 0.9 : 1.05, 9 + (i % 3) * 5, (x, z, ux, uz, side) => {
      // On either side in turn, except along the widest streets
      const turn = Math.floor((x * ux + z * uz) / (wide ? 34 : 27));
      if ((l.w < 16) && (turn + (side > 0 ? 1 : 0)) % 2) return;
      if (!onCurb(x, z) || !clearOf(x, z, 7)) return;
      const ox = uz * side, oz = -ux * side; // towards the roadway
      stand(x, z, 0.16, 8);
      if (wide) {
        masts.push(place(x, SIDEWALK_Y, z, Math.atan2(-oz, ox)));
        spotSites.push({ x: x + ox * 2.2, y: 8.1 + groundAt(x, z), z: z + oz * 2.2, tx: x + ox * 3.4, tz: z + oz * 3.4 });
      } else {
        posts.push(place(x, SIDEWALK_Y, z));
        pointSites.push({ x, y: 4.05 + groundAt(x, z), z, color: 0xffe0aa, intensity: 30, reach: 14.5 });
      }
    });
  });
  const mast = mergeGeometries([
    new THREE.CylinderGeometry(0.075, 0.12, 8.2, 10).translate(0, 4.1, 0),
    new THREE.CylinderGeometry(0.15, 0.17, 0.5, 10).translate(0, 0.25, 0),
    new THREE.CylinderGeometry(0.045, 0.06, 2.0, 8).rotateZ(Math.PI / 2 - 0.12).translate(1.0, 8.22, 0),
    new THREE.BoxGeometry(0.85, 0.1, 0.3).translate(2.2, 8.32, 0)
  ].map((g) => g.toNonIndexed()));
  const post = mergeGeometries([
    new THREE.CylinderGeometry(0.11, 0.16, 0.7, 10).translate(0, 0.35, 0),
    new THREE.CylinderGeometry(0.055, 0.08, 2.9, 10).translate(0, 2.1, 0),
    new THREE.CylinderGeometry(0.13, 0.06, 0.16, 10).translate(0, 3.6, 0)
  ].map((g) => g.toNonIndexed()));
  const slimPost = new THREE.CylinderGeometry(0.07, 0.11, 3.5, 4, 1, true).translate(0, 1.75, 0);
  const mastMesh = instances(mast, metal, masts), postMesh = instances(post, metal, posts);
  if (mastMesh) mastMesh.userData.shadowStandIn = new THREE.CylinderGeometry(0.08, 0.13, 8.3, 4, 1, true).translate(0, 4.15, 0);
  if (postMesh) postMesh.userData.shadowStandIn = slimPost;
  instances(new THREE.PlaneGeometry(0.72, 0.24).rotateX(Math.PI / 2).translate(2.2, 8.26, 0), lensGlow, masts, { shadow: false });
  instances(new THREE.SphereGeometry(0.22, 12, 8).translate(0, 3.85, 0), globeGlow, posts, { shadow: false });
  const streetLamps = createStreetLamps(scene, { spots: spotSites, points: pointSites });

  // ---- Furniture along the sidewalks: benches, bins and what the city has of its own ----
  const pieces = furniture.map((f) => ({ ...f, matrices: [] }));
  streets.forEach((l, i) => {
    if (l.highway) return;
    alongCurbs(l, 17, 1.15, 5 + (i % 4) * 4, (x, z, ux, uz, side) => {
      const h = hashPos(x, 3.1, z);
      const block = blockAt(x, z);
      if (!block) return;
      let sum = 0;
      const piece = pieces.find((p) => (sum += p.styles?.[block.style] ?? p.share) > h);
      if (!piece || !onCurb(x, z, 0.6) || !clearOf(x, z, 2.6)) return;
      stand(x, z, piece.half, piece.height);
      piece.matrices.push(place(x, SIDEWALK_Y, z, Math.atan2(uz * side, -ux * side)));
    });
  });
  const painted = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  for (const p of pieces) instances(p.geometry(), painted, p.matrices, { cull: 420, tilt: true });

  // ---- Trees ----
  const sites = [];
  if (GEO.trees) {
    const species = GEO.trees.shapes.map(treeSpecies);
    let qx = 0, qz = 0;
    GEO.trees.heights.forEach((mapped, i) => {
      qx += GEO.trees.xz[i * 2];
      qz += GEO.trees.xz[i * 2 + 1];
      const x = qx / 10, z = qz / 10, s = species[GEO.trees.shape[i]];
      const block = blockAt(x, z);
      if (!block || !clearOf(x, z, 1.4) || onRails(x, z)) return;
      const h = hashPos(x, 8.7, z);
      const height = Math.max(minTreeHeight, mapped > 3 ? mapped : TREE_HEIGHTS[s] * (0.55 + h * 0.4));
      sites.push({ x, y: SIDEWALK_Y + groundAt(x, z), z, species: s, scale: Math.min(1.7, height / TREE_HEIGHTS[s]), tier: block.park > 0.6 ? 0 : height >= 11 ? 1 : 2, street: block.park < 0.25 });
    });
  }
  // Streets and parks whose trees nobody has mapped get their own
  if (streetTrees) {
    const near = new Set(sites.map((t) => `${Math.round(t.x / 12)},${Math.round(t.z / 12)}`));
    const lined = (x, z) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => near.has(`${Math.round(x / 12) + i},${Math.round(z / 12) + j}`)));
    streets.forEach((l, i) => {
      if (l.highway) return;
      alongCurbs(l, 11, 1.5, 6 + (i % 4) * 2, (x, z) => {
        const block = blockAt(x, z);
        if (!block || hashPos(x, 2.9, z) > (streetTrees.share[block.style] ?? 0.2) || lined(x, z) || !onCurb(x, z, 0.8) || !clearOf(x, z, 3)) return;
        const pick = hashPos(z, 5.1, x);
        const kinds = streetTrees.species;
        const s = treeSpecies(kinds[Math.floor(hashPos(Math.round(x / 90), 7, Math.round(z / 90)) * kinds.length)]);
        sites.push({ x, y: SIDEWALK_Y + groundAt(x, z), z, species: s, scale: 0.45 + pick * 0.4, tier: 2, street: block.park < 0.25 });
      });
    });
  }
  if (parkTrees) {
    const taken = new Set(sites.map((t) => `${Math.floor(t.x / 14)},${Math.floor(t.z / 14)}`));
    for (const b of config.BLOCKS) {
      if (b.park < 0.6) continue;
      for (let gx = b.minX; gx < b.maxX; gx += 14) {
        for (let gz = b.minZ; gz < b.maxZ; gz += 14) {
          const x = gx + hashPos(gx, 1, gz) * 14, z = gz + hashPos(gz, 2, gx) * 14;
          if (hashPos(x, 4, z) > parkTrees.density || taken.has(`${Math.floor(x / 14)},${Math.floor(z / 14)}`) || blockAt(x, z) !== b || !onCurb(x, z, 5)) continue;
          const pick = hashPos(x, 6, z), kind = treeSpecies(parkTrees.species[Math.floor(pick * parkTrees.species.length)]);
          sites.push({ x, y: SIDEWALK_Y + groundAt(x, z), z, species: kind, scale: 0.7 + hashPos(z, 9, x) * 0.6, tier: 0 });
        }
      }
    }
  }
  // Nothing but palms grows in sand
  const beaches = beachesOf(config);
  for (const t of sites) if (beaches.some((b) => t.x > b.minX && t.x < b.maxX && t.z > b.minZ && t.z < b.maxZ && holds(b.ring, t.x, t.z))) t.species = treeSpecies('palm');
  // Forest on the slopes nobody builds on
  if (options.hillTrees) {
    const { density, species, step = 15 } = options.hillTrees, slope = { x: 0, z: 0 };
    for (const b of config.BLOCKS) {
      if (b.maxX - b.minX < 60) continue;
      for (let gx = b.minX; gx < b.maxX; gx += step) for (let gz = b.minZ; gz < b.maxZ; gz += step) {
        const x = gx + hashPos(gx, 11, gz) * step, z = gz + hashPos(gz, 12, gx) * step;
        if (hashPos(x, 13, z) > density || blockAt(x, z) !== b) continue;
        slopeAt(x, z, slope);
        const steep = Math.hypot(slope.x, slope.z);
        if (steep < 0.2 || steep > 1.05 || !onCurb(x, z, 6)) continue;
        sites.push({ x, y: SIDEWALK_Y + groundAt(x, z), z, species: treeSpecies(species[Math.floor(hashPos(x, 14, z) * species.length)]), scale: 0.65 + hashPos(z, 15, x) * 0.55, tier: 0 });
      }
    }
  }
  const treeField = createTreeField(renderer, sites, colliders, SIDEWALK_Y);
  group.add(treeField.group);
  const pits = [];
  for (const t of treeField.sites) {
    const half = 0.16 + t.scale * 0.14;
    ownColliders.push({ minX: t.x - half, maxX: t.x + half, minZ: t.z - half, maxZ: t.z + half, minY: 0, maxY: 3 + t.scale * 2, tree: true });
    if (t.street && !config.blockAt(t.x, t.z).style.startsWith('hous')) pits.push(place(t.x, SIDEWALK_Y + 0.006, t.z));
  }
  instances(new THREE.RingGeometry(0.24, 0.86, 16, 1).rotateX(-Math.PI / 2), createTreeGrateMaterial(), pits, { cull: 260, tilt: true });

  // ---- Cars parked along the quieter two-way streets ----
  const parking = [];
  const keep = config.CITY.driveSide === 'left' ? -1 : 1;
  for (const l of streets) {
    if (l.highway || l.w < options.parking.from || l.w > 15 || l.lanes > 2 || !['residential', 'unclassified', 'tertiary', 'living_street'].includes(l.class)) continue;
    let length = 0;
    for (let i = 1; i < l.pts.length; i++) length += Math.hypot(l.pts[i].x - l.pts[i - 1].x, l.pts[i].z - l.pts[i - 1].z);
    alongCurbs(l, 6.1, -1.02, 14, (x, z, ux, uz, side) => {
      if (hashPos(x, 5.3, z) > options.parking.share) return;
      const a = l.pts[0], b = l.pts[l.pts.length - 1];
      if (Math.min(Math.hypot(x - a.x, z - a.z), Math.hypot(x - b.x, z - b.z)) < 15 || length < 40) return;
      // Beside a curb, off everyone else's roadway
      const out = side * 1.9;
      if (blockAt(x, z) || !blockAt(x - uz * out, z + ux * out) || blockAt(x + ux * 2.2, z + uz * 2.2) || blockAt(x - ux * 2.2, z - uz * 2.2)) return;
      const way = l.dir ? l.dir : side * keep;
      parking.push({ x, z, heading: Math.atan2(ux * way, uz * way) });
    });
  }
  const parked = createParkedCars(group, parking);
  ownColliders.push(...parked.colliders);

  // ---- Signals and name signs, once the traffic's junctions are known ----
  const signals = [];
  for (let i = 0; i < GEO.signals.length; i += 2) signals.push({ x: GEO.signals[i], z: GEO.signals[i + 1] });
  const audioSignals = [];
  function attach(network) {
    buildSignals({ network, config, instances, place, stand, clearOf, onCurb, metal, housing, signalClock, audioSignals });
    buildNameSigns({ network, config, group, metal, place, instances, clearOf, stand, onCurb, sign });
  }

  scene.add(group);
  return {
    group, footprints, colliders: ownColliders, signalClock, signalIntersections: signals, audioSignals, treeField, attach,
    update(camera) {
      treeField.update(camera.position);
      parked.update(camera.position);
      streetLamps.update(camera);
    }
  };
}

// Each approach to a signalled junction has a head over its lanes on the far side and one beside its stop line
function buildSignals({ network, config, instances, place, stand, clearOf, onCurb, metal, housing, signalClock, audioSignals }) {
  const parts = createSignalGeometry();
  const heads = { main: [], side: [] }, walks = { main: [], side: [] }, poles = [], arms = [];
  const side = network.keepLeft ? -1 : 1;
  const curbNear = (x, z, ox, oz) => {
    for (const d of [0, 0.7, 1.4, 2.2, 3.2]) if (onCurb(x + ox * d, z + oz * d, 0.3)) return [x + ox * d, z + oz * d];
    return null;
  };
  for (const n of network.nodes) {
    if (!n.signal || !n.arms) continue;
    for (const arm of n.arms) {
      const e = arm.in;
      if (!e) continue;
      const phase = e.axisIndex === 0 ? 'main' : 'side';
      const yaw = Math.atan2(-e.dx, -e.dz); // facing the traffic coming at it
      const stopX = e.sx + e.dx * e.len, stopZ = e.sz + e.dz * e.len;
      const outX = e.rx * side, outZ = e.rz * side; // towards the curb on the side it drives on
      const beyond = n.arms.find((a) => a.ux * e.dx + a.uz * e.dz > 0.8);
      const reach = beyond?.out ? (beyond.out.sx - stopX) * e.dx + (beyond.out.sz - stopZ) * e.dz : 9;
      const half = Math.min(e.half, 13);

      const far = curbNear(stopX + e.dx * (reach + 0.8) + outX * (half + 0.9), stopZ + e.dz * (reach + 0.8) + outZ * (half + 0.9), outX, outZ);
      if (far && clearOf(...far, 1.2)) {
        const [x, z] = far;
        const armLength = Math.min(half + 1.2, 7);
        stand(x, z, 0.2, 6);
        poles.push(place(x, 3.2, z, 0, 0.11, 6.4, 0.11));
        arms.push(place(x - (outX * armLength) / 2, 6.15, z - (outZ * armLength) / 2, Math.atan2(-outZ, outX), armLength, 0.1, 0.1, far));
        for (const d of half > 7 ? [armLength * 0.5, armLength - 0.4] : [armLength - 0.4]) heads[phase].push(place(x - outX * d, HEAD_Y, z - outZ * d, yaw, 1, 1, 1, far));
        walks[phase].push(place(x - e.dx * 0.25, 2.9, z - e.dz * 0.25, yaw));
        audioSignals.push({ x, y: 2.9, z, isAvenue: phase === 'main' });
      }
      const near = curbNear(stopX + outX * (half + 0.7), stopZ + outZ * (half + 0.7), outX, outZ);
      if (near && clearOf(...near, 1.2)) {
        const [x, z] = near;
        stand(x, z, 0.16, 6);
        poles.push(place(x, 3.0, z, 0, 0.09, 6.0, 0.09));
        heads[phase].push(place(x - e.dx * 0.22, HEAD_Y, z - e.dz * 0.22, yaw));
      }
    }
  }
  const box = new THREE.MeshStandardNodeMaterial({ color: housing, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide });
  instances(new THREE.CylinderGeometry(1, 1, 1, 10), metal, poles);
  instances(new THREE.BoxGeometry(1, 1, 1), metal, arms);
  for (const phase of ['main', 'side']) {
    instances(parts.housing, box, heads[phase]);
    instances(parts.lenses, createSignalLensMaterial(phase === 'main', signalClock), heads[phase], { shadow: false });
    instances(parts.walkHousing, box, walks[phase]);
    instances(parts.walkPanel, createWalkSignalMaterial(phase === 'main', signalClock), walks[phase], { shadow: false });
  }
}

// The streets' own names at their corners, all from one atlas
function buildNameSigns({ network, config, group, metal, place, instances, clearOf, stand, onCurb, sign }) {
  const COLUMNS = 4, ROWS = 64, W = 512, H = 32;
  const names = new Map(); // name -> cell
  const blades = [], poles = [];
  const linkAt = new Map(); // junctions of the street graph by 24 m cell -> the names meeting there
  for (const l of config.links) {
    if (!l.name || l.level !== 0) continue;
    for (const [p, q] of [[l.pts[0], l.pts[1]], [l.pts[l.pts.length - 1], l.pts[l.pts.length - 2]]]) {
      const key = `${Math.round(p.x / 24)},${Math.round(p.z / 24)}`;
      if (!linkAt.has(key)) linkAt.set(key, []);
      const length = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      linkAt.get(key).push({ name: l.name, x: p.x, z: p.z, ux: (q.x - p.x) / length, uz: (q.z - p.z) / length });
    }
  }
  for (const n of network.nodes) {
    if (n.shape || !n.arms || n.arms.length < 3) continue;
    const here = new Map();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const s of linkAt.get(`${Math.round(n.x / 24) + i},${Math.round(n.z / 24) + j}`) ?? []) {
        if (Math.hypot(s.x - n.x, s.z - n.z) < 22 && !here.has(s.name)) here.set(s.name, s);
      }
    }
    if (here.size < 2) continue;
    const signs = [...here.values()].slice(0, 2);
    // A corner: out along one arm and across to its side
    const corner = n.arms.map((a) => ({ x: n.x + a.ux * (a.half + 3) - a.uz * (a.half + 1), z: n.z + a.uz * (a.half + 3) + a.ux * (a.half + 1) }))
      .find((c) => onCurb(c.x, c.z, 0.3) && clearOf(c.x, c.z, 1.2));
    if (!corner) continue;
    let fits = true;
    for (const s of signs) {
      if (names.has(s.name)) continue;
      if (names.size >= COLUMNS * ROWS) { fits = false; break; }
      names.set(s.name, names.size);
    }
    if (!fits) continue;
    stand(corner.x, corner.z, 0.12, 3);
    poles.push(place(corner.x, 1.6, corner.z, 0, 0.04, 3.2, 0.04));
    signs.forEach((s, i) => blades.push({ cell: names.get(s.name), matrix: place(corner.x, 2.98 - i * 0.26, corner.z, Math.atan2(-s.uz, s.ux)) }));
  }
  if (!blades.length) return;

  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * W;
  canvas.height = ROWS * H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = sign.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = sign.ink;
  ctx.font = '700 23px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const short = (name) => name.replace(/\bAvenue\b/, 'Ave').replace(/\bStreet\b/, 'St').replace(/\bBoulevard\b/, 'Blvd').replace(/\bRoad\b/, 'Rd');
  for (const [name, cell] of names) {
    // Letters stay in shape: the blades are 1.5 x 0.22 m, the cells wider than that
    ctx.save();
    ctx.translate((cell % COLUMNS) * W + W / 2, Math.floor(cell / COLUMNS) * H + H / 2 + 1);
    ctx.scale((W / H) / (1.5 / 0.22), 1);
    ctx.fillText(short(name), 0, 0, 205);
    ctx.restore();
  }
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 8;
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.4, metalness: 0.1 });
  const cell = attribute('nameCell', 'vec2');
  material.colorNode = texture(atlas, vec2(uv().x.add(cell.x).div(COLUMNS), uv().y.add(cell.y).div(ROWS))).bias(cityUniforms.uMipBias);
  const geometry = new THREE.BoxGeometry(1.5, 0.22, 0.03).translate(0.72, 0, 0);
  geometry.setAttribute('nameCell', new THREE.InstancedBufferAttribute(new Float32Array(blades.flatMap((b) => [b.cell % COLUMNS, ROWS - 1 - Math.floor(b.cell / COLUMNS)])), 2));
  const mesh = instances(geometry, material, blades.map((b) => b.matrix), { cull: 300 });
  mesh.castShadow = false;
  instances(new THREE.CylinderGeometry(1, 1, 1, 8), metal, poles, { cull: 500 });
}

export { buildStreet };
