import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  Fn, float, vec2, vec3, attribute, varying, color, uv, texture, positionGeometry, positionWorld, normalGeometry, cameraPosition,
  abs, floor, fract, fwidth, length, max, min, mix, smoothstep, step, vertexColor
} from 'three/tsl';
import { cityUniforms, filteredPulse } from './tsl-materials.js';

// What makes a Barcelona street front: wrought-iron balconies at every French window, glazed tribunes, stone pilasters
// round the shops, their signs and awnings. All of it is hung on the window bays that the facade material
// (tsl-materials.js facadeCell) draws, near the player only: further off, the material's painted railings stand in.

// How many of each there may be at once, and how far (m) from the camera a block still shows them
const KINDS = {
  balcony: { capacity: 9000, reach: 230 }, trim: { capacity: 5000, reach: 200 }, corbel: { capacity: 3500, reach: 100 },
  tribune: { capacity: 900, reach: 300 }, sign: { capacity: 900, reach: 200 }, awning: { capacity: 600, reach: 200 }
};
const ALWAYS = 45; // m, blocks this near are drawn also behind the camera: their shadows may fall into view
const CORNER_PIER = 1.2; // m of solid wall at both ends of a front, as in the facade material

const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The window bays along a front `length` m wide: their width, and how far the middle of each is from the front's */
function windowBays(length, windowWidth) {
  const pier = Math.min(CORNER_PIER, length * 0.2);
  const inner = length - pier * 2;
  const count = Math.max(1, Math.floor(inner / windowWidth + 0.5));
  const width = inner / count;
  return { width, at: Array.from({ length: count }, (_, i) => -inner / 2 + (i + 0.5) * width) };
}

// ---- Geometry: x along the wall, y up, z out of it. Spans are 1 m, stretched by the instance. ------------------------

function balconyGeometry() {
  const stone = [
    new THREE.BoxGeometry(1, 0.11, 1).translate(0, -0.055, 0.5),
    new THREE.BoxGeometry(0.97, 0.07, 0.9).translate(0, -0.145, 0.45)
  ];
  const HEIGHT = 1.02;
  const iron = [
    new THREE.PlaneGeometry(1, HEIGHT).translate(0, HEIGHT / 2, 0.955),
    new THREE.PlaneGeometry(0.955, HEIGHT).rotateY(-Math.PI / 2).translate(-0.492, HEIGHT / 2, 0.4775),
    new THREE.PlaneGeometry(0.955, HEIGHT).rotateY(Math.PI / 2).translate(0.492, HEIGHT / 2, 0.4775)
  ];
  const parts = [...stone, ...iron];
  parts.forEach((g, i) => {
    const p = g.attributes.position;
    const rail = new Float32Array(p.count * 3); // along the span, along the depth, 1 on the iron
    for (let v = 0; v < p.count; v++) {
      if (i < stone.length) continue;
      rail.set(i === stone.length ? [p.getX(v), 0, 1] : [0, p.getZ(v), 1], v * 3);
    }
    g.setAttribute('rail', new THREE.BufferAttribute(rail, 3));
  });
  return mergeGeometries(parts);
}

function balconyMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaToCoverage: true });
  const rail = attribute('rail', 'vec3');
  const size = attribute('size', 'vec2'); // span & depth, m
  const iron = step(0.5, varying(rail.z));
  const u = varying(rail.x.mul(size.x).add(rail.y.mul(size.y)));
  const v = varying(positionGeometry.y);
  const w = vec2(fwidth(u), fwidth(v)).max(0.0001);

  // Bars, three rails and a band of rings under the handrail
  const PITCH = 0.12;
  const bars = filteredPulse(fract(u.div(PITCH)), 0.4, 0.58, w.x.div(PITCH));
  const rails = max(max(filteredPulse(v, 0.96, 1.02, w.y), filteredPulse(v, 0.04, 0.07, w.y)), filteredPulse(v, 0.79, 0.81, w.y));
  const ring = length(vec2(fract(u.div(PITCH)).sub(0.99).abs().min(fract(u.div(PITCH)).add(0.01)).mul(PITCH), v.sub(0.88)));
  const rings = smoothstep(0.012, 0.004, abs(ring.sub(0.045))).mul(smoothstep(0.03, 0.012, w.x));
  const coverage = mix(float(1), max(max(bars, rails), rings), iron);

  const stone = attribute('tint', 'vec3');
  mat.colorNode = mix(stone, color(0x17191b), iron);
  mat.opacityNode = coverage;
  mat.maskShadowNode = iron.lessThan(0.5).or(v.greaterThan(0.93)); // bars are too fine for the shadow maps
  mat.roughnessNode = mix(float(0.8), float(0.5), iron);
  mat.metalnessNode = float(0);
  return mat;
}

