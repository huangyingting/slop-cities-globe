import * as THREE from 'three/webgpu';
import { Fn, attribute, color, float, vec3, uv, fract, floor, mix, smoothstep, fwidth, length, positionWorld, cameraPosition, max, abs } from 'three/tsl';
import { bumpNormal, hash2D, noise2D } from '../../engine/city/tsl-materials.js';
import { addChunks } from './ground.js';

// Pitched, pyramid and domed roofs on the buildings that have them, laid with tiles or shingles

const EAVES = 0.4; // how far a roof reaches over its walls (m)

/** The smallest box turned along one of the ring's sides that holds it: { cx, cz, hx, hz, ux, uz, fill (share taken up) } */
function boxOf(ring) {
  let best = null, area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  const stride = Math.max(1, Math.floor(ring.length / 24));
  for (let i = 0; i < ring.length; i += stride) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l < 0.5) continue;
    const ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of ring) {
      const u = p.x * ux + p.z * uz, v = -p.x * uz + p.z * ux;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const size = (u1 - u0) * (v1 - v0);
    if (best && size >= best.size) continue;
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    best = { cx: u * ux - v * uz, cz: u * uz + v * ux, hx: (u1 - u0) / 2, hz: (v1 - v0) / 2, ux, uz, size };
  }
  return { ...best, fill: best ? Math.abs(area / 2) / best.size : 0 };
}

// Triangles with a colour and, in uv, metres along the eaves and up the slope
class RoofMesh {
  constructor() { this.position = []; this.normal = []; this.uv = []; this.color = []; }
  triangle(a, b, c, tint, ua, ub, uc) {
    const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const l = Math.hypot(...n);
    if (l < 1e-6) return;
    this.position.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) { this.normal.push(n[0] / l, n[1] / l, n[2] / l); this.color.push(tint.r, tint.g, tint.b); }
    this.uv.push(...ua, ...ub, ...uc);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], size));
    return g;
  }
}

function createTileMaterial() {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0 });
  const tint = attribute('color', 'vec3');
  // Courses 0.32 m up the slope, tiles 0.24 m wide, every other course shifted by half a tile
  const course = uv().y.div(0.32), across = uv().x.div(0.24).add(floor(course).mod(2).mul(0.5));
  const foot = max(fwidth(course), fwidth(across));
  const near = smoothstep(0.7, 0.2, foot);
  material.colorNode = Fn(() => {
    const each = hash2D(vec3(floor(across), floor(course), 0).xy).sub(0.5).mul(0.3).mul(near);
    const shade = smoothstep(0.0, 0.22, fract(course)).mul(0.4).add(0.6);
    const weather = noise2D(positionWorld.xz.mul(0.45)).mul(0.3).add(0.82);
    const moss = smoothstep(0.62, 0.86, noise2D(positionWorld.xz.mul(1.3).add(9.1))).mul(0.25);
    return mix(tint.mul(each.add(1)).mul(mix(float(0.86), shade, near)).mul(weather), color(0x4c5038), moss);
  })();
  material.normalNode = Fn(() => {
    const height = fract(course).oneMinus().mul(0.022).add(abs(fract(across).sub(0.5)).mul(-0.012));
    return bumpNormal(height.mul(near).mul(smoothstep(90, 20, length(positionWorld.sub(cameraPosition)))));
  })();
  return material;
}

/** `roofs`: { kind, box, base, eaves, top (m), colour (mapped, or none), street: its direction, if the house
 * stands in a terrace along it, tone, paint: the walls', lift: the ground's height } */
