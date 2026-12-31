import * as THREE from 'three/webgpu';
import {
  attribute, cameraPosition, cross, float, floor, fract, hash, instanceIndex, length, max, mix, normalize, positionGeometry, sin, cos,
  smoothstep, step, time, uniform, vec2, vec3
} from 'three/tsl';
import { PHONE } from '../core/device.js';
import { groundAt, terrainHeight } from '../shared/terrain.js';

// What falls from the sky and flies about in the wind, moved by the GPU in boxes around the camera that wrap around it, so
// that it falls through the world and not along with the view. The light, clouds and wet streets that go with it are the
// lighting's (LightingSystem.setWeather).

const seeds = (...list) => list.map((seed) => hash(float(instanceIndex).add(seed)));

/** Where a particle of a box is: `place` (0..1 each way) moved by `drift` (m), wrapped around the eye */
const wrapped = (place, box, drift, eye) => fract(place.mul(box).add(drift).sub(eye).div(box)).sub(0.5).mul(box);

function particles(scene, name, geometry, material, count) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.count = count;
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

// ---- Rain: streaks as long as a drop falls while a frame is exposed ----

const DROPS = PHONE ? 1500 : 5200;
const RAIN_BOX = vec3(25, 15, 25);
const SPLASHES = PHONE ? 90 : 300;

export class Rain {
  /** `heightAt( x, z )`: how high the street or the pavement is over the ground, for the splashes */
  constructor(scene, heightAt) {
    this.heightAt = heightAt;
    this.eye = uniform(new THREE.Vector3());
    this.amount = uniform(0);
    this.drift = uniform(new THREE.Vector3()); // how far the drops have fallen and been blown so far (m)
    this.velocity = uniform(new THREE.Vector3(0, -14, 0));
    this.light = uniform(new THREE.Color());
    const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const [a, b, c, d] = seeds(0, 17.3, 41.7, 73.1);
    const local = wrapped(vec3(a, b, c), RAIN_BOX, this.drift.mul(d.mul(0.3).add(0.85)), this.eye).toVar();
    const along = normalize(this.velocity);
    const distance = max(length(local), 0.5);
    const across = normalize(cross(along, local.add(vec3(0.001, 0, 0))));
    // At least about a pixel wide, and the fainter for it
    const width = max(0.0035, distance.mul(0.0011));
    material.positionNode = this.eye.add(local).add(along.mul(positionGeometry.y.mul(length(this.velocity)).mul(0.034))).add(across.mul(positionGeometry.x.mul(width)));
    material.colorNode = this.light;
    material.opacityNode = step(fract(a.mul(7.31).add(c.mul(3.7))), this.amount)
      .mul(smoothstep(0.5, 0.1, positionGeometry.y.abs())).mul(smoothstep(0.7, 2.2, distance)).mul(float(0.0035).div(width).mul(0.4).add(0.24));
    this.mesh = particles(scene, 'Rain', new THREE.PlaneGeometry(1, 1), material, DROPS);

    // Splashes: { x, y, z, when it began } each, moved on the CPU, which knows the curbs
    const sites = this.sites = new THREE.InstancedBufferAttribute(new Float32Array(SPLASHES * 4).fill(-1000), 4);
    sites.setUsage(THREE.DynamicDrawUsage);
    this.ends = new Float32Array(SPLASHES);
    const geometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    geometry.setAttribute('splash', sites);
    this.clock = uniform(0);
    const site = attribute('splash', 'vec4');
    const age = this.clock.sub(site.w).div(0.2).clamp(0, 1);
    const splash = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const right = normalize(vec3(cameraPosition.z.sub(site.z), 0.001, site.x.sub(cameraPosition.x)));
    const size = age.mul(0.09).add(0.05);
    splash.positionNode = site.xyz.add(right.mul(positionGeometry.x.mul(size))).add(vec3(0, positionGeometry.y.mul(size).mul(0.75), 0));
    // A crown: its rim rises at the sides and falls back
    const px = positionGeometry.x.mul(2), py = positionGeometry.y;
    const rim = px.mul(px).mul(age.mul(0.6).add(0.2)).add(0.08);
    splash.colorNode = this.light.mul(0.8);
    splash.opacityNode = smoothstep(0.16, 0.02, py.sub(rim).abs()).mul(smoothstep(1, 0.75, px.abs())).mul(age.oneMinus()).mul(0.5);
    this.splashes = particles(scene, 'Splashes', geometry, splash, SPLASHES);
  }