const corbelGeometry = () => {
  const profile = new THREE.Shape([[0, 0], [0.42, 0], [0.4, -0.08], [0.22, -0.13], [0.12, -0.3], [0, -0.42]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(profile, { depth: 0.15, bevelEnabled: false }).translate(0, 0, -0.075).rotateY(-Math.PI / 2);
};

// A storey of a tribune: panels below, leaded glass above, between slim posts
function tribuneMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial();
  const size = attribute('size', 'vec2');
  const onSide = step(0.5, abs(normalGeometry.x));
  const s = varying(mix(positionGeometry.x.add(0.5).mul(size.x), positionGeometry.z.mul(size.y), onSide));
  const v = varying(positionGeometry.y);
  const w = vec2(fwidth(s), fwidth(v)).max(0.0001);
  const panes = max(1, floor(varying(size.x).div(0.62).add(0.5)));
  const paneWidth = mix(varying(size.x).div(panes), varying(size.y).div(2), varying(onSide));
  const across = fract(s.div(paneWidth));
  const glassX = filteredPulse(across, 0.07, 0.93, w.x.div(paneWidth));
  const glass = glassX.mul(max(filteredPulse(v, 0.3, 0.72, w.y), filteredPulse(v, 0.755, 0.93, w.y))).mul(step(abs(varying(normalGeometry.y)), 0.5));
  const panel = filteredPulse(across, 0.16, 0.84, w.x.div(paneWidth)).mul(filteredPulse(v, 0.08, 0.23, w.y));
  const frame = attribute('tint', 'vec3').mul(panel.mul(-0.14).add(1));
  const curtain = smoothstep(0.35, 0.6, fract(floor(positionWorld.y.mul(0.31)).mul(0.37).add(attribute('size', 'vec2').x.mul(3.1))));
  const inside = mix(color(0x1b232a), color(0x9d9382), curtain.mul(0.55));
  mat.colorNode = mix(frame, inside, glass);
  mat.roughnessNode = mix(float(0.7), float(0.09), glass);
  mat.metalnessNode = glass.mul(0.35);
  mat.emissiveNode = color(0xffcf90).mul(glass).mul(curtain.mul(0.5).add(0.12)).mul(smoothstep(0.5, 1.2, cityUniforms.uInteriorGlow)).mul(0.6);
  return mat;
}

function awningGeometry() {
  const [top, drop, out, hem] = [3.12, 0.55, 1.25, 0.24];
  const cloth = new THREE.PlaneGeometry(1, Math.hypot(drop, out)).rotateX(-Math.PI / 2 + Math.atan2(drop, out)).translate(0, top - drop / 2, out / 2);
  const valance = new THREE.PlaneGeometry(1, hem).translate(0, top - drop - hem / 2, out);
  const side = (x) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x, top, 0, x, top - drop, 0, x, top - drop, out], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
    return g;
  };
  return mergeGeometries([cloth.toNonIndexed(), valance.toNonIndexed(), side(-0.5), side(0.5)]);
}

function awningMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.85 });
  const size = attribute('size', 'vec2'); // span, 1 if striped
  const u = varying(positionGeometry.x.mul(size.x));
  const stripe = filteredPulse(fract(u.div(0.36)), 0, 0.5, fwidth(u).div(0.36)).mul(varying(size.y));
  mat.colorNode = mix(attribute('tint', 'vec3'), color(0xe9e4d8), stripe);
  return mat;
}

// ---- Shop signs --------------------------------------------------------------------------------------------------------

const SIGNS = [
  ['Forn de pa', '#6b2a1c', '#f6e3bd', 'serif'], ['Farmàcia', '#f4f6f3', '#0b7a3e', 'sans'], ['Bar Mingo', '#1c1a18', '#e8c36a', 'display'],
  ['Llibreria', '#1f3b33', '#efe6cf', 'serif'], ['Fruites i verdures', '#2f6b35', '#ffffff', 'sans'], ['Òptica', '#e9edf0', '#1b3e6f', 'sans'],
  ['Cafè del Centre', '#3a2418', '#f1d9ae', 'serif'], ['Perruqueria', '#c9c2b8', '#1f1d1c', 'display'], ['Estanc', '#7b1d1d', '#f2c14e', 'sans'],
  ['Vermuteria', '#a32020', '#fff1d6', 'display'], ['Queviures', '#26476b', '#f3ead6', 'serif'], ['Floristeria', '#e6d9e3', '#6a2c55', 'serif'],
  ['Ferreteria', '#d99a1c', '#1a1a1a', 'display'], ['Bodega', '#4a1626', '#ecd9b0', 'serif'], ['Pastisseria', '#f3e7df', '#8d3b4a', 'serif'],
  ['Merceria', '#cfd9d6', '#27433d', 'sans'], ['Tapes', '#16324a', '#ffd76a', 'display'], ['Sabateria', '#2b2b2e', '#e9e2d6', 'sans'],
  ['Copisteria', '#f2c230', '#1c1c1c', 'sans'], ['Bicicletes', '#0f5f73', '#f5f7f7', 'display'], ['Peixateria', '#dcebf2', '#124a7a', 'sans'],
  ['Celler', '#33251c', '#d9b987', 'serif'], ['Joguines', '#d2452d', '#fff6e2', 'display'], ['Orxateria', '#f7efe0', '#b0592b', 'serif']
];

function signTexture() {
  const [w, h] = [512, 64];
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = (h * SIGNS.length) / 2;
  const ctx = canvas.getContext('2d');
  const face = getComputedStyle(document.documentElement).getPropertyValue('--font-display-face') || 'Impact';
  const fonts = { serif: '600 40px Georgia, "Times New Roman", serif', sans: '700 36px "Helvetica Neue", Arial, sans-serif', display: `800 48px ${face}, sans-serif` };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  SIGNS.forEach(([name, ground, ink, font], i) => {
    const x = (i % 2) * w, y = Math.floor(i / 2) * h;
    ctx.fillStyle = ground;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = ink;
    ctx.font = fonts[font];
    ctx.fillText(name, x + w / 2, y + h / 2 + 2);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function signMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.55 });
  const size = attribute('size', 'vec2'); // span, m & which sign
  const rows = SIGNS.length / 2;
  const index = varying(size.y).add(0.5).floor();
  // The lettering keeps its proportions, centred on a longer or shorter board
  const across = uv().x.sub(0.5).mul(varying(size.x)).div(0.52 * 8).add(0.5).clamp(0.004, 0.996);
  const at = vec2(across.add(index.mod(2)).div(2), float(1).sub(floor(index.div(2)).add(float(1).sub(uv().y).clamp(0.02, 0.98)).div(rows)));
  const face = texture(signTexture(), at).bias(cityUniforms.uMipBias).rgb;
  const front = step(0.5, normalGeometry.z);
  const picture = mix(face.mul(0.6), face, front);
  mat.colorNode = picture;
  mat.emissiveNode = picture.mul(smoothstep(0.5, 1.2, cityUniforms.uInteriorGlow)).mul(front).mul(0.55);
  return mat;
}

