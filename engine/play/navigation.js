import * as THREE from 'three/webgpu';
import { abs, float, fract, positionView, smoothstep, time, uv, uniform } from 'three/tsl';
import { groundAt } from '../shared/terrain.js';
import { createRouter, projectOnto } from './routing.js';

// Shows the way along real streets: on the maps to wherever is marked there, and for a job (setTarget) on the road too.

const CHECK_INTERVAL = 0.4; // s
const REROUTE_INTERVAL = 1.5;
const OFF_ROUTE = 24; // m
const JUMP = 40; // m between two checks: teleported
const ARRIVED = 30; // m from a mark on the map, where its route ends
const RIBBON_STEP = 3; // m
const RIBBON_ROWS = 80;
const RIBBON_WIDTH = 0.8;
const RIBBON_LIFT = 0.09; // over the road markings

/** Arrows running along the road ahead */
function createRibbon(scene) {
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(RIBBON_ROWS * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const uvs = new THREE.BufferAttribute(new Float32Array(RIBBON_ROWS * 4), 2).setUsage(THREE.DynamicDrawUsage);
  const index = [];
  for (let i = 0; i + 1 < RIBBON_ROWS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('uv', uvs);
  geometry.setIndex(index);
  const tint = uniform(new THREE.Color());
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  material.colorNode = tint;
  // chevrons 6 m apart, fading out ahead
  const across = abs(uv().x.sub(0.5)).mul(2);
  const chevron = fract(uv().y.div(6).add(across.mul(0.2)).sub(time.mul(0.6)));
  const mark = smoothstep(0.42, 0.5, chevron).mul(smoothstep(0.86, 0.78, chevron));
  material.opacityNode = mark.mul(0.75).add(0.16).mul(smoothstep(1, 0.86, across)).mul(smoothstep(230, 120, positionView.z.negate())).mul(float(0.95));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'RouteRibbon';
  mesh.frustumCulled = false;
  mesh.renderOrder = 997;
  scene.add(mesh);

  return {
    mesh,
    hide() { mesh.visible = false; },
    /** `points`: the path from the player on; `offset`: metres of the way already driven, so that the arrows stay put */
    draw(points, offset, color) {
      let rows = 0, segment = 0, into = 0;
      const p = positions.array, t = uvs.array;
      for (; rows < RIBBON_ROWS && segment + 1 < points.length; rows++) {
        const a = points[segment], b = points[segment + 1], length = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6;
        const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length;
        const x = a.x + dx * into, z = a.z + dz * into, o = rows * 6;
        for (const [k, side] of [[0, -1], [1, 1]]) {
          const px = x - dz * side * RIBBON_WIDTH / 2, pz = z + dx * side * RIBBON_WIDTH / 2;
          p[o + k * 3] = px;
          p[o + k * 3 + 1] = groundAt(px, pz) + RIBBON_LIFT;
          p[o + k * 3 + 2] = pz;
          t[rows * 4 + k * 2] = k;
          t[rows * 4 + k * 2 + 1] = offset + rows * RIBBON_STEP;
        }
        for (into += RIBBON_STEP; segment + 1 < points.length;) {
          const from = points[segment], to = points[segment + 1], l = Math.hypot(to.x - from.x, to.z - from.z);
          if (into <= l) break;
          into -= l;
          segment++;
        }
      }
      positions.needsUpdate = uvs.needsUpdate = true;
      geometry.setDrawRange(0, Math.max(0, rows - 1) * 6);
      tint.value.set(color);
      mesh.visible = rows > 1;
    }
  };
}

export function createNavigation(scene, { network, controllerManager, mapSystem }) {
  const router = createRouter(network);
  const ribbon = createRibbon(scene);
  let job = null; // { x, z, e, s, color }: where a job leads, instead of the mark on the map
  let target = null;
  let path = null;
  let progress = null;
  let nextCheck = 0;
  let nextRoute = 0;
  const last = { x: 0, z: 0 };

  function plan(player) {
    path = router.route({ x: player.position.x, z: player.position.z, heading: player.heading }, target);
    progress = path && projectOnto(path.points, player.position.x, player.position.z);
  }

  return {
    router,
    get remaining() { return progress?.remaining ?? null; },
    setTarget(to) {
      job = to;
      nextCheck = 0;
    },
    update(dt) {
      nextCheck -= dt;
      nextRoute -= dt;
      if (nextCheck > 0) return;
      nextCheck = CHECK_INTERVAL;
      const player = controllerManager.getActiveEntity();
      const goal = job ?? mapSystem.waypoint;
      const flying = controllerManager.activeMode === 'helicopter';
      const there = !job && goal && Math.hypot(goal.x - player.position.x, goal.z - player.position.z) < ARRIVED;
      if (!goal || there || flying) {
        target = path = progress = null;
        // (a helicopter goes straight there)
        mapSystem.route = goal && !there ? { points: [player.position, goal], color: goal.color } : null;
        mapSystem.goal = job;
        ribbon.hide();
        return;
      }
      const jumped = Math.hypot(player.position.x - last.x, player.position.z - last.z) > JUMP;
      last.x = player.position.x;
      last.z = player.position.z;
      if (goal !== target || jumped) {
        target = goal;
        plan(player);
        nextRoute = REROUTE_INTERVAL;
      } else if (path) {
        const at = projectOnto(path.points, player.position.x, player.position.z, Math.max(0, progress.index - 1), Math.min(path.points.length - 1, progress.index + 24));
        if (at && at.distance < OFF_ROUTE) progress = at;
        else if (nextRoute <= 0) {
          plan(player);
          nextRoute = REROUTE_INTERVAL;
        }
      } else if (nextRoute <= 0) {
        plan(player);
        nextRoute = REROUTE_INTERVAL * 2;
      }
      mapSystem.goal = job;
      if (!path) {
        mapSystem.route = null;
        ribbon.hide();
        return;
      }
      const ahead = [{ x: progress.x, z: progress.z }, ...path.points.slice(progress.index + 1)];
      mapSystem.route = { points: job ? [...ahead, job] : ahead, color: job?.color };
      if (job) ribbon.draw(ahead, path.length - progress.remaining, job.color);
      else ribbon.hide();
    }
  };
}
