import * as THREE from 'three/webgpu';
import { Fn, float, floor, fract, fwidth, hash, mix, sin, smoothstep, step, time, uv, vec2, vec3 } from 'three/tsl';
import { footingOf } from '../../engine/shared/terrain.js';
import { decodeBuildings } from './buildings.js';

// Big video screens on the walls that look onto a square. What they show is made up as it plays: bands, rings and
// tiles of colour, a new programme every few seconds

function programme(seed) {
  const material = new THREE.MeshBasicNodeMaterial();
  material.colorNode = Fn(() => {
    const p = uv().toVar(), clock = time.mul(0.16).add(seed * 7.3), show = floor(clock), t = fract(clock);
    const pick = (k) => hash(show.mul(13.1).add(k + seed * 31.7));
    const hue = (k) => { const h = pick(k).mul(6.283); return vec3(sin(h), sin(h.add(2.1)), sin(h.add(4.2))).mul(0.45).add(0.55); };
    const [a, b, c] = [hue(1), hue(2), hue(3)];
    const q = p.sub(vec2(pick(5).mul(0.6).add(0.2), pick(6).mul(0.6).add(0.2))).mul(vec2(1.6, 1));
    const rings = smoothstep(0.45, 0.55, fract(q.length().mul(5).sub(t.mul(3))));
    const bands = smoothstep(0.4, 0.5, fract(p.x.mul(3).add(p.y.mul(pick(7).mul(4).sub(2))).add(t.mul(1.5))));
    const cell = floor(p.mul(vec2(12, 7))), tiles = step(0.5, hash(cell.x.add(cell.y.mul(17)).add(show).add(floor(t.mul(12)))));
    const kind = pick(9), picture = mix(mix(rings, bands, step(0.36, kind)), tiles, step(0.72, kind));
    const title = step(0.12, p.y).mul(step(p.y, 0.3)).mul(step(0.08, p.x)).mul(step(p.x, t.mul(1.4).min(0.92)));
    const image = mix(mix(a, b, picture), c.mul(0.4).add(0.6), title.mul(step(0.3, pick(10))));
    const cut = smoothstep(0, 0.04, t).mul(smoothstep(1, 0.96, t)).mul(0.85).add(0.15);
    // The rows of lamps, close up
    const rows = p.x.mul(260), lamps = float(1).sub(smoothstep(0.35, 0.5, fract(rows).sub(0.5).abs()).mul(smoothstep(0.5, 0.2, fwidth(rows))).mul(0.25));
    return image.mul(cut).mul(lamps).mul(1.35);
  })();
  return material;
}

/** `spots`: [[latitude, longitude, how far away walls may be (m), how many]] */
export function buildScreens(group, config, spots) {
  const frame = new THREE.MeshStandardNodeMaterial({ color: 0x17191c, roughness: 0.5, metalness: 0.4 });
  const buildings = [...decodeBuildings(config.GEO.buildings)].filter((b) => b.base < 0.5);
  let seed = 1;
  for (const [lat, lon, reach, most] of spots) {
    const c = config.project(lat, lon), walls = [];
    for (const b of buildings) {
      if (b.top < 17 || Math.hypot(b.cx - c.x, b.cz - c.z) > reach + 40) continue;
      const { outer } = b.polygons[0];
      let area = 0;
      for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) area += outer[j].x * outer[i].z - outer[i].x * outer[j].z;
      const way = Math.sign(area);
      outer.forEach((p, i) => {
        const q = outer[(i + 1) % outer.length], length = Math.hypot(q.x - p.x, q.z - p.z);
        if (length < 7) return;
        const ux = (q.x - p.x) / length, uz = (q.z - p.z) / length, nx = uz * way, nz = -ux * way;
        const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, away = Math.hypot(c.x - x, c.z - z);
        if (away > reach || ((c.x - x) * nx + (c.z - z) * nz) / away < 0.5) return;
        walls.push({ x, z, nx, nz, length, top: b.top, lift: footingOf(outer).lift, away, building: b });
      });
    }
    const used = new Set();
    let left = most;
    for (const w of walls.sort((a, b) => a.away - a.length * 1.5 - (b.away - b.length * 1.5))) {
      if (!left || used.has(w.building)) continue;
      used.add(w.building);
      left--;
      const width = Math.min(w.length * 0.86, 24), height = Math.min(width * 0.62, w.top - 9), y = Math.min(w.top - height / 2 - 1.5, 9 + height / 2 + (seed % 3) * 2);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), programme(seed++));
      const back = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, height + 0.7, 0.5), frame);
      for (const [mesh, out] of [[back, 0.3], [panel, 0.58]]) {
        mesh.position.set(w.x + w.nx * out, y + w.lift, w.z + w.nz * out);
        mesh.rotation.y = Math.atan2(w.nx, w.nz);
        group.add(mesh);
      }
      panel.name = 'Screen';
    }
  }
}
