'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three/webgpu';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { loadCityPack } from '@/cities/registry';
import { createListenerScope } from '@/engine/core/lifecycle';
import type {
  CityPack,
  CityWorld,
  UnifiedCityCallbacks,
  UnifiedCityController,
} from '@/engine/core/types';
import type { UnifiedEngineState, UnifiedGraphicsSettings } from '@/lib/data';
import { GRAPHICS_PRESETS, UnifiedRenderer } from '@/engine/core/unified-renderer.js';
import { WeatherSystem } from '@/engine/core/weather.js';
import { TouchControls } from '@/engine/shared/touch-controls.js';
import { GamepadControls } from '@/engine/shared/gamepad-controls.js';

const PRESET_LIST = Object.entries(GRAPHICS_PRESETS).map(([id, p]) => ({
  id: p.id ?? id,
  label: p.label ?? id,
}));

type SceneProps = {
  cityId: string;
  controllerRef: React.MutableRefObject<UnifiedCityController | null>;
  callbacksRef: React.MutableRefObject<UnifiedCityCallbacks>;
  onMinimapVisibleChange: (visible: boolean) => void;
};

type RuntimeHandle = {
  cityPack: CityPack;
  world: CityWorld;
  unifiedRenderer: UnifiedRenderer;
  weather: WeatherSystem;
  touchControls: TouchControls;
  gamepadControls: GamepadControls;
  minimapVisible: boolean;
  lastHudPush: number;
  lastSave: number;
  fps: number;
  frameMs: number;
  fpsFrames: number;
  fpsAccum: number;
};

