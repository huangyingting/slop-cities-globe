import * as THREE from 'three/webgpu';

// Rain: streaks in a box around the camera, in one draw call. The light, clouds and wet streets that go with it are the
// lighting's (LightingSystem.setWeather).

const COUNT = 2600;
const BOX_XZ = 46; // m
const BOX_Y = 30;

export class Rain {
  constructor(scene) {
    this.scene = scene;
    this.amount = 0;
    this.drops = new Float32Array(COUNT * 4); // x, y, z in the box & speed
    for (let i = 0; i < COUNT; i++) {
      this.drops.set([Math.random() * BOX_XZ, Math.random() * BOX_Y, Math.random() * BOX_XZ, 15 + Math.random() * 7], i * 4);
    }
    const geometry = new THREE.BufferGeometry();
    this.positions = new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3);
    this.positions.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.positions);
    this.material = new THREE.LineBasicNodeMaterial({ color: 0xb8c4d2, transparent: true, opacity: 0.2, depthWrite: false });
    this.lines = new THREE.LineSegments(geometry, this.material);
    this.lines.name = 'Rain';
    this.lines.frustumCulled = false;
    this.lines.visible = false;
    scene.add(this.lines);
  }

  update(dt, camera, amount) {
    this.lines.visible = amount > 0.02;
    if (!this.lines.visible) return;
    const { x: cx, y: cy, z: cz } = camera.position;
    const active = Math.floor(COUNT * amount);
    this.material.opacity = 0.1 + amount * 0.16;
    this.lines.geometry.setDrawRange(0, active * 2);
    const { drops } = this;
    const out = this.positions.array;
    const wind = 2.2 * amount;
    // The box wraps around the camera, so that drops fall through the world and not along with the view
    const wrap = (value, centre, size) => centre - size / 2 + ((((value - centre + size / 2) % size) + size) % size);
    for (let i = 0; i < active; i++) {
      const d = i * 4, o = i * 6;
      const speed = drops[d + 3];
      drops[d] += wind * dt;
      drops[d + 1] -= speed * dt;
      const x = wrap(drops[d], cx, BOX_XZ), y = wrap(drops[d + 1], cy, BOX_Y), z = wrap(drops[d + 2], cz, BOX_XZ);
      out[o] = x;
      out[o + 1] = y;
      out[o + 2] = z;
      out[o + 3] = x - wind * 0.03;
      out[o + 4] = y + speed * 0.03;
      out[o + 5] = z;
    }
    this.positions.needsUpdate = true;
  }
}
