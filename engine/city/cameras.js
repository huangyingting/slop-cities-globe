import * as THREE from 'three/webgpu';
import { CAMERA_PRESETS } from './active-city.js';
import { liftAt } from '../shared/terrain.js';

// Chase, action, cockpit, fixed-location and aerial cameras, with mouse/touch orbit and zoom.

const FOLLOW_CAMERAS = [
  { id: 'chase', name: 'Chase', category: 'follow', fov: 56 },
  { id: 'action', name: 'Low angle', category: 'follow', fov: 60 },
  { id: 'pov', name: 'First person', category: 'follow', fov: 68 }
];

// Degrees the chase & action cameras widen their field of view by per m/s, and at most (reached at 40 m/s, a little
// over the taxi's top speed)
const SPEED_FOV = 0.35;
const SPEED_FOV_MAX = 14;

class CameraSystem {
  constructor(domElement, controllerManager) {
    this.domElement = domElement;
    this.controllerManager = controllerManager;

    this.camera = new THREE.PerspectiveCamera(
      56,
      window.innerWidth / window.innerHeight,
      0.35,
      60000 // at 1:1 the boroughs & harbor run out ~20-40 km to the fogged horizon (reversed float depth keeps precision)
    );

    this.activePresetId = 'chase';
    this.views = new Map();
    this.clearance = 1;
    this.actionSide = 1;
    this.anchor = new THREE.Vector3();
    this.orbitYawOffset = 0.0;
    this.orbitPitchOffset = 0.09;
    this.zoomMultiplier = 1.0;
    this.isDragging = false;
    this.userOrbitTimer = 0;

    this.currentPos = new THREE.Vector3(0, 10, 380);
    this.currentLookAt = new THREE.Vector3(0, 8, 440);
    this.initialized = false;

    // Follow cameras (chase / action) are smoothed relative to the followed entity, see update()
    this.followEntity = null;
    this.followOffset = new THREE.Vector3();
    this.followLookOffset = new THREE.Vector3();
    this.followBaseY = 0;
    this.smoothedSpeed = 0;
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();

    this.bindPointerControls();
  }

  bindPointerControls() {
    const canvas = this.domElement;
    const pointers = new Map();
    canvas.style.touchAction = 'none';

    canvas.addEventListener('pointerdown', (e) => {
      if (this.activePresetId !== 'chase' && this.activePresetId !== 'pov') return;
      if (e.button !== 0 || pointers.size >= 2) return;
      // Only two touch pointers may share a gesture; mouse and pen drags stay independent.
      if (pointers.size && (e.pointerType !== 'touch' || pointers.values().next().value.type !== 'touch')) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      canvas.setPointerCapture(e.pointerId);
      this.isDragging = true;
      this.userOrbitTimer = 4.0;
    });

    canvas.addEventListener('pointermove', (e) => {
      const pointer = pointers.get(e.pointerId);
      if (!pointer) return;
      e.preventDefault();
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      const pair = pointers.size === 2 ? [...pointers.values()] : null;
      const previousDistance = pair ? Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y) : 0;
      pointer.x = e.clientX;
      pointer.y = e.clientY;

      if (pair) {
        const distance = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
        if (this.activePresetId === 'chase' && previousDistance > 1 && distance > 1) {
          this.zoomMultiplier = Math.max(0.45, Math.min(2.4, this.zoomMultiplier * previousDistance / distance));
        }
      } else {
        this.orbitYawOffset -= dx * 0.0065;
        this.pitchBy(dy * 0.005);
      }
      this.userOrbitTimer = 4.0;
    });