  /** `light`: the sky's light, that the drops catch. `wind`: 0 to 1 */
  update(dt, elapsed, camera, amount, wind, light) {
    this.mesh.visible = this.splashes.visible = amount > 0.02;
    if (!this.mesh.visible) return;
    const { position } = camera;
    this.eye.value.copy(position);
    this.amount.value = amount;
    this.velocity.value.set(wind * 7.5, -9 - amount * 5, wind * 4.4);
    this.drift.value.addScaledVector(this.velocity.value, dt);
    this.light.value.copy(light).multiplyScalar(1.7);
    this.clock.value = elapsed;
    const ground = groundAt(position.x, position.z), { array } = this.sites;
    const active = position.y - ground < 40 ? SPLASHES * Math.min(1, 0.15 + amount * 0.85) : 0;
    this.splashes.count = Math.max(1, Math.floor(active));
    for (let i = 0; i < active; i++) {
      if (elapsed < this.ends[i]) continue;
      const angle = Math.random() * Math.PI * 2, distance = 1.5 + Math.random() ** 1.3 * 20;
      const x = position.x + Math.cos(angle) * distance, z = position.z + Math.sin(angle) * distance;
      array.set([x, groundAt(x, z) + this.heightAt(x, z) + 0.012, z, elapsed + Math.random() * 0.1], i * 4);
      this.ends[i] = elapsed + 0.3 + Math.random() * 0.12;
    }
    this.sites.needsUpdate = true;
  }
}

// ---- Snow ----

const FLAKES = PHONE ? 2200 : 6500;
const FLAKE_BOX = vec3(32, 18, 32);

export class Snow {
  constructor(scene) {
    this.eye = uniform(new THREE.Vector3());
    this.amount = uniform(0);
    this.drift = uniform(new THREE.Vector3());
    const material = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const [a, b, c, d] = seeds(0, 17.3, 41.7, 73.1);
    const local = wrapped(vec3(a, b, c), FLAKE_BOX, this.drift.mul(d.mul(0.5).add(1)), this.eye).toVar();
    const away = max(length(local.xz), 0.001);
    const wobble = vec3(sin(time.mul(1.3).add(a.mul(40))), 0, sin(time.mul(1.1).add(b.mul(40)))).mul(0.35);
    // (none within 3 m of the eye)
    const clear = max(away, 3).div(away);
    material.positionNode = this.eye.add(vec3(local.x.mul(clear), local.y, local.z.mul(clear))).add(wobble);
    material.scaleNode = vec2(d.mul(0.03).add(0.03));
    this.light = uniform(new THREE.Color());
    material.colorNode = this.light;
    material.opacityNode = step(c.add(a).mul(0.5), this.amount).mul(0.85);
    this.mesh = particles(scene, 'Snow', new THREE.CircleGeometry(0.5, 6), material, FLAKES);
  }

  update(dt, camera, amount, wind, light) {
    this.mesh.visible = amount > 0.02;
    if (!this.mesh.visible) return;
    this.amount.value = amount;
    this.eye.value.copy(camera.position);
    this.drift.value.x += (0.7 + wind * 11) * dt;
    this.drift.value.y -= (1 + wind * 1.4) * dt;
    this.drift.value.z += (0.35 + wind * 6.5) * dt;
    this.light.value.copy(light).multiplyScalar(1.5);
  }
}

// ---- Leaves and scraps of paper in a strong wind ----

const LEAVES = PHONE ? 60 : 200;
const LEAF_BOX = vec3(44, 5, 44);

export class Leaves {
  constructor(scene) {
    this.eye = uniform(new THREE.Vector3());
    this.amount = uniform(0);
    this.drift = uniform(new THREE.Vector3());
    this.green = uniform(1);
    const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false });
    this.light = uniform(new THREE.Color());
    const [a, b, c, d] = seeds(5, 27.3, 61.7, 93.1);
    const flat = wrapped(vec3(a, 0, c), LEAF_BOX, this.drift.mul(d.mul(0.6).add(0.7)), this.eye).toVar();
    const at = vec3(this.eye.x.add(flat.x), 0, this.eye.z.add(flat.z)).toVar();
    // Skipping over the ground, some higher up than others
    const hop = sin(time.mul(d.mul(2).add(1.4)).add(a.mul(50))).abs();
    const height = hop.mul(b.mul(b).mul(4.2).add(0.25)).add(0.26);
    const spin = time.mul(d.mul(7).add(4)).add(b.mul(60)), roll = time.mul(a.mul(5).add(3)).add(c.mul(60));
    const p = positionGeometry.mul(mix(0.025, 0.055, d));
    const turned = vec3(p.x.mul(cos(spin)).sub(p.y.mul(sin(spin))), p.x.mul(sin(spin)).mul(cos(roll)).add(p.y.mul(cos(spin)).mul(cos(roll))), p.x.mul(sin(spin)).add(p.y.mul(cos(spin))).mul(sin(roll)));
    material.positionNode = at.add(turned).add(vec3(0, terrainHeight(at.xz).add(height), 0));
    const kind = floor(b.mul(5));
    const autumn = mix(vec3(0.3, 0.16, 0.04), vec3(0.42, 0.27, 0.06), c);
    const leaf = mix(autumn, vec3(0.1, 0.17, 0.035), this.green.mul(step(0.35, c)));
    material.colorNode = mix(leaf, vec3(0.6, 0.58, 0.53), step(3.5, kind).mul(step(0.6, d))).mul(this.light);
    material.opacityNode = step(a, this.amount).mul(smoothstep(1, 2.5, length(at.sub(this.eye).xz))).mul(smoothstep(22, 18, length(flat.xz)));
    // An oval, pointed at both ends
    const shape = new THREE.Shape([[0, -1], [0.42, -0.35], [0.45, 0.2], [0, 1], [-0.45, 0.2], [-0.42, -0.35]].map(([x, y]) => new THREE.Vector2(x, y)));
    this.mesh = particles(scene, 'Leaves', new THREE.ShapeGeometry(shape), material, LEAVES);
  }

  update(dt, camera, wind, green, light) {
    this.mesh.visible = wind > 0.4 && camera.position.y - groundAt(camera.position.x, camera.position.z) < 30;
    if (!this.mesh.visible) return;
    this.amount.value = (wind - 0.35) * 1.5;
    this.green.value = green;
    this.light.value.copy(light).multiplyScalar(1.6);
    this.eye.value.copy(camera.position);
    this.drift.value.x += (1.5 + wind * 6.5) * dt;
    this.drift.value.z += (0.9 + wind * 3.9) * dt;
  }
}