function UnifiedCityScene({
  cityId,
  controllerRef,
  callbacksRef,
  onMinimapVisibleChange,
}: SceneProps) {
  const { gl, scene, size, set, setDpr } = useThree();
  const runtimeRef = useRef<RuntimeHandle | null>(null);
  const minimapVisibleRef = useRef(true);

  const buildSnapshot = useCallback((rt: RuntimeHandle): UnifiedEngineState => {
    const { cityPack, world, unifiedRenderer } = rt;
    const entity = world.controllerManager.getActiveEntity();
    const pos = entity?.position || { x: 0, y: 0, z: 0 };
    const speedKmh = Math.round(Math.abs(entity?.speed || 0) * 3.6);
    const altitudeM = Math.max(0, Math.round(pos.y));
    const location = world.getLocationLabel ? world.getLocationLabel(pos.x, pos.z) : cityPack.name;
    const renderInfo = (gl as unknown as { info?: { render?: { calls?: number; triangles?: number } } })
      .info?.render;

    return {
      cityId: cityPack.id,
      cityName: cityPack.name,
      backend: unifiedRenderer.isWebGPU ? 'WebGPU' : 'WebGL2',
      mode: world.controllerManager.activeMode,
      modes: cityPack.modes,
      camera: world.cameraSystem.activePresetId,
      cameras: cityPack.cameras,
      time: world.lightingSystem.activePresetId,
      times: cityPack.times,
      teleports: cityPack.teleports,
      location,
      speedKmh,
      altitudeM,
      muted: !world.audioSystem.enabled,
      minimapVisible: rt.minimapVisible,
      fullMapOpen: Boolean(world.mapSystem.isFullMapOpen),
      graphics: unifiedRenderer.getSettings(),
      presets: PRESET_LIST,
      telemetry: {
        fps: rt.fps,
        frameMs: rt.frameMs,
        drawCalls: renderInfo?.calls || 0,
        triangles: renderInfo?.triangles || 0,
        internalRes: unifiedRenderer.getInternalResolution(),
      },
    };
  }, [gl]);

  const pushState = useCallback(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    callbacksRef.current.onState(buildSnapshot(rt));
  }, [buildSnapshot, callbacksRef]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.world.cameraSystem.onResize?.(size.width, size.height);
    rt.unifiedRenderer.resize();
  }, [size.width, size.height]);

  useEffect(() => {
    let cancelled = false;
    const listenerScope = createListenerScope();

    const syncDpr = (unifiedRenderer: UnifiedRenderer) => {
      const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
      setDpr(baseDpr * unifiedRenderer.settings.renderScale);
    };

    (async () => {
      try {
        callbacksRef.current.onProgress(8, 'Loading unified Three.js r188 engine…');
        const cityPack = await loadCityPack(cityId);
        if (cancelled) return;

        // Track window/document listeners registered while initializing the city
        listenerScope.begin();
        const world = await cityPack.init({
          renderer: gl,
          scene,
          onProgress: (pct, msg) => {
            if (!cancelled) callbacksRef.current.onProgress(pct, msg);
          },
        });
        if (cancelled) {
          listenerScope.dispose();
          world.audioSystem?.dispose?.();
          return;
        }

        // Adopt city camera inside R3F so sizing and events match
        const cityCamera = world.cameraSystem.camera as THREE.PerspectiveCamera;
        set({ camera: cityCamera });
        world.cameraSystem.onResize?.(size.width, size.height);

        callbacksRef.current.onProgress(94, 'Compiling Three.js r188 TSL RenderPipeline…');
        const unifiedRenderer = new UnifiedRenderer(gl, scene, cityCamera, world.lightingSystem);
        unifiedRenderer.resize();
        syncDpr(unifiedRenderer);

        const weather = new WeatherSystem(scene);
        const touchControls = new TouchControls(world.controllerManager);
        touchControls.setMode(world.controllerManager.activeMode);
        const gamepadControls = new GamepadControls(
          world.controllerManager,
          world.cameraSystem,
          {
            onModeChange: (mode: string) => {
              touchControls.setMode(mode);
              pushState();
            },
            onCameraChange: () => pushState(),
            onToggleMap: () => {
              world.mapSystem.toggleFullMap?.(!world.mapSystem.isFullMapOpen);
              pushState();
            },
          },
        );

        // Unified keyboard shortcuts for mode/camera/time/map/audio
        window.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          const k = e.key.toLowerCase();
          if (k === '1' && cityPack.modes[0]) {
            world.controllerManager.setMode(cityPack.modes[0].id);
            pushState();
          } else if (k === '2' && cityPack.modes[1]) {
            world.controllerManager.setMode(cityPack.modes[1].id);
            pushState();
          } else if (k === '3' && cityPack.modes[2]) {
            world.controllerManager.setMode(cityPack.modes[2].id);
            pushState();
          } else if (k === '4' && cityPack.modes[3]) {
            world.controllerManager.setMode(cityPack.modes[3].id);
            pushState();
          } else if (k === '5' && cityPack.modes[4]) {
            world.controllerManager.setMode(cityPack.modes[4].id);
            pushState();
          } else if (k === 'v') {
            const idx = cityPack.cameras.findIndex((c) => c.id === world.cameraSystem.activePresetId);
            const next = cityPack.cameras[(idx + 1) % cityPack.cameras.length];
            if (next) world.cameraSystem.setPreset(next.id);
            pushState();
          } else if (k === 'n') {
            world.audioSystem.setEnabled?.(!world.audioSystem.enabled);
            pushState();
          } else if (k === 't') {
            const idx = cityPack.times.indexOf(world.lightingSystem.activePresetId);
            const next = cityPack.times[(idx + 1) % cityPack.times.length];
            if (next) {
              if (world.lightingSystem.transitionToPreset) world.lightingSystem.transitionToPreset(next);
              else world.lightingSystem.applyPreset?.(next);
            }
            pushState();
          } else if (k === 'g') {
            callbacksRef.current.onToggleGraphicsPanel();
          } else if (k === 'h') {
            callbacksRef.current.onToggleHud();
          }
        });

        window.addEventListener('beforeunload', () => world.savePlayerState?.());
        listenerScope.end();

        const rt: RuntimeHandle = {
          cityPack,
          world,
          unifiedRenderer,
          weather,
          touchControls,
          gamepadControls,
          minimapVisible: minimapVisibleRef.current,
          lastHudPush: 0,
          lastSave: performance.now(),
          fps: 60,
          frameMs: 16.7,
          fpsFrames: 0,
          fpsAccum: 0,
        };
        runtimeRef.current = rt;

        controllerRef.current = {
          setMode: (mode) => {
            world.controllerManager.setMode(mode);
            touchControls.setMode(mode);
            pushState();
          },
          setCamera: (presetId) => {
            world.cameraSystem.setPreset(presetId);
            pushState();
          },
          cycleCamera: () => {
            const idx = cityPack.cameras.findIndex((c) => c.id === world.cameraSystem.activePresetId);
            const next = cityPack.cameras[(idx + 1) % cityPack.cameras.length];
            if (next) world.cameraSystem.setPreset(next.id);
            pushState();
          },
          setTime: (presetId) => {
            if (world.lightingSystem.transitionToPreset) world.lightingSystem.transitionToPreset(presetId);
            else world.lightingSystem.applyPreset?.(presetId);
            pushState();
          },
          teleport: (index) => {
            const dest = cityPack.teleports[index];
            if (dest) {
              if (world.teleportTo) world.teleportTo(dest);
              else {
                world.controllerManager.teleportActiveTo(dest.x, dest.z, dest.heading ?? 0);
                world.cameraSystem.snapToActive?.();
              }
            }
            pushState();
          },
          toggleMap: (force) => {
            const next = typeof force === 'boolean' ? force : !world.mapSystem.isFullMapOpen;
            world.mapSystem.toggleFullMap?.(next);
            pushState();
          },
          setMinimapVisible: (visible) => {
            minimapVisibleRef.current = visible;
            rt.minimapVisible = visible;
            onMinimapVisibleChange(visible);
            pushState();
          },
          toggleAudio: () => {
            world.audioSystem.setEnabled?.(!world.audioSystem.enabled);
            pushState();
          },
          setGraphicsPreset: (presetId) => {
            unifiedRenderer.applyPreset(presetId);
            syncDpr(unifiedRenderer);
            weather.setWetness(unifiedRenderer.settings.wetness);
            weather.setRain(unifiedRenderer.settings.rain);
            pushState();
          },
          updateGraphics: (patch: Partial<UnifiedGraphicsSettings>) => {
            unifiedRenderer.updateSettings(patch);
            if (patch.renderScale !== undefined) syncDpr(unifiedRenderer);
            if (patch.wetness !== undefined) weather.setWetness(unifiedRenderer.settings.wetness);
            if (patch.rain !== undefined) weather.setRain(unifiedRenderer.settings.rain);
            pushState();
          },
          focusCanvas: () => {
            gl.domElement.focus();
          },
        };

        callbacksRef.current.onProgress(100, `Ready (${unifiedRenderer.isWebGPU ? 'WebGPU' : 'WebGL2'} r188)`);
        const snapshot = buildSnapshot(rt);
        callbacksRef.current.onState(snapshot);
        callbacksRef.current.onReady(snapshot);
      } catch (err) {
        listenerScope.dispose();
        if (cancelled) return;
        console.error('[UnifiedCityCanvas] Init failed:', err);
        callbacksRef.current.onError(
          'Unified Engine Error',
          err instanceof Error ? err.message : String(err),
        );
      }
    })();

    return () => {
      cancelled = true;
      controllerRef.current = null;
      const rt = runtimeRef.current;
      runtimeRef.current = null;
      listenerScope.dispose();

      if (rt) {
        rt.world.savePlayerState?.();
        rt.touchControls?.reset?.();
        rt.gamepadControls?.reset?.();
        rt.world.audioSystem?.dispose?.();
        rt.weather?.dispose?.();
        rt.world.dispose?.();
      }

      // Free GPU resources attached to the R3F scene before leaving city
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry && !disposedGeos.has(m.geometry)) {
          disposedGeos.add(m.geometry);
          m.geometry.dispose();
        }
        if (m.material) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if (mat && !disposedMats.has(mat)) {
              disposedMats.add(mat);
              mat.dispose();
            }
          }
        }
      });
      scene.clear();
    };
  }, [cityId, gl, scene, set, setDpr, buildSnapshot, pushState, controllerRef, callbacksRef, onMinimapVisibleChange]);

  // Priority 1 tells R3F that UnifiedRenderer owns the final RenderPipeline render call
  useFrame((state, delta) => {
    const rt = runtimeRef.current;
    if (!rt) return;

    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();
    const now = performance.now();

    rt.gamepadControls.update(dt);
    rt.world.update(dt, elapsed, now);

    const activePos = rt.world.controllerManager.getActiveEntity()?.position;
    rt.weather.update(dt, rt.world.cameraSystem.camera);
    rt.unifiedRenderer.updatePerFrame(dt, activePos);
    rt.unifiedRenderer.render();
    rt.world.mapSystem.update();

    if (delta < 1.0) {
      rt.fpsFrames++;
      rt.fpsAccum += delta;
      if (rt.fpsAccum >= 0.4) {
        rt.fps = Math.round(rt.fpsFrames / rt.fpsAccum);
        rt.frameMs = Number(((rt.fpsAccum / rt.fpsFrames) * 1000).toFixed(1));
        rt.fpsFrames = 0;
        rt.fpsAccum = 0;
      }
    }

    if (now - rt.lastHudPush > 220) {
      rt.lastHudPush = now;
      pushState();
    }
    if (now - rt.lastSave > 5000) {
      rt.lastSave = now;
      rt.world.savePlayerState?.();
    }
  }, 1);

  return null;
}

