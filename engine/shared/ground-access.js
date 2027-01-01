import { polygonArea } from './polygon.js';

// Index shoreline crossings by horizontal strip. A lake subtracts coverage and
// an island inside it adds it back, regardless of the source rings' winding.
export function createGroundAccess(land, decks = []) {
  const rows = new Map();
  const row = (z) => Math.floor(z / 8);
  function index(lo, hi, item) {
    for (let k = row(lo); k <= row(hi); k++) {
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k).push(item);
    }
  }
  function ring(points, sign) {
    const winding = Math.sign(polygonArea(points)) * sign;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[j], b = points[i];
      if (a.z === b.z) continue;
      const lo = Math.min(a.z, b.z), hi = Math.max(a.z, b.z);
      index(lo, hi, { lo, hi, x: a.x, z: a.z, slope: (b.x - a.x) / (b.z - a.z), delta: a.z < b.z ? winding : -winding });
    }
  }
  for (const { outer, holes } of land) {
    ring(outer, 1);
    for (const hole of holes) ring(hole, -1);
  }
  for (const { x, z, angle, length, width } of decks) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const reach = (Math.abs(s) * length + Math.abs(c) * width) / 2;
    index(z - reach, z + reach, { x, z, c, s, halfL: length / 2, halfW: width / 2 });
  }
  return (x, z) => {
    const items = rows.get(row(z));
    if (!items) return false;
    let coverage = 0;
    for (const edge of items) {
      if (edge.halfL !== undefined) {
        const dx = x - edge.x, dz = z - edge.z;
        if (Math.abs(dx * edge.c + dz * edge.s) <= edge.halfL && Math.abs(dz * edge.c - dx * edge.s) <= edge.halfW) return true;
      } else if (z >= edge.lo && z < edge.hi && x < edge.x + (z - edge.z) * edge.slope) {
        coverage += edge.delta;
      }
    }
    return coverage > 0;
  };
}

export function supported(onGround, mode, x, z, heading) {
  if (mode === 'helicopter') return true;
  if (!onGround(x, z)) return false;
  if (mode === 'person') return true;
  const sin = Math.sin(heading), cos = Math.cos(heading);
  const reach = mode === 'car' ? 2.18 : mode === 'cyclist' ? 0.85 : 0.55;
  const dx = sin * reach, dz = cos * reach;
  if (!onGround(x + dx, z + dz) || !onGround(x - dx, z - dz)) return false;
  if (mode !== 'car') return true;
  const wx = cos * 0.86, wz = -sin * 0.86;
  return onGround(x + wx, z + wz) && onGround(x - wx, z - wz)
    && onGround(x + dx + wx, z + dz + wz) && onGround(x + dx - wx, z + dz - wz)
    && onGround(x - dx + wx, z - dz + wz) && onGround(x - dx - wx, z - dz - wz);
}

export function canMove(onGround, entity, x, z, fromX = entity.position.x, fromZ = entity.position.z) {
  const dx = x - fromX, dz = z - fromZ;
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz))));
  for (let i = 1; i <= steps; i++) {
    if (!supported(onGround, entity.type, fromX + dx * i / steps, fromZ + dz * i / steps, entity.heading)) return false;
  }
  return true;
}