// ---- Lightning: a bolt some kilometres off, the light it throws on the clouds and the city, and its thunder ----

const STEPS = 22, BRANCHES = 3, BRANCH_STEPS = 8;
const CLOUD_BASE = 1100; // m
const SOUND = 343; // m/s

export class Lightning {
  /** `onThunder( distance in m, seconds until it is heard )` */
  constructor(scene, onThunder) {
    this.onThunder = onThunder;
    this.level = 0; // of its light now
    this.age = Infinity;
    this.next = 4;
    // Someone who has asked for less motion gets one soft glow instead of a flicker
    this.gentle = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const geometry = new THREE.BufferGeometry();
    this.positions = new THREE.BufferAttribute(new Float32Array((STEPS + BRANCHES * BRANCH_STEPS) * 18), 3);
    this.positions.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.positions);
    this.glow = uniform(0);
    const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    material.colorNode = vec3(0.72, 0.8, 1).mul(this.glow);
    this.bolt = new THREE.Mesh(geometry, material);
    this.bolt.name = 'Lightning';
    this.bolt.frustumCulled = false;
    this.bolt.visible = false;
    scene.add(this.bolt);
  }

  strike(camera) {
    const ahead = camera.getWorldDirection(new THREE.Vector3());
    const angle = Math.atan2(ahead.z, ahead.x) + (Math.random() - 0.5) * 3.2, distance = 1300 + Math.random() * 2600;
    const x = camera.position.x + Math.cos(angle) * distance, z = camera.position.z + Math.sin(angle) * distance;
    const sx = -Math.sin(angle), sz = Math.cos(angle), { array } = this.positions;
    let o = 0;
    const segment = (a, b, wa, wb) => {
      const corner = (p, w) => [x + sx * (p[0] + w), p[1], z + sz * (p[0] + w)];
      const quad = [corner(a, -wa), corner(a, wa), corner(b, wb), corner(b, -wb)];
      for (const i of [0, 1, 2, 0, 2, 3]) { array.set(quad[i], o); o += 3; }
    };
    const path = (from, steps, fall, spread, slant, width) => {
      const points = [from];
      for (let i = 1; i <= steps; i++) {
        const [px, py] = points[i - 1];
        points.push([px + slant + (Math.random() - 0.5) * spread, py - fall * (0.7 + Math.random() * 0.6)]);
      }
      points.forEach((p, i) => { if (i) segment(points[i - 1], p, width * (1 - (i - 1) / steps * 0.6), width * (1 - i / steps * 0.6)); });
      return points;
    };
    const trunk = path([0, CLOUD_BASE], STEPS, CLOUD_BASE / STEPS * 1.12, 74, (Math.random() - 0.5) * 16, distance * 0.0011);
    for (let k = 0; k < BRANCHES; k++) path(trunk[4 + k * 5 + Math.floor(Math.random() * 3)], BRANCH_STEPS, 34, 52, (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 20), distance * 0.0005);
    this.positions.needsUpdate = true;
    this.near = 1.25 - distance / 5200;
    this.age = 0;
    this.second = 0.12 + Math.random() * 0.12;
    this.onThunder(distance, distance / SOUND);
  }

  update(dt, camera, storm) {
    if (storm > 0.4) {
      this.next -= dt;
      if (this.next < 0) {
        this.strike(camera);
        this.next = 9 + Math.random() * 14;
      }
    } else this.next = 3;
    this.age += dt;
    const pulse = (from, fade) => (this.age < from ? 0 : Math.exp(-(this.age - from) / fade));
    const flicker = this.age > 2 ? 0 : this.gentle ? pulse(0, 0.5) * 0.35 : pulse(0, 0.05) + pulse(this.second, 0.16) * 0.85;
    this.level = flicker > 0.004 ? flicker * this.near : 0;
    this.bolt.visible = this.level > 0.02;
    this.glow.value = flicker * 14;
  }
}