type UnifiedCityCanvasProps = {
  cityId: string;
  cityLabel: string;
  callbacks: UnifiedCityCallbacks;
};

const UnifiedCityCanvas = forwardRef<UnifiedCityController, UnifiedCityCanvasProps>(
  function UnifiedCityCanvas({ cityId, cityLabel, callbacks }, ref) {
    const controllerRef = useRef<UnifiedCityController | null>(null);
    const callbacksRef = useRef<UnifiedCityCallbacks>(callbacks);
    callbacksRef.current = callbacks;

    const [progress, setProgress] = useState({ pct: 4, msg: 'Initializing WebGPU r188…' });
    const [ready, setReady] = useState(false);
    const [minimapVisible, setMinimapVisible] = useState(true);
    const [atlasOpen, setAtlasOpen] = useState(false);

    // Wrap callbacks so local loading overlay and atlas visibility stay synced with React renders
    const wrappedCallbacksRef = useRef<UnifiedCityCallbacks>({
      onProgress: (pct, msg) => {
        setProgress({ pct, msg });
        callbacksRef.current.onProgress(pct, msg);
      },
      onState: (s) => {
        setAtlasOpen(Boolean(s.fullMapOpen));
        callbacksRef.current.onState(s);
      },
      onReady: (s) => {
        setReady(true);
        setAtlasOpen(Boolean(s.fullMapOpen));
        callbacksRef.current.onReady(s);
      },
      onError: (title, detail) => {
        setReady(true);
        callbacksRef.current.onError(title, detail);
      },
      onToggleGraphicsPanel: () => callbacksRef.current.onToggleGraphicsPanel(),
      onToggleHud: () => callbacksRef.current.onToggleHud(),
    });

    useImperativeHandle(
      ref,
      () => ({
        setMode: (m) => controllerRef.current?.setMode(m),
        setCamera: (c) => controllerRef.current?.setCamera(c),
        cycleCamera: () => controllerRef.current?.cycleCamera(),
        setTime: (t) => controllerRef.current?.setTime(t),
        teleport: (i) => controllerRef.current?.teleport(i),
        toggleMap: (f) => controllerRef.current?.toggleMap(f),
        setMinimapVisible: (v) => controllerRef.current?.setMinimapVisible(v),
        toggleAudio: () => controllerRef.current?.toggleAudio(),
        setGraphicsPreset: (p) => controllerRef.current?.setGraphicsPreset(p),
        updateGraphics: (patch) => controllerRef.current?.updateGraphics(patch),
        focusCanvas: () => controllerRef.current?.focusCanvas(),
      }),
      [],
    );

    const createWebGPURenderer = useCallback(async (defaultProps: { canvas: unknown }) => {
      const renderer = new THREE.WebGPURenderer({
        canvas: defaultProps.canvas as HTMLCanvasElement,
        antialias: false,
        powerPreference: 'high-performance',
        reversedDepthBuffer: true,
      });
      renderer.lighting = new ClusteredLighting(256, 32, 28, 48);
      renderer.shadowMap.enabled = true;
      renderer.toneMapping = THREE.NoToneMapping;
      await renderer.init();
      return renderer;
    }, []) as unknown as React.ComponentProps<typeof Canvas>['gl'];

    return (
      <div className="unified-r3f-host">
        <Canvas
          flat
          shadows
          dpr={[1, 2]}
          gl={createWebGPURenderer}
          onCreated={({ gl }) => {
            gl.domElement.tabIndex = 0;
            gl.domElement.style.outline = 'none';
          }}
        >
          <UnifiedCityScene
            cityId={cityId}
            controllerRef={controllerRef}
            callbacksRef={wrappedCallbacksRef}
            onMinimapVisibleChange={setMinimapVisible}
          />
        </Canvas>

        {/* Native React Loading Overlay */}
        {!ready && (
          <div className="unified-loader">
            <div className="unified-loader-card">
              <div className="unified-loader-badge">THREE.JS r188 · REACT THREE FIBER · WEBGPU/TSL</div>
              <h2>{cityLabel}</h2>
              <p className="unified-loader-status">{progress.msg}</p>
              <div className="unified-loader-bar">
                <div style={{ width: `${Math.min(100, Math.max(0, progress.pct))}%` }} />
              </div>
              <span className="unified-loader-sub">
                Shared engine · Streaming live geodata dynamically
              </span>
            </div>
          </div>
        )}

        {/* Live Minimap Widget (consumed directly by city MapSystem) */}
        <div
          id="minimap-card"
          className={`unified-minimap ${!minimapVisible ? 'hidden' : ''}`}
          title="Click to open interactive Street Atlas [M]"
        >
          <canvas id="minimap-canvas" width={186} height={186} />
          <div className="unified-minimap-foot">
            <span id="minimap-street-label">Loading…</span>
            <span id="map-compass-needle" className="unified-minimap-key">N</span>
          </div>
        </div>

        {/* Fullscreen Interactive Street Atlas Modal (consumed directly by city MapSystem) */}
        <div
          id="fullmap-modal"
          className={`unified-atlas-modal ${atlasOpen ? '' : 'hidden'}`}
          role="dialog"
          aria-label="Street Atlas"
        >
          <div className="unified-atlas-shell">
            <div className="unified-atlas-head">
              <div>
                <h3>Interactive Street Atlas</h3>
                <p id="fullmap-counts">Click any point to teleport · Drag to pan · Scroll to zoom</p>
              </div>
              <div className="unified-atlas-tools">
                <input
                  id="fullmap-search"
                  type="search"
                  placeholder="Search streets, avenues, landmarks…"
                  autoComplete="off"
                />
                <button id="map-zoom-in" type="button" title="Zoom in">+</button>
                <button id="map-zoom-out" type="button" title="Zoom out">−</button>
                <button id="map-center-player" type="button" title="Center on player">◎</button>
                <button id="map-view-all" type="button" title="Fit city">⊞</button>
                <button id="close-fullmap-btn" type="button" title="Close [Esc]">✕</button>
              </div>
            </div>
            <div id="fullmap-canvas-wrap" className="unified-atlas-body">
              <canvas id="fullmap-canvas" />
              <div id="fullmap-hover-info" className="unified-atlas-coords" />
              <div id="fullmap-player-info" className="unified-atlas-results" />
            </div>
          </div>
        </div>

        {/* Touch Controls DOM (auto-enabled on coarse pointers by shared TouchControls) */}
        <div id="touch-controls" className="unified-touch hidden" aria-hidden="true">
          <div id="touch-stick" className="touch-stick">
            <div id="touch-stick-knob" className="touch-knob" />
          </div>
          <div className="touch-actions">
            <button data-touch-action="boost" type="button">
              <span data-touch-label="boost">BOOST</span>
            </button>
            <button data-touch-action="up" type="button">
              <span data-touch-label="up">▲</span>
            </button>
            <button data-touch-action="down" type="button">
              <span data-touch-label="down">▼</span>
            </button>
          </div>
        </div>
      </div>
    );
  },
);

export default UnifiedCityCanvas;
