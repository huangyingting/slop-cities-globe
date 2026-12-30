import * as THREE from 'three/webgpu';
import { Fn, attribute, mix, positionWorld, smoothstep, step, vec3 } from 'three/tsl';
import { noise2D } from '../../engine/city/tsl-materials.js';
import { polygonContains } from '../../engine/shared/building-collision.js';
import { mulberry32 } from '../../engine/shared/random.js';
import { addChunks } from './ground.js';

// The tops of Amsterdam's canal houses: step, spout, neck and bell gables or a straight cornice on their narrow fronts,
// edged in white stone, with a window and the beam they hoist their furniture by, and a steep tiled roof behind

const WHITE = [0.86, 0.84, 0.78], TILES = [[0.2, 0.09, 0.06], [0.23, 0.11, 0.07], [0.12, 0.12, 0.13]];

// Outlines from the left eaves over the top to the right, in shares of half the front's width & of the gable's height
const curve = (points, n = 7) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n * points.length).map((p) => [p.x, p.y]);
const mirrored = (right) => [...right.map(([x, y]) => [-x, y]), ...right.slice().reverse()];
const KINDS = {
  step: mirrored([[1, 0], [1, 0.18], [0.78, 0.18], [0.78, 0.38], [0.56, 0.38], [0.56, 0.58], [0.36, 0.58], [0.36, 0.78], [0.18, 0.78], [0.18, 1]]),
  spout: mirrored([[1, 0], [1, 0.06], [0.2, 0.84], [0.2, 1]]),
  neck: mirrored([...curve([[1, 0], [0.92, 0.16], [0.66, 0.2], [0.5, 0.42]]), [0.46, 0.42], [0.46, 0.84], [0.54, 0.84], [0.0, 1.04]]),
  bell: mirrored([...curve([[1, 0], [0.94, 0.2], [0.7, 0.42], [0.52, 0.7], [0.42, 0.86]]), ...curve([[0.42, 0.86], [0.24, 0.98], [0.0, 1.03]])]),
  cornice: mirrored([[1.06, 0], [1.06, 0.24]])
};
const ORDER = ['neck', 'bell', 'neck', 'spout', 'bell', 'step', 'cornice', 'neck', 'cornice', 'bell'];