// ---- Streaming -----------------------------------------------------------------------------------------------------------

const UP = new THREE.Vector3(0, 1, 0);
const position = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3(), matrix = new THREE.Matrix4();

const STONES = [0xe0d2b4, 0xd2c3a2, 0xc9c1b1, 0xe6dcc6, 0xbfae90].map((hex) => new THREE.Color(hex));
const AWNINGS = [0x8e1f2b, 0x1f5a3c, 0x23406b, 0xc98a1f, 0x35363a, 0xb9502b, 0x0f6a70].map((hex) => new THREE.Color(hex));
const WOODWORK = [0xe9e3d3, 0xd8cbb0, 0x5a6b55, 0x6b4a33, 0xb9c0b8].map((hex) => new THREE.Color(hex));

/** What hangs on the fronts of one block: per kind, matrices, sizes & tints ready to be copied into the pools */
function buildBlock(fronts) {
  const lists = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, { matrices: [], sizes: [], tints: [] }]));
  const shops = [];

  for (const f of fronts) {
    const cos = Math.cos(f.yaw), sin = Math.sin(f.yaw);
    turn.setFromAxisAngle(UP, f.yaw);
    // `x` along the front from its middle, `y` above the ground, `z` out of the wall
    const put = (kind, x, y, z, sx, sy, sz, size, tint) => {
      position.set(f.x + x * cos + z * sin, y, f.z - x * sin + z * cos);
      const list = lists[kind];
      list.matrices.push(...matrix.compose(position, turn, scale.set(sx, sy, sz)).elements);
      list.sizes.push(...size);
      list.tints.push(tint.r, tint.g, tint.b);
    };
    const dice = (n) => hash(f.tone * 91.7 + n, f.length * 3.3 + n * 7.1);
    const pick = (items, n) => items[Math.floor(dice(n) * items.length) % items.length];

    const { width, at } = windowBays(f.length, f.windowWidth);
    const storeys = Math.round((f.y1 - f.y0) / f.storey);
    const first = f.y0 > 0.1 ? 0 : 1;
    const stone = pick(STONES, 1);
    const style = dice(2);
    const old = f.mat === 2;
    const door = width * 0.42; // m, the French windows

    // A tribune over the middle of a wide front, or over a chamfered corner's
    const hasTribune = !old && first === 1 && storeys >= 5 && f.length > 8.5 && dice(3) < (f.corner ? 0.62 : 0.26);
    const middle = Math.floor(at.length / 2);
    const tribuneTop = hasTribune ? Math.max(2, storeys - 2 - Math.floor(dice(4) * 2)) : 0;
    if (hasTribune) {
      const wood = dice(5) < 0.55 ? stone : pick(WOODWORK, 6);
      const span = Math.min(width * 1.12, 3.1);
      for (let s = 1; s <= tribuneTop; s++) put('tribune', at[middle], f.y0 + s * f.storey, 0, span, f.storey, 0.95, [span, 0.95], wood);
      put('trim', at[middle], f.y0 + f.storey - 0.12, 0.5, span + 0.22, 0.26, 1.08, [0, 0], stone);
      put('trim', at[middle], f.y0 + (tribuneTop + 1) * f.storey + 0.06, 0.5, span + 0.26, 0.2, 1.12, [0, 0], stone);
      for (const side of [-1, 1]) put('corbel', at[middle] + side * span * 0.36, f.y0 + f.storey - 0.25, 0, 1.5, 1.6, 1.9, [0, 0], stone);
    }

    // The first floor (the principal) has the grandest balconies, often one along the whole front
    for (let s = first; s < storeys; s++) {
      const y = f.y0 + s * f.storey + 0.02;
      const principal = s === 1 && !old;
      const running = principal ? style < 0.62 : s === 2 && style < 0.16;
      const behindTribune = hasTribune && s <= tribuneTop;
      if (running) {
        const depth = principal ? 0.85 : 0.65;
        const inner = f.length - Math.min(CORNER_PIER, f.length * 0.2) * 1.3;
        const gap = behindTribune ? Math.min(width * 1.12, 3.1) / 2 : 0;
        const runs = behindTribune ? [[-inner / 2, at[middle] - gap], [at[middle] + gap, inner / 2]] : [[-inner / 2, inner / 2]];
        for (const [a, b] of runs) if (b - a > 0.9) put('balcony', (a + b) / 2, y, 0, b - a, 1, depth, [b - a, depth], stone);
        for (let i = 0; i <= at.length; i++) {
          const x = -inner / 2 + 0.2 + (i / at.length) * (inner - 0.4);
          if (principal && f.shop && i % 2) continue; // clear of the shop signs
          if (!behindTribune || Math.abs(x - at[middle]) > gap) put('corbel', x, y - 0.17, 0, 1, 1, depth * 1.7, [0, 0], stone);
        }
        continue;
      }
      const flush = style > 0.86 || (old && dice(20 + s) < 0.35);
      const depth = flush ? 0.16 : principal ? 0.75 : old ? 0.42 : 0.56;
      const span = flush ? door + 0.24 : door + (principal ? 0.85 : 0.62);
      at.forEach((x, i) => {
        if (behindTribune && i === middle) return;
        put('balcony', x, y, 0, span, 1, depth, [span, depth], stone);
        if (!flush && s <= 3 && !(s === 1 && f.shop)) for (const side of [-1, 1]) put('corbel', x + side * span * 0.34, y - 0.17, 0, 0.8, 0.85, depth * 1.6, [0, 0], stone);
      });
    }

    // Mouldings that cast a line of shadow: over the shops, under the top floor
    put('trim', 0, f.y0 + (first ? f.storey : 0.2) - 0.1, 0.1, f.length, 0.24, 0.24, [0, 0], stone);
    if (storeys > 4) put('trim', 0, f.y0 + (storeys - 1) * f.storey - 0.06, 0.07, f.length, 0.16, 0.18, [0, 0], stone);
    if (first !== 1) continue;

    // Ground floor: pilasters between the bays, and a shop to every two of them
    const pier = Math.min(CORNER_PIER, f.length * 0.2);
    for (let i = 0; i <= at.length; i += 2) {
      const x = -f.length / 2 + pier + i * width;
      put('trim', x, 1.72, 0.09, 0.42, 3.1, 0.2, [0, 0], stone);
      put('trim', x, 0.42, 0.12, 0.54, 0.5, 0.28, [0, 0], stone);
    }
    if (!f.shop) continue;
    for (let i = 0; i + 1 < at.length || (i === 0 && at.length === 1); i += 2) {
      const span = Math.min(at.length === 1 ? width : width * 2, 6.5) - 0.55;
      const x = at.length === 1 ? 0 : (at[i] + at[i + 1]) / 2;
      const n = 40 + i;
      if (dice(n) < 0.12) continue; // to let
      const sign = Math.floor(dice(n + 0.3) * SIGNS.length) % SIGNS.length;
      put('sign', x, 3.0, 0.14, span, 0.5, 0.12, [span, sign], stone);
      if (dice(n + 0.6) < 0.5) put('awning', x, -0.42, 0.14, span, 1, 1, [span, dice(n + 0.8) < 0.45 ? 1 : 0], pick(AWNINGS, n + 0.7));
      shops.push({ x: f.x + x * cos, z: f.z - x * sin, outX: sin, outZ: cos, theme: sign });
    }
  }

  const packed = {};
  for (const [kind, list] of Object.entries(lists)) {
    if (!list.matrices.length) continue;
    packed[kind] = {
      count: list.matrices.length / 16, matrices: new Float32Array(list.matrices), sizes: new Float32Array(list.sizes), tints: new Float32Array(list.tints)
    };
  }
  return { packed, shops };
}

