import * as THREE from 'three/webgpu';
import { Fn, float, color, positionWorld, mod, fract, step, mix } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Traffic signals: the cycle that signal heads show and traffic.js obeys, and the heads themselves (after New York's,
// mrdoob/slop-newyork, MIT)

// Seconds: main roads (group 0 of a junction, see road-network.js) are green until mainAmber and red from mainRed;
// side roads green from mainRed until sideAmber. Pedestrians step off only in the first `walk` seconds of the green of
// the traffic beside them.
const SIGNAL_TIMING = { cycle: 60, mainAmber: 26, mainRed: 30, sideAmber: 56, walk: 7 };
const wrap = (t) => ((t % SIGNAL_TIMING.cycle) + SIGNAL_TIMING.cycle) % SIGNAL_TIMING.cycle;

function signalPhase(time, isMain) {
  const { mainAmber, mainRed, sideAmber } = SIGNAL_TIMING;
  const t = wrap(time);
  if (isMain) return t < mainAmber ? 'green' : t < mainRed ? 'amber' : 'red';
  return t < mainRed ? 'red' : t < sideAmber ? 'green' : 'amber';
}

const walkSignal = (time, isMain) => wrap(time - (isMain ? 0 : SIGNAL_TIMING.mainRed)) < SIGNAL_TIMING.walk;

// A head's lenses stand at these heights, by which the lens material tells them apart
const HEAD_Y = 5.42;
const LENS_Y = [0.36, 0, -0.36];
const HEAD = { w: 0.4, h: 1.12, d: 0.28, lens: 0.145 };

function createSignalLensMaterial(isMain, clock) {
  const { cycle, mainAmber, mainRed, sideAmber } = SIGNAL_TIMING;
  const material = new THREE.MeshBasicNodeMaterial();
  material.colorNode = Fn(() => {
    const t = mod(clock, cycle);
    const top = step(HEAD_Y + 0.18, positionWorld.y);
    const bottom = float(1).sub(step(HEAD_Y - 0.18, positionWorld.y));
    const middle = float(1).sub(top).mul(float(1).sub(bottom));
    const green = isMain ? float(1).sub(step(mainAmber, t)) : step(mainRed, t).mul(float(1).sub(step(sideAmber, t)));
    const amber = isMain ? step(mainAmber, t).mul(float(1).sub(step(mainRed, t))) : step(sideAmber, t);
    const red = isMain ? step(mainRed, t) : float(1).sub(step(mainRed, t));
    const lit = top.mul(red).add(middle.mul(amber)).add(bottom.mul(green));
    const hue = mix(mix(color(0x18ff68), color(0xffaa10), middle), color(0xff2424), top);
    return mix(color(0x14181e), hue.mul(1.35), lit);
  })();
  return material;
}

// WALK, then a flashing hand until the traffic beside it gets its amber, then a steady hand
function createWalkSignalMaterial(isMain, clock) {
  const { cycle, mainAmber, mainRed, sideAmber, walk } = SIGNAL_TIMING;
  const material = new THREE.MeshBasicNodeMaterial();
  material.colorNode = Fn(() => {
    const t = mod(clock.sub(isMain ? 0 : mainRed).add(cycle), cycle);
    const end = isMain ? mainAmber : sideAmber - mainRed;
    const flashing = step(walk, t).mul(float(1).sub(step(end, t)));
    const hand = mix(color(0x14181e), color(0xff5518), float(1).sub(flashing.mul(step(0.5, fract(t)))));
    return mix(hand, color(0xf4f9ff), float(1).sub(step(walk, t)));
  })();
  return material;
}

/** Geometry of a head facing +z, centred on its middle lens: { housing, lenses, walkHousing, walkPanel } */
function createSignalGeometry() {
  const visor = new THREE.CylinderGeometry(HEAD.lens + 0.03, HEAD.lens + 0.03, 0.24, 14, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  return {
    housing: mergeGeometries([
      new THREE.BoxGeometry(HEAD.w, HEAD.h, HEAD.d),
      new THREE.BoxGeometry(0.07, 0.2, 0.07).translate(0, HEAD.h / 2 + 0.1, 0),
      ...LENS_Y.map((y) => visor.clone().translate(0, y, HEAD.d / 2 + 0.12))
    ]),
    lenses: mergeGeometries(LENS_Y.map((y) => new THREE.CircleGeometry(HEAD.lens, 18).translate(0, y, HEAD.d / 2 + 0.004))),
    walkHousing: new THREE.BoxGeometry(0.34, 0.4, 0.24),
    walkPanel: new THREE.PlaneGeometry(0.27, 0.31).translate(0, 0, 0.125)
  };
}

export { signalPhase, walkSignal, createSignalLensMaterial, createWalkSignalMaterial, createSignalGeometry, HEAD_Y };
