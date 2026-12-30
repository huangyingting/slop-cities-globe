// Ways through the city's road graph (engine/city/road-network.js): along its lanes, the way traffic drives them, by
// the turns it may take.

const CELL = 64; // m
const SNAP = 60; // m from a road's middle at most
const TURN_COST = { S: 0, L: 14, R: 14 }; // m
const ABOUT_TURN = 120; // m: what setting off against the player's heading costs

const middle = (e) => (e.lanes[0] + e.lanes[e.lanes.length - 1]) / 2;
const along = (e, s, off = middle(e)) => ({ x: e.sx + e.dx * s + e.rx * off, z: e.sz + e.dz * s + e.rz * off });

function createQueue() {
  const heap = [];
  return {
    push(item, cost) {
      let i = heap.length;
      while (i > 0) {
        const up = (i - 1) >> 1;
        if (heap[up].cost <= cost) break;
        heap[i] = heap[up];
        i = up;
      }
      heap[i] = { item, cost };
    },
    pop() {
      const first = heap[0], last = heap.pop();
      if (heap.length) {
        let i = 0;
        for (let c = 1; c < heap.length; c = i * 2 + 1) {
          if (c + 1 < heap.length && heap[c + 1].cost < heap[c].cost) c++;
          if (heap[c].cost >= last.cost) break;
          heap[i] = heap[c];
          i = c;
        }
        heap[i] = last;
      }
      return first;
    },
    get size() { return heap.length; }
  };
}

/** From the end of one road into the next, rounding the corner */
function roundCorner(points, a, e, b, f) {
  const cross = e.dx * f.dz - e.dz * f.dx;
  if (Math.abs(cross) > 0.2) {
    const t = ((b.x - a.x) * f.dz - (b.z - a.z) * f.dx) / cross;
    if (t > 0 && t < 40) {
      const cx = a.x + e.dx * t, cz = a.z + e.dz * t;
      for (let k = 1; k < 6; k++) {
        const u = k / 6, v = 1 - u;
        points.push({ x: v * v * a.x + 2 * u * v * cx + u * u * b.x, z: v * v * a.z + 2 * u * v * cz + u * u * b.z });
      }
    }
  }
  points.push(b);
}

export function createRouter({ edges }) {
  const cells = new Map();
  for (const e of edges) {
    for (let s = 0; ; s = Math.min(e.len, s + CELL / 2)) {
      const key = `${Math.floor((e.sx + e.dx * s) / CELL)},${Math.floor((e.sz + e.dz * s) / CELL)}`;
      if (!cells.has(key)) cells.set(key, new Set());
      cells.get(key).add(e);
      if (s >= e.len) break;
    }
  }

  /** The roads by a place, nearest first: { e, s: how far along it, distance } */
  function near(x, z, reach = SNAP) {
    const found = [];
    const ring = Math.ceil(reach / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), seen = new Set();
    for (let i = cx - ring; i <= cx + ring; i++) {
      for (let j = cz - ring; j <= cz + ring; j++) {
        for (const e of cells.get(`${i},${j}`) ?? []) {
          if (seen.has(e)) continue;
          seen.add(e);
          const s = Math.max(0, Math.min(e.len, (x - e.sx) * e.dx + (z - e.sz) * e.dz));
          const p = along(e, s), distance = Math.hypot(p.x - x, p.z - z);
          if (distance <= reach) found.push({ e, s, distance });
        }
      }
    }
    return found.sort((a, b) => a.distance - b.distance);
  }

  /**
   * The way from `from` ({ x, z, heading }) to `to` ({ x, z }, or { e, s } on a road): { points: [{ x, z }, ...],
   * length }, or null without one.
   */
  function route(from, to) {
    const starts = near(from.x, from.z, 160).slice(0, 6);
    const ends = to.e ? [to] : near(to.x, to.z, 260).slice(0, 2);
    if (!starts.length || !ends.length) return null;
    const goals = new Map();
    for (const end of ends) goals.set(end.e, end);
    const best = new Map(), before = new Map(), done = new Set(), queue = createQueue();
    const hx = Math.sin(from.heading ?? 0), hz = Math.cos(from.heading ?? 0);
    const reach = (e, cost, previous) => {
      if (done.has(e) || cost >= (best.get(e) ?? Infinity)) return;
      best.set(e, cost);
      before.set(e, previous);
      queue.push(e, cost);
    };
    // The cost of a road is counted at its start: a goal behind the player on its own road takes a way round
    let direct = null;
    for (const { e, s, distance } of starts) {
      const base = distance * 3 + (from.heading !== undefined && e.dx * hx + e.dz * hz < -0.2 ? ABOUT_TURN : 0);
      const goal = goals.get(e);
      if (goal && goal.s >= s) {
        const cost = base + goal.s - s;
        if (!direct || cost < direct.cost) direct = { cost, e, s, goal };
      }
      for (const m of e.moves) {
        reach(m.to, base + e.len - s + TURN_COST[m.turn], { start: { e, s } });
      }
    }
    let arrived = null;
    while (queue.size) {
      const { item: e, cost } = queue.pop();
      if (done.has(e)) continue;
      done.add(e);
      if (arrived && cost >= arrived.cost) break;
      const goal = goals.get(e);
      if (goal && (!arrived || cost + goal.s < arrived.cost)) arrived = { cost: cost + goal.s, e, goal };
      for (const m of e.moves) reach(m.to, cost + e.len + Math.hypot(m.to.sx - e.sx - e.dx * e.len, m.to.sz - e.sz - e.dz * e.len) + TURN_COST[m.turn], { e });
    }
    const points = [];
    if (direct && (!arrived || direct.cost <= arrived.cost)) {
      points.push(along(direct.e, direct.s), along(direct.e, direct.goal.s));
    } else if (arrived) {
      const chain = [arrived.e];
      let start = null;
      for (let e = arrived.e; !start;) {
        const p = before.get(e);
        if (p.start) start = p.start;
        else chain.push(e = p.e);
      }
      chain.reverse();
      points.push(along(start.e, start.s));
      let previous = start.e;
      let tail = along(previous, previous.len);
      points.push(tail);
      for (const e of chain) {
        roundCorner(points, tail, previous, along(e, 0), e);
        tail = along(e, e === arrived.e && e === chain[chain.length - 1] ? arrived.goal.s : e.len);
        points.push(tail);
        previous = e;
      }
    } else {
      return null;
    }
    let length = 0;
    for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
    return { points, length };
  }

  return { near, route, along };
}

/** Where a path passes nearest to a place, looking on from segment `first`: { index, x, z, distance, remaining } */
export function projectOnto(points, x, z, first = 0, last = points.length - 1) {
  let best = null;
  for (let i = first; i < last; i++) {
    const a = points[i], b = points[i + 1], dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const px = a.x + dx * t, pz = a.z + dz * t, distance = Math.hypot(px - x, pz - z);
    if (!best || distance < best.distance) best = { index: i, x: px, z: pz, distance };
  }
  if (!best) return null;
  best.remaining = 0;
  let from = best;
  for (let i = best.index + 1; i < points.length; i++) {
    best.remaining += Math.hypot(points[i].x - from.x, points[i].z - from.z);
    from = points[i];
  }
  return best;
}
