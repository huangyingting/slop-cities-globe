// Geodata rings are written as steps of a decimetre from the point before (a ring's first from the last ring's first):
// [points, dx, dz, ...] after one another

/** next(): the next integer of `data`; ring(): the next ring, [{ x, z }] in metres; done(): whether that was all */
export function createReader(data) {
  let i = 0, firstX = 0, firstZ = 0;
  return {
    done: () => i >= data.length,
    next: () => data[i++],
    ring() {
      const count = data[i++];
      const points = [];
      let x = firstX, z = firstZ;
      for (let k = 0; k < count; k++) {
        x += data[i++];
        z += data[i++];
        if (!k) { firstX = x; firstZ = z; }
        points.push({ x: x / 10, z: z / 10 });
      }
      return points;
    }
  };
}

export function decodeRings(data) {
  const reader = createReader(data), rings = [];
  while (!reader.done()) rings.push(reader.ring());
  return rings;
}
