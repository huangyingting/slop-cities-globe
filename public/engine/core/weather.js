import * as THREE from 'three/webgpu';

// Lightweight iGPU-friendly Dynamic Weather:
// 1. 1-draw-call 3D Rain streaks orbiting the active camera.
// 2. Real-time Wet Road sheen modifier lowering roughness on street/asphalt/plaza materials
//    so Three.js r188 SSRNode naturally reflects neon signs, lamps & skyscrapers on wet streets.

const RAIN_COUNT = 1400;
const RAIN_BOX_XZ = 54;
const RAIN_BOX_Y = 34;

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this.wetness = 0;
    this.rainIntensity = 0;
    this._roadMaterials = [];
    this._scanned = false;

    // 1-draw-call LineSegments rain volume around camera
    const positions = new Float32Array(RAIN_COUNT * 2 * 3);
    this._offsets = new Float32Array(RAIN_COUNT * 3);
    this._speeds = new Float32Array(RAIN_COUNT);
    for (let i = 0; i < RAIN_COUNT; i++) {
      this._offsets[i * 3] = (Math.random() - 0.5) * RAIN_BOX_XZ;
      this._offsets[i * 3 + 1] = Math.random() * RAIN_BOX_Y;
      this._offsets[i * 3 + 2] = (Math.random() - 0.5) * RAIN_BOX_XZ;
      this._speeds[i] = 17 + Math.random() * 9;
    }
    this._geo = new THREE.BufferGeometry();
    this._posAttr = new THREE.BufferAttribute(positions, 3);
    this._geo.setAttribute('position', this._posAttr);
    this._mat = new THREE.LineBasicMaterial({
      color: 0xc8dcff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this._rainLines = new THREE.LineSegments(this._geo, this._mat);
    this._rainLines.frustumCulled = false;
    this._rainLines.visible = false;
    this._rainLines.renderOrder = 10;
    scene.add(this._rainLines);
  }

  _scanRoadMaterials() {
    if (this._scanned) return;
    this._scanned = true;
    const seen = new Set();
    const box = new THREE.Box3();
    this.scene.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const name = (obj.name || '').toLowerCase();
      let isGround = /road|asphalt|street|sidewalk|avenue|pave|plaza|lane|ground|highway|grid/.test(name);
      if (!isGround && obj.geometry) {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (obj.geometry.boundingBox) {
          box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          const height = box.max.y - box.min.y;
          const span = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
          if (height < 1.2 && box.max.y < 2.2 && box.min.y > -2.5 && span > 18) {
            isGround = true;
          }
        }
      }
      if (!isGround) return;
      for (const m of mats) {
        if (seen.has(m)) continue;
        if (typeof m.roughness === 'number' && !m.roughnessNode) {
          seen.add(m);
          this._roadMaterials.push({
            mat: m,
            baseRoughness: m.roughness,
            baseMetalness: typeof m.metalness === 'number' ? m.metalness : 0,
            baseColor: m.color ? m.color.clone() : null,
          });
        }
      }
    });
  }

  setWetness(val) {
    this.wetness = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.wetness > 0.01) this._scanRoadMaterials();
    for (const entry of this._roadMaterials) {
      const w = this.wetness;
      entry.mat.roughness = entry.baseRoughness * (1 - w * 0.84) + 0.07 * w;
      entry.mat.metalness = Math.max(entry.baseMetalness, w * 0.22);
      if (entry.baseColor && entry.mat.color) {
        const darken = 1 - w * 0.28;
        entry.mat.color.copy(entry.baseColor).multiplyScalar(darken);
      }
    }
  }

  setRain(val) {
    this.rainIntensity = Math.max(0, Math.min(1, Number(val) || 0));
    this._rainLines.visible = this.rainIntensity > 0.02;
    this._mat.opacity = 0.12 + this.rainIntensity * 0.34;
    this._geo.setDrawRange(0, Math.floor(RAIN_COUNT * (0.25 + this.rainIntensity * 0.75)) * 2);
  }

  update(dt, camera) {
    if (!this._rainLines.visible || !camera) return;
    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;
    const pos = this._posAttr.array;
    const active = Math.floor(RAIN_COUNT * (0.25 + this.rainIntensity * 0.75));
    const windX = 1.8 * this.rainIntensity;
    const streakLen = 0.45 + this.rainIntensity * 0.55;

    for (let i = 0; i < active; i++) {
      let y = this._offsets[i * 3 + 1] - this._speeds[i] * dt;
      if (y < 0) y += RAIN_BOX_Y;
      this._offsets[i * 3 + 1] = y;

      let x = this._offsets[i * 3] + windX * dt;
      if (x > RAIN_BOX_XZ * 0.5) x -= RAIN_BOX_XZ;
      this._offsets[i * 3] = x;

      const wx = cx + x;
      const wy = Math.max(0.2, cy - 8 + y);
      const wz = cz + this._offsets[i * 3 + 2];

      const idx = i * 6;
      pos[idx] = wx;
      pos[idx + 1] = wy;
      pos[idx + 2] = wz;
      pos[idx + 3] = wx - windX * 0.04;
      pos[idx + 4] = wy + streakLen;
      pos[idx + 5] = wz;
    }
    this._posAttr.needsUpdate = true;
  }

  dispose() {
    this._geo.dispose();
    this._mat.dispose();
    this.scene.remove(this._rainLines);
  }
}