function buildRoofs(group, roofs, { tiles, terraceTiles = tiles }) {
  const slopes = [], walls = [];
  for (const { kind, box, eaves, top, colour, street, tone, paint, lift } of roofs) {
    const palette = street ? terraceTiles : tiles;
    const tint = tileColour(colour ?? palette[Math.floor(tone * palette.length)], tone);
    const wall = new THREE.Color(paint[0], paint[1], paint[2]);
    const y0 = eaves + lift + 0.24, y1 = Math.max(top, eaves + 0.6) + lift + 0.24;
    const slope = new RoofMesh(), gable = new RoofMesh();

    if (kind === 'dome') {
      const dome = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(box.hx, y1 - y0, box.hz)
        .rotateY(-Math.atan2(box.uz, box.ux)).translate(box.cx, y0, box.cz);
      const colours = new Float32Array(dome.attributes.position.count * 3);
      for (let i = 0; i < colours.length; i += 3) tint.toArray(colours, i);
      dome.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      slopes.push(dome.toNonIndexed());
      continue;
    }

    // The ridge runs along the longer side, or, on a terraced shophouse, along the street
    const along = street ? Math.abs(street[0] * box.ux + street[1] * box.uz) > Math.SQRT1_2 : box.hx >= box.hz;
    const L = along ? box.hx : box.hz, W = along ? box.hz : box.hx;
    const [ax, az] = along ? [box.ux, box.uz] : [-box.uz, box.ux];
    const [bx, bz] = [-az, ax];
    const at = (u, v, y) => [box.cx + ax * u + bx * v, y, box.cz + az * u + bz * v];
    const rise = y1 - y0, pitch = Math.hypot(W, rise);
    const over = EAVES / W, drop = rise * over; // the slope carries on past the walls

    if (kind === 'skillion') {
      const a = at(-L - EAVES, -W - EAVES, y0 - drop), b = at(L + EAVES, -W - EAVES, y0 - drop), c = at(L + EAVES, W + EAVES, y1 + drop), d = at(-L - EAVES, W + EAVES, y1 + drop);
      slope.triangle(a, c, b, tint, [0, 0], [L * 2, pitch * 2], [L * 2, 0]);
      slope.triangle(a, d, c, tint, [0, 0], [0, pitch * 2], [L * 2, pitch * 2]);
      gable.triangle(at(-L, W, y0), at(L, W, y0), at(L, W, y1), wall, [0, 0], [1, 0], [1, 1]);
      gable.triangle(at(-L, W, y0), at(L, W, y1), at(-L, W, y1), wall, [0, 0], [1, 1], [0, 1]);
      for (const s of [-1, 1]) {
        const p = at(s * L, -W, y0), q = at(s * L, W, y0), r = at(s * L, W, y1);
        if (s > 0) gable.triangle(p, r, q, wall, [0, 0], [1, 1], [1, 0]);
        else gable.triangle(p, q, r, wall, [0, 0], [1, 0], [1, 1]);
      }
    } else {
      const hip = kind === 'pyramidal' ? L : kind === 'hipped' ? Math.min(W, L * 0.75) : 0;
      const ridge = L - hip, end = hip ? L + EAVES : L + 0.25;
      const top0 = hip ? ridge : end;
      for (const s of [-1, 1]) {
        const a = at(-end, s * (W + EAVES), y0 - drop), b = at(end, s * (W + EAVES), y0 - drop), c = at(top0, 0, y1), d = at(-top0, 0, y1);
        const tri = (p, q, r, up, uq, ur) => (s < 0 ? slope.triangle(p, r, q, tint, up, ur, uq) : slope.triangle(p, q, r, tint, up, uq, ur));
        tri(a, b, c, [-end, 0], [end, 0], [top0, pitch]);
        if (top0 > 0.01) tri(a, c, d, [-end, 0], [top0, pitch], [-top0, pitch]);
        if (hip) {
          const p = at(s * (L + EAVES), -W - EAVES, y0 - drop), q = at(s * (L + EAVES), W + EAVES, y0 - drop), r = at(s * ridge, 0, y1);
          if (s > 0) slope.triangle(p, r, q, tint, [-W, 0], [0, pitch], [W, 0]);
          else slope.triangle(p, q, r, tint, [-W, 0], [W, 0], [0, pitch]);
        } else {
          const p = at(s * L, -W, y0 - 0.05), q = at(s * L, W, y0 - 0.05), r = at(s * L, 0, y1);
          if (s > 0) gable.triangle(p, r, q, wall, [0, 0], [1, 1], [2, 0]);
          else gable.triangle(p, q, r, wall, [0, 0], [2, 0], [1, 1]);
        }
      }
    }
    if (slope.position.length) slopes.push(slope.geometry());
    if (gable.position.length) walls.push(gable.geometry());
  }
  const material = createTileMaterial();
  material.side = THREE.DoubleSide;
  addChunks(group, slopes, material, { castShadow: true, keep: ['uv', 'color'] });
  addChunks(group, walls, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 }), { castShadow: true, keep: ['color'] });
}

// Mapped roof colours are often pure red or orange: fired clay instead
function tileColour(hex, tone) {
  const c = new THREE.Color(hex), hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  const clay = hsl.h < 0.09 || hsl.h > 0.94;
  return c.setHSL(clay && hsl.s > 0.5 ? 0.035 + tone * 0.03 : hsl.h, Math.min(hsl.s, clay ? 0.42 : 0.3), THREE.MathUtils.clamp(hsl.l, 0.2, 0.5) * (0.88 + tone * 0.24), THREE.SRGBColorSpace);
}

export { boxOf, buildRoofs };