class Pieces {
  constructor() { this.position = []; this.color = []; }
  triangle(a, b, c, tint) { this.position.push(...a, ...b, ...c); this.color.push(...tint, ...tint, ...tint); }
  quad(a, b, c, d, tint) { this.triangle(a, b, c, tint); this.triangle(a, c, d, tint); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** `houses`: buildings.js's records with their street `walls` */
export function buildGables(group, houses) {
  const fronts = [], roofs = [];
  for (const { walls, polygons, height, paint, seed } of houses) {
    if (!walls.length) continue;
    const wall = walls.reduce((a, b) => (Math.abs(b.length - 6.5) < Math.abs(a.length - 6.5) ? b : a));
    if (wall.length > 11 || height < 6) continue;
    const { x, z, ux, uz, nx, nz, length, lift } = wall, rand = mulberry32(seed ^ 0x51ab);
    const half = length / 2, y0 = height + lift + 0.2, kind = length > 8.6 ? 'cornice' : ORDER[Math.floor(rand() * ORDER.length)];
    const rise = kind === 'cornice' ? 2.6 : Math.min(half * (kind === 'spout' || kind === 'step' ? 1.35 : 1.5), 5.2);
    const at = (u, y, out) => [x + ux * u + nx * out, y0 + y, z + uz * u + nz * out];
    const front = new Pieces(), brick = paint.slice(0, 3), outline = KINDS[kind].map(([a, b]) => [a * half, b * rise]);
    // Whichever way the wall runs, its face looks out over the street
    const flip = ux * nz - uz * nx > 0;
    const face = (a, b, c, tint) => (flip ? front.triangle(a, b, c, tint) : front.triangle(a, c, b, tint));
    const plate = (points, out, tint) => {
      const flat = points.map(([a, b]) => new THREE.Vector2(a, b));
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, [])) {
        const [p, q, r] = [points[i], points[j], points[k]], turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
        const [a, b, c] = turn ? [p, q, r] : [p, r, q];
        face(at(...a, out), at(...b, out), at(...c, out), tint);
        face(at(...a, -0.3), at(...c, -0.3), at(...b, -0.3), brick);
      }
    };
    const rect = (u, y, w, h, out, tint) => {
      const c = [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]];
      face(at(...c[0], out), at(...c[1], out), at(...c[2], out), tint);
      face(at(...c[0], out), at(...c[2], out), at(...c[3], out), tint);
      for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; face(at(...p, 0), at(...q, 0), at(...q, out), tint); face(at(...p, 0), at(...q, out), at(...p, out), tint); }
    };
    plate(outline, 0.06, kind === 'cornice' ? WHITE : brick);
    // White stone along its edge
    for (let i = 0; i + 1 < outline.length; i++) {
      const p = outline[i], q = outline[i + 1], w = 0.17;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ox = ((q[1] - p[1]) / l) * w, oy = (-(q[0] - p[0]) / l) * w;
      const inner = [[p[0] + ox, p[1] + oy], [q[0] + ox, q[1] + oy]];
      for (const [a, b, c] of [[p, inner[0], inner[1]], [p, inner[1], q]]) face(at(...a, 0.13), at(...b, 0.13), at(...c, 0.13), WHITE);
      face(at(...p, -0.3), at(...p, 0.13), at(...q, 0.13), WHITE);
      face(at(...p, -0.3), at(...q, 0.13), at(...q, -0.3), WHITE);
    }
    if (kind === 'cornice') {
      rect(0, rise * 0.24, length * 1.05, 0.28, 0.5, WHITE);
      for (let k = 0; k < 5; k++) rect(((k + 0.5) / 5 - 0.5) * length * 0.95, 0.05, 0.18, rise * 0.22, 0.34, WHITE);
    } else {
      rect(0, rise * 0.24, 1.15, 1.55, 0.1, WHITE);
      rect(0, rise * 0.24 + 0.12, 0.88, 1.3, 0.13, [0.03, 0.04, 0.05]);
      rect(0, rise * 0.24 + 0.72, 0.88, 0.05, 0.15, WHITE);
    }
    rect(0, kind === 'cornice' ? rise * 0.05 : rise * 0.24 + 1.75, 0.16, 0.2, 1.15, [0.16, 0.1, 0.07]);
    fronts.push(front.geometry());

    // The roof, back from the front as far as the house goes
    let deep = 0;
    for (const p of polygons[0].outer) deep = Math.max(deep, -((p.x - x) * nx + (p.z - z) * nz));
    deep = Math.min(deep, 15);
    if (deep < 3) continue;
    // Only over a house that is as wide as its front all the way back
    const holds = (u, d) => polygonContains(polygons[0], x + ux * u - nx * d, z + uz * u - nz * d);
    while (deep >= 3 && ![-0.8, 0, 0.8].every((s) => holds(s * half, deep - 0.6) && holds(s * half, deep / 2))) deep -= 1.5;
    if (deep < 3) continue;
    const roof = new Pieces(), tint = TILES[Math.floor(rand() * 3)], w = half * 0.97, top = kind === 'cornice' ? rise * 0.85 : rise * 0.86, start = -0.25, hip = kind === 'cornice' ? Math.min(2.6, deep * 0.3) : 0;
    const both = (a, b, c, d) => roof.quad(a, b, c, d, tint);
    both(at(-w, 0, start), at(-w, 0, -deep), at(0, top, -deep), at(0, top, start - hip));
    both(at(w, 0, start), at(0, top, start - hip), at(0, top, -deep), at(w, 0, -deep));
    if (hip) roof.triangle(at(-w, 0, start), at(0, top, start - hip), at(w, 0, start), tint);
    roof.triangle(at(-w, 0, -deep), at(w, 0, -deep), at(0, top, -deep), brick);
    // A chimney
    if (rand() < 0.7) {
      const u = (rand() < 0.5 ? -1 : 1) * w * 0.45, d = -deep * (0.35 + rand() * 0.4), s = 0.32, high = top + 0.7;
      const c = [[u - s, d - s], [u + s, d - s], [u + s, d + s], [u - s, d + s]];
      for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; roof.quad(at(p[0], 0.5, p[1]), at(q[0], 0.5, q[1]), at(q[0], high, q[1]), at(p[0], high, p[1]), brick); }
      roof.quad(...c.map((p) => at(p[0], high, p[1])), [0.12, 0.11, 0.1]);
    }
    roofs.push(roof.geometry());
  }
  const material = (roughness, tiles) => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness, side: THREE.DoubleSide });
    m.colorNode = Fn(() => {
      const tint = attribute('color', 'vec3'), p = positionWorld;
      const weather = noise2D(p.xz.mul(0.8).add(p.y.mul(0.9))).mul(0.3).add(0.85);
      const rows = tiles ? smoothstep(0.0, 0.3, p.y.div(0.27).fract()).mul(0.3).add(0.72) : mix(0.9, 1, step(0.16, p.y.div(0.085).fract()));
      return tint.mul(weather).mul(vec3(rows));
    })();
    return m;
  };
  addChunks(group, fronts, material(0.85, false), { castShadow: true, keep: ['color'] });
  addChunks(group, roofs, material(0.72, true), { castShadow: true, keep: ['color'] });
}
