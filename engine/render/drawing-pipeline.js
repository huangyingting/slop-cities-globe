import * as THREE from 'three/webgpu';
import { attribute, Fn, ivec2, screenCoordinate, texture, uniform, vec4 } from 'three/tsl';
import { G_BUFFER_LAYER, DEFERRED_LAYER, FORWARD_LAYER } from './scene-culling.js';

// Single-pass scene projection + cached static sun shadow cascades (inspired by ThreeRT's @threert/three/batching).
// Instead of walking the entire city scene graph five times per frame (G-buffer, deferred lighting triangle, two sun
// shadow cascades and the forward pass), the scene is collected once per frame and bucketed by pass role. Static shadow
// casters are cached in a slightly oversized depth map per cascade camera so stationary and slowly moving frames only
// re-render dynamic casters (vehicles, pedestrians, swaying trees and boats) on top of the cached depth.

const SHADOW_PROXY_LAYER = 3;
const LIGHTING_LAYER = 7;
const GBUF_MASK = (1 << G_BUFFER_LAYER) | (1 << DEFERRED_LAYER);
const FORWARD_MASK = 1 << FORWARD_LAYER;
const LIGHTING_MASK = 1 << LIGHTING_LAYER;
const SHADOW_MASK = (1 << 0) | (1 << SHADOW_PROXY_LAYER);

const EDGE = 1 / 16; // oversized margin around each cascade viewport (share of viewport size)
const DEEP = 0.25; // extra depth margin along the light axis
const SOON = 4; // rebuilding again within this many frames suggests continuous camera/sun churn
const PATIENCE = 3;
const PAUSE = 180;

const _at = new THREE.Vector4();
const _delta = new THREE.Vector3();
const _here = new THREE.Vector3();

const turned = (a, b) => {
  const ea = a.elements, eb = b.elements;
  for (let i = 0; i < 11; i++) if (Math.abs(ea[i] - eb[i]) > 1e-6) return true;
  return false;
};