    const releasePointer = (id) => {
      if (!pointers.delete(id)) return;
      this.isDragging = pointers.size > 0;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, (e) => releasePointer(e.pointerId));
    }
    const clearPointers = () => {
      for (const id of pointers.keys()) releasePointer(id);
    };
    this._clearPointers = clearPointers;
    window.addEventListener('blur', clearPointers);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearPointers();
    });

    canvas.addEventListener('wheel', (e) => {
      if (this.activePresetId !== 'chase') return;
      e.preventDefault();
      this.zoomMultiplier = Math.max(0.45, Math.min(2.4, this.zoomMultiplier + e.deltaY * 0.001));
    }, { passive: false });
  }

  setCameraPreset(presetId, snapImmediately = false) {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (this.activePresetId !== preset.id) {
      this._clearPointers();
      const { orbitYawOffset, orbitPitchOffset, zoomMultiplier, userOrbitTimer } = this;
      this.views.set(this.activePresetId, { orbitYawOffset, orbitPitchOffset, zoomMultiplier, userOrbitTimer });
      this.resetOrbit();
      if (preset.id === 'pov') this.orbitPitchOffset = 0;
      Object.assign(this, this.views.get(preset.id));
      this.clearance = 1;
      this.activePresetId = preset.id;
    }
    this.camera.fov = preset.fov;
    this.camera.updateProjectionMatrix();
    if (snapImmediately) {
      this.initialized = false;
    }
  }

  applyGamepadInput(lookX, lookY, zoom, dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    if (this.activePresetId !== 'chase' && this.activePresetId !== 'pov') return;
    // POV uses the orbit angles, but only chase renders a zoomed camera distance.
    if (this.activePresetId !== 'chase') zoom = 0;
    if (!lookX && !lookY && !zoom) return;
    this.orbitYawOffset -= lookX * 2.0 * dt;
    this.pitchBy(lookY * 1.25 * dt);
    this.zoomMultiplier = Math.max(0.45, Math.min(2.4, this.zoomMultiplier + zoom * 0.9 * dt));
    this.userOrbitTimer = 4.0;
  }

  pitchBy(delta) {
    const pov = this.activePresetId === 'pov';
    this.orbitPitchOffset = THREE.MathUtils.clamp(this.orbitPitchOffset + delta, pov ? -1.4 : -0.32, pov ? 1.3 : 0.68);
  }

  resetOrbit() {
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0.09;
    this.zoomMultiplier = 1;
    this.userOrbitTimer = 0;
  }

  resetForTeleport() {
    // Arrive with a fresh chase view, without carrying a previous drive or gesture into the destination.
    this._clearPointers();
    this.isDragging = false;
    this.setCameraPreset('chase', true);
    this.views.clear();
    this.resetOrbit();
    this.clearance = this.actionSide = 1;
    this.smoothedSpeed = 0;
    this.followEntity = null;
    this.followOffset.set(0, 0, 0);
    this.followLookOffset.set(0, 0, 0);
    this.followBaseY = 0;
  }

  getActivePreset() {
    return CAMERA_PRESETS.find((p) => p.id === this.activePresetId) || CAMERA_PRESETS[0];
  }

  /** A phone held upright sees too little to the sides otherwise */
  widened(fov) {
    const wider = Math.max(1, Math.min(1.5, 0.95 / this.camera.aspect));
    return THREE.MathUtils.RAD2DEG * 2 * Math.atan(Math.tan(fov * THREE.MathUtils.DEG2RAD / 2) * wider);
  }

  onResize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  // Sweep overlapping balls from the subject to the lens, in the same flat frame as the colliders.
  clearFraction(end) {
    const a = this.anchor, radius = 0.38;
    const distance = a.distanceTo(end);
    const steps = Math.ceil(distance / 0.28);
    const nearby = this.controllerManager.nearColliders(a.x, a.z, distance + radius);
    let limit = steps;
    for (const c of nearby) {
      if (Math.max(a.y, end.y) + radius <= (c.minY ?? 0) || Math.min(a.y, end.y) - radius >= c.maxY ||
          Math.max(a.x, end.x) + radius <= c.minX || Math.min(a.x, end.x) - radius >= c.maxX ||
          Math.max(a.z, end.z) + radius <= c.minZ || Math.min(a.z, end.z) - radius >= c.maxZ) continue;
      for (let i = 1; i <= limit; i++) {
        const t = i / steps;
        if (this.controllerManager.sphereContact(c, a.x + (end.x - a.x) * t, a.y + (end.y - a.y) * t, a.z + (end.z - a.z) * t, radius)) {
          limit = i - 1;
          break;
        }
      }
    }
    return steps ? limit / steps : 1;
  }

  update(dt, elapsed) {
    const entity = this.controllerManager.getActiveEntity();
    const desiredPos = this._desiredPos;
    const desiredLook = this._desiredLook;

    if (this.userOrbitTimer > 0 && !this.isDragging) {
      this.userOrbitTimer = Math.max(0, this.userOrbitTimer - dt);
    }

    if (!this.isDragging && this.userOrbitTimer <= 0 && Math.abs(entity.speed) > 0.5) {
      this.orbitYawOffset -= Math.round(this.orbitYawOffset / (Math.PI * 2)) * (Math.PI * 2);
      this.orbitYawOffset += (0.0 - this.orbitYawOffset) * (1 - Math.exp(-dt * 2.2));
    }

    // The follow cameras keep their distance and widen their field of view with speed instead, eased so that it
    // opens as the entity speeds up (and narrows as it slows down)
    this.smoothedSpeed += (Math.abs(entity.speed) - this.smoothedSpeed) * (1 - Math.exp(-dt * 3.0));
    const preset = this.getActivePreset();
    const speedFov = this.activePresetId === 'chase' || this.activePresetId === 'action'
      ? Math.min(SPEED_FOV_MAX, this.smoothedSpeed * SPEED_FOV) : 0;
    const fov = this.widened(preset.fov) + speedFov;
    if (Math.abs(this.camera.fov - fov) > 0.02) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    const totalYaw = entity.heading + this.orbitYawOffset;
    this.anchor.copy(entity.position).add(entity.cameraTargetOffset);

    switch (this.activePresetId) {
      case 'chase': {
        const dist = entity.chaseDistance * this.zoomMultiplier;
        const height = entity.chaseHeight * this.zoomMultiplier + Math.sin(this.orbitPitchOffset) * dist * 0.85;
        const horizDist = Math.cos(this.orbitPitchOffset) * dist;

        desiredPos.set(
          entity.position.x - Math.sin(totalYaw) * horizDist,
          Math.max(0.65, entity.position.y + height),
          entity.position.z - Math.cos(totalYaw) * horizDist
        );

        // Looks past the entity along the camera's own orbit direction, so dragging the camera around keeps the
        // entity centred (without a drag that is straight ahead of it)
        // Keep the feet or rear wheels above the mode bar at the default zoom.
        const lookHeight = entity.type === 'helicopter' || entity.seat ? entity.cameraTargetOffset.y + 0.2 : 0.95;
        desiredLook.set(
          entity.position.x + Math.sin(totalYaw) * 5.2,
          entity.position.y + lookHeight,
          entity.position.z + Math.cos(totalYaw) * 5.2
        );
        break;
      }

      case 'action': {
        const sideOffset = entity.type === 'car' ? 2.65 : (entity.type === 'helicopter' ? 4.2 : entity.seat ? 3.4 : 0.95);
        const backDist = entity.type === 'car' ? 3.6 : (entity.type === 'helicopter' ? 8.5 : entity.seat ? entity.chaseDistance * 0.8 : 2.8);
        const lowY = entity.type === 'helicopter' ? entity.position.y + 1.2 : entity.position.y + 0.92;

        const place = (side) => desiredPos.set(
          entity.position.x - Math.sin(entity.heading) * backDist + Math.cos(entity.heading) * sideOffset * side,
          Math.max(0.55, lowY),
          entity.position.z - Math.cos(entity.heading) * backDist - Math.sin(entity.heading) * sideOffset * side
        );
        if (this.clearFraction(place(this.actionSide)) < 1) {
          if (this.clearFraction(place(-this.actionSide)) === 1) this.actionSide *= -1;
          else {
            place(0);
            desiredPos.y = entity.position.y + entity.chaseHeight;
          }
        }
        desiredLook.set(
          entity.position.x + Math.sin(entity.heading) * 3.2,
          entity.position.y + 1.05,
          entity.position.z + Math.cos(entity.heading) * 3.2
        );
        break;
      }

      case 'pov': {
        let fwdOffset = 0.35;
        let eyeY = 1.68;
        if (entity.type === 'car') {
          fwdOffset = entity.driverEye.z;
          eyeY = entity.driverEye.y;
        } else if (entity.type === 'scooter') {
          fwdOffset = 0.3;
          eyeY = 1.72;
        } else if (entity.type === 'cyclist') {
          fwdOffset = 0.35;
          eyeY = 1.55;
        } else if (entity.type === 'helicopter') {
          fwdOffset = 1.65;
          eyeY = 1.65;
        } else if (entity.seat) {
          fwdOffset = entity.seat.ahead;
          eyeY = entity.seat.eye;
        }

        const side = entity.driverEye?.x ?? 0;
        desiredPos.set(
          entity.position.x + Math.sin(entity.heading) * fwdOffset + Math.cos(entity.heading) * side,
          entity.position.y + eyeY,
          entity.position.z + Math.cos(entity.heading) * fwdOffset - Math.sin(entity.heading) * side
        );
        desiredLook.set(
          desiredPos.x + Math.sin(totalYaw),
          desiredPos.y - Math.tan(this.orbitPitchOffset),
          desiredPos.z + Math.cos(totalYaw)
        );
        break;
      }

      default:
        preset.place(elapsed, desiredPos, desiredLook);
    }

    // A harbour flight can start kilometres from the street vehicles.
    const distantSwitch = preset.category === 'follow' && this.followEntity !== entity
      && this.currentPos.distanceToSquared(desiredPos) > 100 ** 2;
    if (distantSwitch) this.clearance = 1;
    if (!this.initialized || this.activePresetId === 'pov' || distantSwitch) {
      this.currentPos.copy(desiredPos);
      this.currentLookAt.copy(desiredLook);
      this.initialized = true;
      this.followEntity = null; // the follow cameras re-anchor from here
    } else if (this.activePresetId === 'chase' || this.activePresetId === 'action') {
      // Smoothed in the followed entity's frame rather than in world space. A world-space follower trails a moving
      // target by a distance that depends on the frame time (about speed x dt), so with uneven frame times the camera
      // surged back and forth behind an accelerating or fast car. Relative to the entity a steady drive keeps the
      // camera steady, while turns, orbit drags & zoom are still eased. The entity's height is eased in world space
      // (curbs, park lawns, jumps, the helicopter climbing).
      if (this.followEntity !== entity) {
        // preset or mode switch: start from where the camera is and glide over to the new framing
        this.followEntity = entity;
        this.followBaseY = entity.position.y;
        this.followOffset.subVectors(this.currentPos, entity.position);
        this.followLookOffset.subVectors(this.currentLookAt, entity.position);
      }
      const k = 1 - Math.exp(-dt * 8.5);
      this.followBaseY += (entity.position.y - this.followBaseY) * k;
      this.followOffset.lerp(desiredPos.sub(entity.position), k);
      this.followLookOffset.lerp(desiredLook.sub(entity.position), k);
      this.currentPos.set(entity.position.x, this.followBaseY, entity.position.z).add(this.followOffset);
      this.currentLookAt.set(entity.position.x, this.followBaseY, entity.position.z).add(this.followLookOffset);
      this.currentPos.y = Math.max(0.55, this.currentPos.y);
    } else {
      this.followEntity = null;
      const k = 1 - Math.exp(-dt * 8.5);
      this.currentPos.lerp(desiredPos, k);
      this.currentLookAt.lerp(desiredLook, k);
    }

    if (this.activePresetId === 'chase' || this.activePresetId === 'action') {
      const limit = this.clearFraction(this.currentPos);
      this.clearance = Math.min(limit, this.clearance + dt * 1.6);
      this.currentPos.lerp(this.anchor, 1 - this.clearance);
    }
    this.stand();
  }

  /** Everything is followed as on flat ground; the camera itself is lifted onto the hills */
  stand() {
    const { camera, currentPos: at, currentLookAt: to } = this;
    camera.userData.lift = liftAt(at.x, at.z, at.y);
    camera.position.set(at.x, at.y + camera.userData.lift, at.z);
    camera.lookAt(to.x, to.y + (this.activePresetId === 'pov' ? camera.userData.lift : liftAt(to.x, to.z, to.y)), to.z);
  }
}

export { FOLLOW_CAMERAS, CameraSystem };