/** Everything on the fronts of the blocks set with `setBlocks`, of which `update` draws those in view */
export function createFacadeDetails(group) {
  const stoneMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.82 });
  stoneMat.colorNode = attribute('tint', 'vec3');
  const parts = {
    balcony: [balconyGeometry(), balconyMaterial()],
    trim: [new THREE.BoxGeometry(1, 1, 1), stoneMat],
    corbel: [corbelGeometry(), stoneMat],
    tribune: [new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0.5), tribuneMaterial()],
    sign: [new THREE.BoxGeometry(1, 1, 1), signMaterial()],
    awning: [awningGeometry(), awningMaterial()]
  };
  const pools = {};
  for (const [kind, [geometry, material]] of Object.entries(parts)) {
    const { capacity, reach } = KINDS[kind];
    const size = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
    const tint = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    geometry.setAttribute('size', size);
    geometry.setAttribute('tint', tint);
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.name = `Facade_${kind}`;
    mesh.count = 0;
    mesh.frustumCulled = false; // refilled around the player
    mesh.castShadow = kind === 'balcony' || kind === 'tribune' || kind === 'awning';
    mesh.receiveShadow = true;
    group.add(mesh);
    pools[kind] = { mesh, attributes: [mesh.instanceMatrix, size, tint], capacity, reach, count: 0 };
  }
  const built = new WeakMap();
  const detailsOf = (block) => {
    let details = built.get(block);
    if (!details) built.set(block, details = buildBlock(block.fronts));
    return details;
  };
  const frustum = new THREE.Frustum(), viewProjection = new THREE.Matrix4(), sphere = new THREE.Sphere();
  let blocks = [];
  let shownKey = '';

  function fill(shown) {
    for (const pool of Object.values(pools)) pool.count = 0;
    for (const { block, distance } of shown) {
      for (const [kind, { count, matrices, sizes, tints }] of Object.entries(detailsOf(block).packed)) {
        const pool = pools[kind];
        if (distance > pool.reach || pool.count + count > pool.capacity) continue;
        [matrices, sizes, tints].forEach((data, i) => pool.attributes[i].array.set(data, pool.count * pool.attributes[i].itemSize));
        pool.count += count;
      }
    }
    for (const { mesh, attributes, count } of Object.values(pools)) {
      mesh.count = count;
      mesh.visible = count > 0;
      if (!count) continue;
      for (const attr of attributes) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }

  return {
    /** `nearby`: blocks around the player. Returns the shops of the nearest, for their lights. */
    setBlocks(nearby, x, z) {
      blocks = nearby.filter((b) => b.fronts.length && Math.hypot(b.cx - x, b.cz - z) < 420);
      shownKey = '';
      return blocks.slice(0, 24).flatMap((b) => detailsOf(b).shops);
    },
    /** Every frame. The pools are filled again only when other blocks come into view or change their distance tier. */
    update(camera) {
      camera.updateMatrixWorld();
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(viewProjection, camera.coordinateSystem, camera.reversedDepth);
      const { x, y, z } = camera.position;
      const shown = [];
      let key = '';
      blocks.forEach((block, i) => {
        const dx = Math.max(block.minX - x, 0, x - block.maxX), dz = Math.max(block.minZ - z, 0, z - block.maxZ);
        const distance = Math.hypot(dx, dz, Math.max(0, y - block.maxH));
        if (distance > KINDS.tribune.reach) return;
        const radius = Math.hypot(block.maxX - block.minX, block.maxZ - block.minZ, block.maxH) / 2 + 4;
        sphere.center.set(block.cx, block.maxH / 2, block.cz);
        sphere.radius = radius;
        if (distance > ALWAYS && !frustum.intersectsSphere(sphere)) return;
        const tier = distance > 230 ? 4 : distance > 200 ? 3 : distance > 100 ? 2 : 1;
        shown.push({ block, distance });
        key += `${i}:${tier},`;
      });
      if (key === shownKey) return;
      shownKey = key;
      shown.sort((a, b) => a.distance - b.distance);
      fill(shown);
    }
  };
}
