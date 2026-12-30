import * as THREE from 'three/webgpu';
import { CITY } from '../city/active-city.js';
import { RAILCARS } from '../city/cable-car.js';

// Riding the buses, trams and cable cars that go about in the traffic: wave one down from the sidewalk, get on, look
// out of the front, and get off where you like.

const HAIL_REACH = 65; // m
const BOARD_REACH = 4.5; // m from its body
const HAILED_REACH = 15; // the same for one that stopped for the player, maybe in a lane further out
const STANDING = 0.6; // m/s
const PATIENCE = 14; // s it stands waiting for whoever waved

const title = (text) => text.toLowerCase().replace(/(^|[\s./(-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());

function nameOf(v) {
  if (v.cable) return RAILCARS[CITY.tracks.car].name;
  const [route, destination] = CITY.vehicles.bus.routes[v.variant % CITY.vehicles.bus.routes.length];
  return `Bus ${route} to ${title(destination.replace(/^\+/, ''))}`;
}

export function createRides({ trafficSystem, controllerManager, getLabel }) {
  const vehicles = [...trafficSystem.buses, ...trafficSystem.cableCars];
  const { person } = controllerManager.entities;
  const curb = trafficSystem.network.keepLeft ? -1 : 1;
  // What the cameras follow on board
  const seat = {
    type: 'ride', position: new THREE.Vector3(), heading: 0, speed: 0, cameraTargetOffset: new THREE.Vector3(0, 1.2, 0),
    chaseDistance: 13, chaseHeight: 4.4, seat: { ahead: 6, eye: 2.3 }
  };
  let aboard = null;
  let hailed = null, waited = 0;
  let leaving = false;

  /** Where the player is seen from vehicle `v`: metres ahead of its middle, and to its body */
  function relate(v) {
    const heading = v.yaw + v.yawOffset, sin = Math.sin(heading), cos = Math.cos(heading);
    const dx = person.position.x - v.x, dz = person.position.z - v.z;
    const ahead = dx * sin + dz * cos, across = Math.abs(dx * cos - dz * sin);
    return { ahead, across, reach: Math.hypot(Math.max(0, Math.abs(ahead) - v.half), Math.max(0, across - v.halfWidth)) };
  }

  /** The one to get on now, or else the next to come by */
  function nearest() {
    let best = null;
    for (const v of vehicles) {
      if (!v.edge) continue;
      const at = relate(v), here = at.reach < (v === hailed ? HAILED_REACH : BOARD_REACH) && v.speed < STANDING;
      if (!here && (at.across > 24 || at.ahead < 4 || at.ahead > HAIL_REACH)) continue;
      const rank = (here ? 0 : 100) + at.reach + (v === hailed ? -50 : 0);
      if (!best || rank < best.rank) best = { v, here, rank };
    }
    return best;
  }

  function release() {
    if (hailed) hailed.halt = null;
    hailed = null;
    waited = 0;
  }

  function board(v) {
    release();
    aboard = v;
    leaving = false;
    v.boarded = true;
    const bus = !v.cable, decks = bus ? CITY.vehicles.bus.decks ?? 1 : 1;
    seat.seat.ahead = v.half + 0.15;
    seat.seat.eye = decks > 1 ? 3.7 : 2.25;
    seat.chaseDistance = v.half * 2 + 1;
    seat.chaseHeight = decks > 1 ? 5.4 : 3.8;
    controllerManager.resetInput();
    controllerManager.passenger = seat;
    follow();
  }

  function follow() {
    const { position } = seat;
    position.set(aboard.x, 0, aboard.z);
    seat.heading = aboard.yaw + aboard.yawOffset;
    seat.speed = aboard.speed;
    person.position.copy(position);
    person.heading = seat.heading;
  }

  function letGo() {
    aboard.halt = null;
    aboard.boarded = false;
    aboard = null;
    leaving = false;
  }

  function alight() {
    const v = aboard, sin = Math.sin(seat.heading), cos = Math.cos(seat.heading);
    const out = curb * (v.halfWidth + 1.1), ahead = v.half * 0.5;
    letGo();
    controllerManager.teleportActiveTo(v.x + sin * ahead - cos * out, v.z + cos * ahead + sin * out, seat.heading);
  }

  return {
    get aboard() { return aboard; },
    act() {
      if (aboard) {
        if (aboard.speed < STANDING) alight();
        else {
          leaving = !leaving;
          aboard.halt = leaving || null;
        }
        return;
      }
      if (controllerManager.activeMode !== 'person') return;
      const found = nearest();
      if (!found) return;
      if (found.here) board(found.v);
      else if (found.v === hailed) release();
      else {
        release();
        hailed = found.v;
        hailed.halt = { x: person.position.x, z: person.position.z };
      }
    },
    /** After the traffic has moved, before the cameras do */
    update(dt) {
      if (aboard) {
        if (controllerManager.passenger !== seat || !aboard.edge) { // took off some other way
          letGo();
          return;
        }
        follow();
        if (aboard.cable && !aboard.edge.tracks && !aboard.conn) { // the end of the line
          leaving = true;
          aboard.halt = true;
        }
        if (leaving && aboard.speed < STANDING) alight();
      } else if (hailed) {
        const at = relate(hailed);
        if (hailed.speed < STANDING) waited += dt;
        if (controllerManager.activeMode !== 'person' || waited > PATIENCE || at.ahead < -30 || at.reach > HAIL_REACH * 1.4) release();
      }
    },
    /** What the interface shows of it, or null with nothing coming */
    card() {
      if (aboard) {
        return {
          kind: 'ride', tone: 'ride', title: nameOf(aboard), detail: leaving ? 'Stopping for you' : getLabel(aboard.x, aboard.z).split(' · ')[0],
          action: leaving ? 'Stay on' : 'Get off'
        };
      }
      if (controllerManager.activeMode !== 'person') return null;
      const found = nearest();
      if (!found) return null;
      const coming = found.v === hailed;
      return {
        kind: 'ride', title: nameOf(found.v), detail: found.here ? 'It’s waiting' : coming ? 'It’s stopping for you' : 'Coming your way',
        action: found.here ? 'Get on' : coming ? 'Let it pass' : 'Wave it down'
      };
    }
  };
}