class CascadeCache {
  constructor(vpW, vpH, reversed) {
    this.vpW = vpW;
    this.vpH = vpH;
    this.reversed = reversed;
    this.edgeX = Math.max(8, Math.round(vpW * EDGE));
    this.edgeY = Math.max(8, Math.round(vpH * EDGE));
    const fullW = vpW + 2 * this.edgeX;
    const fullH = vpH + 2 * this.edgeY;
    const map = new THREE.DepthTexture(fullW, fullH);
    map.name = 'StillSunShadowDepth';
    this.target = new THREE.RenderTarget(fullW, fullH, { count: 0, depthTexture: map });
    this.camera = new THREE.OrthographicCamera();
    this.camera.matrixAutoUpdate = false;
    this.signature = NaN;
    this.made = -Infinity;
    this.fails = 0;
    this.paused = -Infinity;
    this.from = new THREE.Matrix4();
    this.last = new THREE.Matrix4();
    this.box = new Float64Array(6);
    this.deep = 0;
    this.shift = uniform(new THREE.Vector2());
    this.depth = uniform(new THREE.Vector2(1, 0));

    const material = new THREE.NodeMaterial();
    material.name = 'StillSunShadowBlit';
    material.allowOverride = false;
    material.lights = material.fog = material.toneMapped = false;
    material.colorWrite = false;
    material.depthWrite = true;
    material.depthTest = true;
    material.depthFunc = THREE.AlwaysDepth;
    material.vertexNode = Fn(() => vec4(attribute('position', 'vec3').xy, 0, 1))();
    const maxCoord = ivec2(fullW - 1, fullH - 1);
    material.depthNode = Fn(() => {
      const coord = ivec2(screenCoordinate.xy.floor().add(this.shift)).clamp(ivec2(0, 0), maxCoord);
      const d = texture(map).load(coord).r;
      const mapped = d.mul(this.depth.x).add(this.depth.y).clamp(0, 1);
      return reversed ? d.lessThanEqual(0).select(0, mapped) : d.greaterThanEqual(1).select(1, mapped);
    })();
    const geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)
    );
    const mesh = this.mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'StillSunShadow';
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = -1e9;
  }

  dispose() {
    this.target.dispose();
    this.target.depthTexture?.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

class StillSunShadows {
  constructor() {
    this.caches = new Map();
    this.copied = 0;
    this.renewed = 0;
  }

  use(renderer, camera, signature, frame, renderStatic) {
    if (!camera.isOrthographicCamera) return null;
    const target = renderer.getRenderTarget();
    if (!target?.depthTexture) return null;
    const reversed = !!renderer.reversedDepthBuffer;
    const vp = target.viewport;
    const vpX = Math.floor(vp.x), vpY = Math.floor(vp.y);
    const vpW = Math.floor(vp.z), vpH = Math.floor(vp.w);
    if (vpW < 256 || vpH < 256) return null;

    let k = this.caches.get(camera);
    if (k && (k.vpW !== vpW || k.vpH !== vpH || k.reversed !== reversed)) {
      k.dispose();
      this.caches.delete(camera);
      k = null;
    }
    if (!k) this.caches.set(camera, (k = new CascadeCache(vpW, vpH, reversed)));

    const isTurning = turned(k.last, camera.matrixWorld);
    k.last.copy(camera.matrixWorld);
    if (isTurning || frame < k.paused) return null;

    const wide = (camera.right - camera.left) / vpW;
    const high = (camera.top - camera.bottom) / vpH;
    const offset = () => {
      _delta.setFromMatrixPosition(camera.matrixWorld).sub(_here.setFromMatrixPosition(k.from));
      const e = k.from.elements;
      return [
        (_delta.x * e[0] + _delta.y * e[1] + _delta.z * e[2]) / wide,
        (_delta.x * e[4] + _delta.y * e[5] + _delta.z * e[6]) / high,
        _delta.x * e[8] + _delta.y * e[9] + _delta.z * e[10]
      ];
    };
    const deep = (camera.far - camera.near) * DEEP;
    const box = [camera.left, camera.right, camera.top, camera.bottom, camera.near, camera.far];
    let [x, y, z] = offset();
    // Only horizontal frustum size changes require a rebuild; near/far drift is absorbed by the depth slack.
    const widthChanged = Math.abs(box[0] - k.box[0]) > 1e-4 || Math.abs(box[1] - k.box[1]) > 1e-4
      || Math.abs(box[2] - k.box[2]) > 1e-4 || Math.abs(box[3] - k.box[3]) > 1e-4;
    const ownNear = k.box[4] - k.deep, ownFar = k.box[5] + k.deep;
    const depthExceeded = camera.near - z < ownNear || camera.far - z > ownFar;

    if (k.signature !== signature || turned(k.from, camera.matrixWorld) || widthChanged || depthExceeded
      || Math.abs(x) > k.edgeX || Math.abs(y) > k.edgeY) {
      if (frame - k.made < SOON) {
        if (++k.fails >= PATIENCE) {
          k.fails = 0;
          k.paused = frame + PAUSE;
          return null;
        }
      } else {
        k.fails = 0;
      }
      k.signature = signature;
      k.made = frame;
      k.from.copy(camera.matrixWorld);
      k.box.set(box);
      k.deep = deep;

      const own = k.camera;
      own.left = camera.left - k.edgeX * wide;
      own.right = camera.right + k.edgeX * wide;
      own.top = camera.top + k.edgeY * high;
      own.bottom = camera.bottom - k.edgeY * high;
      own.near = camera.near - deep;
      own.far = camera.far + deep;
      own.coordinateSystem = camera.coordinateSystem;
      own._reversedDepth = camera._reversedDepth;
      own.updateProjectionMatrix();
      own.matrix.copy(camera.matrixWorld);
      own.matrixWorld.copy(camera.matrixWorld);
      own.matrixWorldInverse.copy(camera.matrixWorld).invert();
      own.layers.mask = camera.layers.mask;

      const prevAutoClear = renderer.autoClear;
      renderer.autoClear = true;
      renderer.setRenderTarget(k.target);
      try {
        renderStatic(own);
      } finally {
        renderer.setRenderTarget(target);
        renderer.autoClear = prevAutoClear;
      }
      this.renewed++;
      x = y = z = 0;
    }

    // Sub-texel drift would blur or swim the shadow map: fall back when not texel-snapped.
    if (Math.abs(x - Math.round(x)) > 0.05 || Math.abs(y - Math.round(y)) > 0.05) {
      k.fails = 0;
      k.paused = frame + PAUSE;
      return null;
    }

    k.shift.value.set(k.edgeX + Math.round(x) - vpX, k.edgeY - Math.round(y) - vpY);
    const cachedNear = k.box[4] - k.deep, cachedFar = k.box[5] + k.deep;
    const ownRange = cachedFar - cachedNear;
    const range = camera.far - camera.near;
    const scale = ownRange / range;
    const bias = reversed ? (camera.far - cachedFar - z) / range : (cachedNear + z - camera.near) / range;
    k.depth.value.set(scale, bias);
    this.copied++;
    return k.mesh;
  }

  dispose() {
    for (const k of this.caches.values()) k.dispose();
    this.caches.clear();
  }
}

function isDynamicStaticChild(o) {
  if (o.userData.dynamic || o.isSkinnedMesh || o.morphTargetInfluences?.length) return true;
  if (o.isInstancedMesh && (o.count !== o.instanceMatrix.count || o.instanceMatrix.usage === THREE.DynamicDrawUsage)) return true;
  const m = o.material;
  if (!m || Array.isArray(m)) return true;
  if (m.type === 'TreeNodeMaterial' || m.positionNode || m.castShadowPositionNode) return true;
  return false;
}

class CityDrawingPipeline extends THREE.StandardDrawingPipeline {
  constructor(renderer, scene, staticRoots, { stillShadows = true } = {}) {
    super();
    this.mainScene = scene;
    this.staticRoots = new Set(staticRoots);
    this.enabled = false; // enabled after shader precompile & warm-up frame
    this.frame = 0;
    this.stale = true;
    this.part = 'all'; // 'all' | 'still' | 'moving'
    this.context = null;
    this.still = stillShadows ? new StillSunShadows() : null;
    this.stillSignature = 0;
    this.lights = [];
    this.others = [];
    this.lighting = [];
    this.gbuffer = [];
    this.forward = [];
    this.stillCasters = [];
    this.movingCasters = [];
    this.allVisible = [];
    this.before = renderer.drawingPipeline;
    renderer.drawingPipeline = this;
  }

  beginFrame() {
    this.stale = true;
  }

  begin(camera, context) {
    this.context = context;
    super.begin(camera, context);
  }

  project(object, camera, groupOrder, list, clipping) {
    if (!this.enabled || object !== this.mainScene || !object.visible || camera.isArrayCamera) {
      return super.project(object, camera, groupOrder, list, clipping);
    }
    const shadow = clipping.shadowPass === true;
    if (this.stale) this.collect(object);

    if (shadow && this.part === 'all' && this.still && this.stillCasters.length > 0) {
      const { context, renderer } = this;
      const kept = this.still.use(renderer, camera, this.stillSignature, this.frame, (own) => {
        this.part = 'still';
        try {
          renderer.render(object, own);
        } finally {
          this.part = 'all';
        }
        // Restore frustum & projection matrix for the outer cascade pass
        this.begin(camera, context);
      });
      if (kept) {
        this.pushRenderItem(list, kept, kept.geometry, kept.material, 0, 0, null, clipping);
        this.part = 'moving';
        this.emit(camera, list, clipping, true);
        this.part = 'all';
        return;
      }
    }

    this.emit(camera, list, clipping, shadow);
  }

  collect(scene) {
    this.stale = false;
    this.frame++;
    if (this.still) {
      this.still.copied = 0;
      this.still.renewed = 0;
    }
    this.lights.length = 0;
    this.others.length = 0;
    this.lighting.length = 0;
    this.gbuffer.length = 0;
    this.forward.length = 0;
    this.stillCasters.length = 0;
    this.movingCasters.length = 0;
    this.allVisible.length = 0;

    let hash = 2166136261;
    const visit = (o, inStatic) => {
      if (!o.visible) return;
      const isStatic = (inStatic || this.staticRoots.has(o) || !!o.userData.shadowProxy) && !o.userData.dynamic;
      if (o.isLOD || o.isClippingGroup || o.isBundleGroup || (o.isGroup && o.renderOrder !== 0)) {
        this.others.push(o);
        return;
      }
      if (o.isLight) {
        this.lights.push(o);
      } else if (o.isMesh || o.isSprite || o.isLine || o.isPoints) {
        if (o.isInstancedMesh && o.count === 0) return;
        const mask = o.layers.mask;
        this.allVisible.push(o);
        if (mask & LIGHTING_MASK) this.lighting.push(o);
        if (mask & GBUF_MASK) this.gbuffer.push(o);
        if (mask & FORWARD_MASK) this.forward.push(o);
        if (o.castShadow && (mask & SHADOW_MASK)) {
          if (isStatic && !isDynamicStaticChild(o)) {
            this.stillCasters.push(o);
            // Distance-culled props with cullDistance >= 300 m toggle far outside the 220 m shadow cascades.
            if (!(o.userData.cullDistance >= 300)) {
              hash = Math.imul(hash ^ o.id, 16777619);
              if (o.isInstancedMesh) hash = Math.imul(hash ^ o.count, 16777619);
            }
          } else {
            this.movingCasters.push(o);
          }
        }
      }
      const { children } = o;
      for (let i = 0; i < children.length; i++) visit(children[i], isStatic);
    };
    const { children } = scene;
    for (let i = 0; i < children.length; i++) visit(children[i], false);
    this.stillSignature = hash;
  }

  emit(camera, list, clipping, shadow) {
    const mask = camera.layers;
    const maskBits = mask.mask;
    for (let i = 0; i < this.lights.length; i++) {
      const light = this.lights[i];
      if (light.layers.test(mask)) list.pushLight(light);
    }
    if (this.part !== 'still') {
      for (let i = 0; i < this.others.length; i++) {
        super.project(this.others[i], camera, 0, list, clipping);
      }
    }

    if (shadow) {
      if (this.part !== 'moving') this.emitList(this.stillCasters, camera, mask, list, clipping);
      if (this.part !== 'still') this.emitList(this.movingCasters, camera, mask, list, clipping);
      return;
    }

    if (maskBits === LIGHTING_MASK) {
      this.emitList(this.lighting, camera, mask, list, clipping);
    } else if ((maskBits & ~GBUF_MASK) === 0) {
      this.emitList(this.gbuffer, camera, mask, list, clipping);
    } else if (maskBits === FORWARD_MASK) {
      this.emitList(this.forward, camera, mask, list, clipping);
    } else {
      this.emitList(this.allVisible, camera, mask, list, clipping);
    }
  }

  emitList(objects, camera, mask, list, clipping) {
    const sort = this.renderer.sortObjects === true;
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (!o.layers.test(mask) || this.isCulled(o, camera)) continue;
      if (o.isLineLoop) continue;
      const { geometry, material } = o;
      let z = 0;
      if (sort) {
        if (o.isSprite) {
          _at.setFromMatrixPosition(o.matrixWorld).applyMatrix4(this._projScreenMatrix);
        } else {
          if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
          _at.copy(geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(this._projScreenMatrix);
        }
        z = _at.z;
      }
      if (Array.isArray(material)) {
        const groups = geometry.groups;
        for (let g = 0; g < groups.length; g++) {
          const group = groups[g];
          const gm = material[group.materialIndex];
          if (gm && gm.visible) this.pushRenderItem(list, o, geometry, gm, 0, z, group, clipping);
        }
      } else if (material.visible) {
        this.pushRenderItem(list, o, geometry, material, 0, z, null, clipping);
      }
    }
  }

  dispose() {
    this.still?.dispose();
    if (this.renderer && this.renderer.drawingPipeline === this) {
      this.renderer.drawingPipeline = this.before;
    }
  }
}

export { CityDrawingPipeline };
