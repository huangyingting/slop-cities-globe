import * as THREE from 'three/webgpu';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { UnifiedRenderer, GRAPHICS_PRESETS } from './unified-renderer.js';
import { WeatherSystem } from './weather.js';
import { TouchControls } from '../shared/touch-controls.js';
import { GamepadControls } from '../shared/gamepad-controls.js';

const params = new URLSearchParams(window.location.search);
const CITY_ID = params.get('city') || 'new-york';
const INITIAL_PRESET = params.get('preset') || null;
const STORAGE_PREFIX = `slop-unified:${CITY_ID}:`;

// Namespace localStorage per city so NYC and Barcelona never clobber each other's saved positions
const rawGetItem = Storage.prototype.getItem;
const rawSetItem = Storage.prototype.setItem;
const rawRemoveItem = Storage.prototype.removeItem;
Storage.prototype.getItem = function (k) {
  return rawGetItem.call(this, k.startsWith(STORAGE_PREFIX) ? k : STORAGE_PREFIX + k);
};
Storage.prototype.setItem = function (k, v) {
  return rawSetItem.call(this, k.startsWith(STORAGE_PREFIX) ? k : STORAGE_PREFIX + k, v);
};
Storage.prototype.removeItem = function (k) {
  return rawRemoveItem.call(this, k.startsWith(STORAGE_PREFIX) ? k : STORAGE_PREFIX + k);
};

function postToParent(type, payload = {}) {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ source: 'SLOP_UNIFIED_ENGINE', cityId: CITY_ID, type, ...payload }, '*');
    }
  } catch { /* ignore */ }
}

const loaderEl = document.getElementById('engine-loader');
const loaderTitle = document.getElementById('loader-title');
const loaderStatus = document.getElementById('loader-status');
const loaderFill = document.getElementById('loader-bar-fill');

function setProgress(pct, status) {
  if (loaderFill) loaderFill.style.width = `${Math.round(pct)}%`;
  if (loaderStatus) loaderStatus.textContent = status;
  postToParent('progress', { pct: Math.round(pct), status });
}

function showFatalError(title, detail) {
  if (loaderEl) {
    loaderEl.classList.remove('hidden');
    loaderTitle.textContent = title;
    loaderStatus.textContent = detail;
    if (loaderFill) loaderFill.style.width = '100%';
  }
  postToParent('error', { title, detail });
}

