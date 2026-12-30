// Fixed and circling cameras at mapped places: [latitude, longitude, height (m)]

/** Looks from one place to another, drifting a little from side to side */
export function scenic(project, { id, name, fov, from, to, sway = 4 }) {
  const a = project(from[0], from[1]), b = project(to[0], to[1]);
  const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const sx = -(b.z - a.z) / length, sz = (b.x - a.x) / length;
  return {
    id, name, fov, category: 'scenic',
    place(elapsed, position, lookAt) {
      const drift = Math.sin(elapsed * 0.2) * sway;
      position.set(a.x + sx * drift, from[2], a.z + sz * drift);
      lookAt.set(b.x, to[2], b.z);
    }
  };
}

/** Circles a place */
export function orbit(project, { id, name, fov, around, radius, height, look }) {
  const c = project(around[0], around[1]);
  return {
    id, name, fov, category: 'scenic',
    place(elapsed, position, lookAt) {
      const angle = elapsed * 0.06 + 0.7, r = radius * (1 + Math.sin(elapsed * 0.21) * 0.18);
      position.set(c.x + Math.cos(angle) * r, height * (1 + Math.cos(elapsed * 0.17) * 0.22), c.z + Math.sin(angle) * r);
      lookAt.set(c.x, look, c.z);
    }
  };
}
