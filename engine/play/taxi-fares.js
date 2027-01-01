import * as THREE from 'three/webgpu';
import { float, smoothstep, uniform, uv } from 'three/tsl';
import { groundAt } from '../shared/terrain.js';
import { PersonCrowd, PersonRig } from '../city/pedestrians.js';

// Driving a taxi: passengers wait at the curb, want to go somewhere in the city, and pay for the ride, more for a quick
// and gentle one. Nobody is ever lost for being late.

const PICKUP_COLOR = '#ff9d0a';
const DROPOFF_COLOR = '#19b5d8';
const STOP_REACH = 9; // m from the stop to the car
const STOP_SPEED = 1.2; // m/s
const WALK_TIME = 1.7; // s between the curb and the car
const PAID_TIME = 5; // s the receipt shows
const PICKUP_RANGE = [120, 520]; // m from the car
const PICKUP_WAY = 900; // m to drive there, if there is anybody that near
const RIDE_RANGE = [600, 2300]; // m from there
const RIDE_WAY = 3200; // m to drive, if there is anywhere to go that near
const PLACE_SHARE = 0.45; // of the rides that go to one of the city's sights
const EASY_SPEED = 7; // m/s on average earns some of the bonus
const BONUS = 0.4; // of the fare
const BUMP = 3.5; // m/s of speed lost at once