async function boot() {
  try {
    const container = document.getElementById('canvas-container');
    setProgress(8, `Initializing Three.js r188 WebGPU renderer…`);

    const renderer = new THREE.WebGPURenderer({
      antialias: false,
      powerPreference: 'high-performance',
      reversedDepthBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = true;
    renderer.lighting = new ClusteredLighting(256, 32, 28, 48);
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);

    await renderer.init();
    const backendName = renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    setProgress(16, `${backendName} ready · Loading ${CITY_ID} city pack…`);

    // Dynamically import the requested city pack
    const packMod = await import(`../../cities/${CITY_ID}/city-pack.js`);
    const pack = packMod.default || packMod.CITY_PACK;
    if (!pack || typeof pack.init !== 'function') {
      throw new Error(`Invalid city pack for "${CITY_ID}"`);
    }
    if (loaderTitle) loaderTitle.textContent = pack.name || CITY_ID;

    const scene = new THREE.Scene();

    const world = await pack.init({
      THREE,
      renderer,
      scene,
      onProgress: (pct, msg) => setProgress(16 + pct * 0.72, msg),
    });

    const camera = world.cameraSystem.camera;

    // WebGPU iGPU optimization: move small static InstancedMesh matrices into storage buffers
    // so Three.js doesn't re-upload ~2.5 MB/frame of uniform matrices across shadow cascades.
    if (renderer.backend?.isWebGPUBackend) {
      scene.traverse((object) => {
        if (!object.isInstancedMesh) return;
        if (!object.instanceMatrix.array.length) {
          object.visible = false;
        } else if (object.count > 0 && object.count <= 1000 && !object.instanceMatrix.isStorageBufferAttribute) {
          const storage = new THREE.StorageInstancedBufferAttribute(object.instanceMatrix.array, 16);
          storage.setUsage(object.instanceMatrix.usage);
          object.instanceMatrix = storage;
        }
      });
    }

    setProgress(90, 'Building unified r188 TSL render pipeline…');
    const unifiedRenderer = new UnifiedRenderer(renderer, scene, camera, world.lightingSystem, {
      preset: INITIAL_PRESET || undefined,
    });
    const weather = new WeatherSystem(scene);

    const modes = (pack.modes || []).map((m) => (typeof m === 'string' ? { id: m, label: m } : m));
    const modeIds = modes.map((m) => m.id);
    const teleports = Array.isArray(pack.teleports)
      ? pack.teleports
      : Object.entries(pack.teleports || {}).map(([id, pos]) => ({ id, name: pos.name || id, ...pos }));
    let minimapVisible = true;
    const minimapCard = document.getElementById('minimap-card');

    function setMode(mode) {
      if (!modeIds.includes(mode)) return;
      world.controllerManager.setMode(mode);
      emitState();
    }

    function setCamera(presetId) {
      if (!world.cameraSystem) return;
      if (typeof world.cameraSystem.setPreset === 'function') {
        world.cameraSystem.setPreset(presetId);
      } else {
        world.cameraSystem.activePresetId = presetId;
      }
      emitState();
    }

    function cycleCamera() {
      const list = pack.cameras || [];
      if (!list.length || !world.cameraSystem) return;
      const cur = world.cameraSystem.activePresetId;
      const idx = list.findIndex((c) => c.id === cur);
      const next = list[(idx + 1) % list.length];
      setCamera(next.id);
    }

    function setTime(presetId) {
      if (!world.lightingSystem) return;
      if (typeof world.lightingSystem.transitionToPreset === 'function') {
        world.lightingSystem.transitionToPreset(presetId);
      } else if (typeof world.lightingSystem.applyPreset === 'function') {
        world.lightingSystem.applyPreset(presetId);
      }
      emitState();
    }

    function teleport(index) {
      const dest = typeof index === 'number' ? teleports[index] : teleports.find((t) => t.id === index || t.name === index);
      if (!dest) return;
      if (typeof world.teleportTo === 'function') {
        world.teleportTo(dest);
      } else {
        world.controllerManager.teleportActiveTo(dest.x, dest.z, dest.heading ?? 0);
      }
      emitState();
    }

    function toggleAudio() {
      if (!world.audioSystem) return;
      if (typeof world.audioSystem.setEnabled === 'function') {
        world.audioSystem.setEnabled(!world.audioSystem.enabled);
      }
      emitState();
    }

    function setMinimapVisible(visible) {
      minimapVisible = !!visible;
      if (minimapCard) minimapCard.style.display = minimapVisible ? '' : 'none';
      emitState();
    }

    function toggleFullMap(forceState) {
      if (!world.mapSystem || typeof world.mapSystem.toggleFullMap !== 'function') return;
      const next = typeof forceState === 'boolean' ? forceState : !world.mapSystem.isFullMapOpen;
      world.mapSystem.toggleFullMap(next);
      emitState();
    }

    function applyGraphics(patch) {
      const updated = unifiedRenderer.updateSettings(patch);
      if (typeof patch.wetness === 'number') weather.setWetness(patch.wetness);
      if (typeof patch.rain === 'number') weather.setRain(patch.rain);
      emitState();
      return updated;
    }

    // Optional mobile TouchControls & GamepadControls (from shared engine)
    let touchControls = null;
    try {
      touchControls = new TouchControls(world.controllerManager);
    } catch (e) {
      console.warn('[UnifiedRuntime] TouchControls skipped:', e);
    }

    let gamepadControls = null;
    try {
      gamepadControls = new GamepadControls(world.controllerManager, world.cameraSystem, {
        onModeChange: (m) => setMode(m),
        onCycleCamera: () => cycleCamera(),
        onToggleMap: () => toggleFullMap(),
      });
    } catch (e) {
      console.warn('[UnifiedRuntime] GamepadControls skipped:', e);
    }

    // Persist state & dispose audio on navigation
    window.addEventListener('pagehide', (event) => {
      world.savePlayerState?.();
      if (!event.persisted) world.audioSystem?.dispose?.();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) world.savePlayerState?.();
    });

    // Unified Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k >= '1' && k <= '9') {
        const idx = parseInt(k, 10) - 1;
        if (idx < modeIds.length) setMode(modeIds[idx]);
      } else if (k === 'v') {
        cycleCamera();
      } else if (k === 'n') {
        toggleAudio();
      } else if (k === 'g') {
        postToParent('toggle-graphics-panel');
      } else if (k === 'h') {
        postToParent('toggle-hud');
      }
    });

    // React HUD <-> Engine postMessage Bridge
    window.addEventListener('message', (ev) => {
      const msg = ev.data;
      if (!msg || msg.target !== 'SLOP_UNIFIED_ENGINE') return;
      switch (msg.cmd) {
        case 'set-mode': setMode(msg.value); break;
        case 'set-camera': setCamera(msg.value); break;
        case 'cycle-camera': cycleCamera(); break;
        case 'set-time': setTime(msg.value); break;
        case 'teleport': teleport(msg.value); break;
        case 'toggle-map': toggleFullMap(msg.value); break;
        case 'set-minimap': setMinimapVisible(msg.value); break;
        case 'toggle-audio': toggleAudio(); break;
        case 'set-graphics-preset':
          unifiedRenderer.applyPreset(msg.value);
          emitState();
          break;
        case 'update-graphics':
          applyGraphics(msg.value);
          break;
        case 'focus-canvas':
          renderer.domElement.focus?.();
          break;
      }
    });

    // Resize handling
    window.addEventListener('resize', () => {
      world.cameraSystem.onResize?.(window.innerWidth, window.innerHeight);
      unifiedRenderer.resize();
    });

    // Telemetry state emitter
    let smoothMs = 16.6;
    let msInitialized = false;
    let lastTelemetry = 0;

    function emitState() {
      const active = world.controllerManager.getActiveEntity?.() || {};
      const pos = active.position || new THREE.Vector3();
      const speedMs = Math.abs(active.speed || 0);
      const locationLabel = typeof world.getLocationLabel === 'function'
        ? world.getLocationLabel(pos.x, pos.z)
        : '';

      const renderInfo = renderer.info?.render || {};
      const fpsVal = Math.max(1, Math.min(240, Math.round(1000 / Math.max(1, smoothMs))));
      postToParent('state', {
        cityId: CITY_ID,
        cityName: pack.name,
        subtitle: pack.subtitle || '',
        upstream: pack.upstream || '',
        backend: backendName,
        mode: world.controllerManager.activeMode || modeIds[0],
        modes,
        camera: world.cameraSystem?.activePresetId || (pack.cameras?.[0]?.id ?? 'chase'),
        cameras: pack.cameras || [],
        time: world.lightingSystem?.activePresetId || 'golden',
        times: pack.times || ['golden', 'midday', 'twilight', 'midnight'],
        teleports,
        speedKmh: Math.round(speedMs * 3.6),
        altitudeM: Math.max(0, Math.round(pos.y)),
        location: locationLabel,
        muted: world.audioSystem ? !world.audioSystem.enabled : true,
        minimapVisible,
        fullMapOpen: !!world.mapSystem?.isFullMapOpen,
        graphics: unifiedRenderer.getSettings(),
        presets: Object.values(GRAPHICS_PRESETS).map(({ id, label }) => ({ id, label })),
        telemetry: {
          fps: fpsVal,
          frameMs: Number(smoothMs.toFixed(1)),
          internalRes: unifiedRenderer.getInternalResolution(),
          drawCalls: renderInfo.calls || 0,
          triangles: renderInfo.triangles || 0,
        },
      });
    }

    // Main unified simulation + render loop
    let prevTime = performance.now();
    let elapsed = 0;
    let firstFrameDone = false;

    function animate(now) {
      requestAnimationFrame(animate);
      const rawMs = Math.max(1, now - prevTime);
      const rawDt = rawMs / 1000;
      prevTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      if (firstFrameDone) {
        smoothMs = msInitialized ? smoothMs * 0.88 + rawMs * 0.12 : rawMs;
        msInitialized = true;
      }

      if (gamepadControls?.update) gamepadControls.update(dt);
      if (touchControls?.update) touchControls.update(dt);

      world.update(dt, elapsed, now);
      weather.update(dt, camera);

      const activeEntity = world.controllerManager.getActiveEntity?.();
      unifiedRenderer.updatePerFrame(dt, activeEntity?.position || null);
      unifiedRenderer.render();

      if (!firstFrameDone) {
        firstFrameDone = true;
        if (world.audioSystem) world.audioSystem.ready = true;
        if (loaderEl) {
          loaderEl.classList.add('hidden');
          setTimeout(() => loaderEl.remove(), 450);
        }
        postToParent('ready', {
          cityId: CITY_ID,
          cityName: pack.name,
          subtitle: pack.subtitle || '',
          upstream: pack.upstream || '',
          backend: backendName,
          modes,
          cameras: pack.cameras || [],
          teleports: pack.teleports || [],
          times: pack.times || ['golden', 'midday', 'twilight', 'midnight'],
          graphics: unifiedRenderer.getSettings(),
          presets: Object.values(GRAPHICS_PRESETS).map(({ id, label }) => ({ id, label })),
        });
      }

      if (now - lastTelemetry > 150) {
        lastTelemetry = now;
        emitState();
      }
    }

    setProgress(98, 'Compiling WebGPU shaders for first frame…');
    emitState();
    requestAnimationFrame(animate);
  } catch (err) {
    console.error('[UnifiedRuntime] Boot failed:', err);
    showFatalError('Failed to launch unified city engine', err?.message || String(err));
  }
}

boot();