// Roughly what a cab costs there by day: to start with, per kilometre, and the smallest coin
const TARIFFS = {
  'new-york': ['$', 3, 2.2, 0.1], 'hong-kong': ['HK$', 29, 10.5, 0.1], london: ['£', 4.2, 2.8, 0.2], paris: ['€', 3, 1.3, 0.1],
  amsterdam: ['€', 4.2, 2.8, 0.1], barcelona: ['€', 2.6, 1.3, 0.05], sydney: ['A$', 5, 2.6, 0.1], singapore: ['S$', 4.6, 0.9, 0.05],
  shanghai: ['¥', 14, 2.7, 1], chicago: ['$', 3.25, 1.4, 0.25], istanbul: ['₺', 55, 37, 1], rio: ['R$', 6.2, 3.1, 0.1],
  shenzhen: ['¥', 10, 2.6, 1], taipei: ['NT$', 85, 25, 5], auckland: ['NZ$', 4, 3.2, 0.1],
  dubai: ['AED ', 5, 2.2, 0.5], nairobi: ['KSh ', 150, 55, 10], toronto: ['C$', 4.25, 1.75, 0.25], 'buenos-aires': ['AR$', 1800, 900, 100],
  macau: ['MOP ', 21, 8, 1], guangzhou: ['¥', 12, 2.6, 1], wuhan: ['¥', 10, 2.4, 1],
  xining: ['¥', 8, 1.6, 1], seoul: ['₩', 4800, 760, 100], bangkok: ['฿', 35, 6.5, 1],
  seattle: ['$', 5, 1.9, 0.1], 'san-francisco': ['$', 4.2, 2, 0.05], tokyo: ['¥', 500, 390, 10]
};
const tariffOf = (id) => {
  const [symbol, start, perKm, step] = TARIFFS[id] ?? ['$', 3, 2, 0.1];
  return {
    round: (v) => Math.round(v / step) * step,
    price: (metres) => Math.ceil((start + perKm * metres / 1000) / step) * step,
    text: (v) => symbol + (step >= 1 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2))
  };
};
const distanceText = (m) => (m >= 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(m / 10) * 10)} m`);
const placeName = (label) => label.split(' · ')[0];

/** A ring on the road where to stop, under a tall light that can be seen from the next street */
function createBeacon(scene) {
  const tint = uniform(new THREE.Color()), group = new THREE.Group();
  const material = (opacity) => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    m.colorNode = tint;
    m.opacityNode = opacity;
    return m;
  };
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.1, 48).rotateX(-Math.PI / 2), material(float(0.9)));
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 60, 20, 1, true).translate(0, 30, 0), material(smoothstep(1, 0, uv().y).mul(0.42)));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 20).rotateX(Math.PI), material(float(0.95)));
  ring.position.y = 0.14;
  group.add(ring, column, tip);
  group.name = 'FareBeacon';
  group.position.y = -500;
  for (const mesh of group.children) mesh.renderOrder = 998;
  scene.add(group);
  return {
    show(at, color) {
      tint.value.set(color);
      group.position.set(at.x, groundAt(at.x, at.z), at.z);
      group.visible = true;
    },
    hide() { group.visible = false; },
    update(elapsed) {
      if (!group.visible) return;
      tip.position.y = 4.2 + Math.sin(elapsed * 3) * 0.25;
      ring.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.05);
      group.updateMatrixWorld(true);
    }
  };
}

export function createTaxiFares(scene, { city, network, navigation, controllerManager, chime }) {
  const { router } = navigation;
  const { edges, keepLeft } = network;
  const curb = keepLeft ? -1 : 1;
  const tariff = tariffOf(city.id);
  const beacon = createBeacon(scene);
  const crowd = new PersonCrowd(1, { farDistance: Infinity });
  for (const mesh of crowd.meshes) scene.add(mesh);
  const ground = (controllers, x, z) => controllers.getGroundHeight(x, z, 'person');
  const { car } = controllerManager.entities;

  const key = `slop-unified:${city.id}:taxi`;
  const shift = { earned: 0, fares: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.earned >= 0 && saved?.fares >= 0) Object.assign(shift, { earned: saved.earned, fares: saved.fares });
  } catch { /* Storage is optional. */ }

  // off: free to roam; pickup, boarding, ride, alighting, paid: a fare
  let phase = 'off';
  let clock = 0; // s in this phase
  let rig = null;
  let pickup = null, drop = null;
  let fare = 0, allowed = 0, bumps = 0, receipt = null, notice = null;
  let lastSpeed = 0;

  /** Where a car can stop on road `e`, `s` metres along, and somebody wait by it; or null */
  function stopOn(e, s) {
    if (e.len < 34 || s < 12 || s > e.len - 10) return null;
    const at = router.along(e, s, keepLeft ? e.lanes[0] : e.lanes[e.lanes.length - 1]);
    for (let off = e.half + 0.9; off < e.half + 4; off += 0.6) {
      const p = router.along(e, s, curb * off);
      if (!controllerManager.isPointOnSidewalk(p.x, p.z)) continue;
      if (controllerManager.nearColliders(p.x, p.z, 0.7).some((c) => (c.minY ?? 0) < 2 && p.x > c.minX - 0.5 && p.x < c.maxX + 0.5 && p.z > c.minZ - 0.5 && p.z < c.maxZ + 0.5)) continue;
      return { e, s, ...at, heading: Math.atan2(e.dx, e.dz), curb: p, name: placeName(city.getLocationLabel(p.x, p.z)) };
    }
    return null;
  }

  function randomStop(from, [min, max]) {
    const reach = [];
    for (const e of edges) {
      const d = Math.hypot(e.sx + e.dx * e.len / 2 - from.x, e.sz + e.dz * e.len / 2 - from.z);
      if (d > min && d < max) reach.push(e);
    }
    for (let tries = 0; tries < 40 && reach.length; tries++) {
      const e = reach[Math.floor(Math.random() * reach.length)];
      const stop = stopOn(e, 12 + Math.random() * (e.len - 22));
      if (stop) return stop;
    }
    return null;
  }

  function sightStop(from) {
    const sights = city.teleports.filter((t) => {
      const d = Math.hypot(t.x - from.x, t.z - from.z);
      return d > RIDE_RANGE[0] && d < RIDE_RANGE[1] * 1.3;
    });
    const sight = sights[Math.floor(Math.random() * sights.length)];
    if (!sight) return null;
    for (const { e, s } of router.near(sight.x, sight.z, 90)) {
      const stop = stopOn(e, Math.max(12, Math.min(e.len - 10, s)));
      if (stop) return { ...stop, name: sight.name };
    }
    return null;
  }

  /** A stop that can be driven to from there, and the way: the first within `near` m of driving, or else the nearest */
  function find(from, propose, near = Infinity) {
    let best = null;
    for (let tries = 0; tries < 6; tries++) {
      const stop = propose();
      const way = stop && router.route(from, stop);
      if (way && (!best || way.length < best.way.length)) best = { stop, way };
      if (best && best.way.length < near) break;
    }
    return best;
  }

  function enter(next) {
    phase = next;
    clock = 0;
  }

  function nextFare() {
    const found = find({ x: car.position.x, z: car.position.z, heading: car.heading }, () => randomStop(car.position, PICKUP_RANGE), PICKUP_WAY);
    const ride = found && find(found.stop, () => (Math.random() < PLACE_SHARE && sightStop(found.stop)) || randomStop(found.stop, RIDE_RANGE), RIDE_WAY);
    if (!ride) {
      end();
      notice = 'Nobody is waiting around here';
      return;
    }
    pickup = found.stop;
    drop = ride.stop;
    fare = tariff.price(ride.way.length);
    allowed = ride.way.length / EASY_SPEED + 25;
    bumps = 0;
    rig = new PersonRig({ seed: 2 + Math.random() * 90, female: Math.random() < 0.5, scale: 0.94 + Math.random() * 0.1, hair: Math.random() * 0.6 });
    enter('pickup');
    lead(pickup, PICKUP_COLOR);
    chime([880, 660]);
  }

  function lead(stop, color) {
    beacon.show(stop, color);
    navigation.setTarget({ x: stop.x, z: stop.z, e: stop.e, s: stop.s, color });
  }

  function end() {
    enter('off');
    notice = null;
    pickup = drop = rig = null;
    beacon.hide();
    navigation.setTarget(null);
  }

  const bonusShare = () => Math.max(0, 1 - clock / (allowed * 1.6)) * Math.max(0, 1 - bumps * 0.25);

  function pay() {
    const extra = tariff.round(fare * BONUS * receipt.share);
    shift.earned += fare + extra;
    shift.fares++;
    receipt = { ...receipt, extra };
    try { localStorage.setItem(key, JSON.stringify(shift)); } catch { /* Storage is optional. */ }
    chime([1175, 1568, 2093]);
  }

  const stopped = (stop) => Math.hypot(car.position.x - stop.x, car.position.z - stop.z) < STOP_REACH && Math.abs(car.speed) < STOP_SPEED;

  function placePassenger(dt) {
    crowd.begin();
    const stop = phase === 'pickup' || phase === 'boarding' ? pickup : phase === 'alighting' || phase === 'paid' ? drop : null;
    if (stop && rig && Math.hypot(stop.x - car.position.x, stop.z - car.position.z) < 260) {
      const away = phase === 'boarding' ? clock / WALK_TIME : phase === 'alighting' ? 1 - clock / WALK_TIME : 0;
      const u = Math.max(0, Math.min(1, away)) * 0.8;
      const x = stop.curb.x + (car.position.x - stop.curb.x) * u, z = stop.curb.z + (car.position.z - stop.curb.z) * u;
      const toCar = Math.atan2(car.position.x - stop.curb.x, car.position.z - stop.curb.z);
      const heading = phase === 'pickup' ? Math.atan2(stop.x - stop.curb.x, stop.z - stop.curb.z) : phase === 'boarding' ? toCar : toCar + Math.PI;
      if (!rig.placed) rig.reset(x, z, heading, ground, controllerManager);
      rig.update(dt, x, z, heading, ground, controllerManager);
      crowd.add(rig, 0);
    } else if (rig) rig.placed = false;
    crowd.end();
  }

  return {
    get working() { return phase !== 'off'; },
    toggle() {
      if (phase === 'off') nextFare();
      else end();
    },
    end() { if (phase !== 'off') end(); },
    update(dt, elapsed) {
      if (phase === 'off' && !beacon.started) {
        beacon.started = true;
        beacon.hide();
      }
      if (phase !== 'off') {
        clock += dt;
        if (phase === 'ride' && lastSpeed - Math.abs(car.speed) > BUMP) bumps++;
        lastSpeed = Math.abs(car.speed);
        if (phase === 'pickup' && stopped(pickup)) enter('boarding');
        else if (phase === 'boarding') {
          if (!stopped(pickup)) enter('pickup');
          else if (clock > WALK_TIME) {
            enter('ride');
            lead(drop, DROPOFF_COLOR);
            chime([660, 990]);
          }
        } else if (phase === 'ride' && stopped(drop)) {
          receipt = { share: bonusShare() };
          enter('alighting');
          beacon.hide();
          navigation.setTarget(null);
          pay();
        } else if (phase === 'alighting' && clock > WALK_TIME) enter('paid');
        else if (phase === 'paid' && clock > PAID_TIME) nextFare();
      }
      placePassenger(dt);
      beacon.update(elapsed);
    },
    /** What the interface shows of it */
    card() {
      const total = shift.fares ? `Earned ${tariff.text(shift.earned)} from ${shift.fares} ${shift.fares === 1 ? 'fare' : 'fares'}` : null;
      const left = navigation.remaining;
      const away = left === null ? null : left < 25 ? 'Pull over at the ring' : distanceText(left);
      switch (phase) {
        case 'off': return { kind: 'taxi', action: 'Pick up passengers', title: null, detail: notice };
        case 'pickup': return { kind: 'taxi', tone: 'pickup', title: `Pick up at ${pickup.name}`, detail: away, note: total, action: 'End shift' };
        case 'boarding': return { kind: 'taxi', tone: 'pickup', title: 'Your passenger gets in', detail: `To ${drop.name}`, note: total, action: 'End shift' };
        case 'ride': return {
          kind: 'taxi', tone: 'ride', title: `Drive to ${drop.name}`, detail: `${away ? `${away} · ` : ''}${tariff.text(fare)}`,
          bar: bonusShare(), barLabel: `Tip for a quick, gentle ride: ${tariff.text(tariff.round(fare * BONUS * bonusShare()))}`, note: total, action: 'End shift'
        };
        default: return {
          kind: 'taxi', tone: 'paid', title: `${tariff.text(fare + receipt.extra)} earned`,
          detail: receipt.extra ? `${tariff.text(fare)} and a ${tariff.text(receipt.extra)} tip` : 'No tip this time', note: total, action: 'End shift'
        };
      }
    }
  };
}
