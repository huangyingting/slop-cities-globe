'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useRef, type ComponentProps, type RefObject } from 'react';
import * as THREE from 'three/webgpu';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { loadCityPack } from '@/cities/registry';
import { createCityWorld } from '@/engine/core/city-runtime.js';
import { LIMITS } from '@/engine/core/device.js';
import { createListenerScope } from '@/engine/core/lifecycle';
import type { CityControls, CityPack, CityWorld, HudState } from '@/engine/core/types';
import { GamepadControls } from '@/engine/shared/gamepad-controls.js';
import { TouchControls } from '@/engine/shared/touch-controls.js';

export type CityEvents = {
  onProgress: (percent: number, message: string) => void;
  onReady: (controls: CityControls) => void;
  onHud: (state: HudState) => void;
  onError: (reason: 'webgpu' | 'gpu-lost' | 'failed', detail: string) => void;
};

type Running = {
  city: CityPack;
  world: CityWorld;
  controls: CityControls;
  gamepad: GamepadControls;
  touch: TouchControls;
  hudAt: number;
  frames: number;
  seconds: number;
  fps: number | null;
};

type Place = { lat: number; lon: number; blossom?: number };

const HUD_INTERVAL = 0.2; // s
const FPS_INTERVAL = 0.5;

function CityScene({ cityId, place, events }: { cityId: string; place: Place; events: RefObject<CityEvents> }) {
  const { gl, scene, size, set, setDpr } = useThree();
  const running = useRef<Running | null>(null);

  // FSR 1 reconstructs at most twice the resolution that the scene is drawn at: a display with more pixels than that
  // gets its canvas scaled up
  const fitResolution = useCallback((world: CityWorld) => {
    setDpr(Math.min(window.devicePixelRatio || 1, Math.max(1, world.settings.renderScale * 2)));
  }, [setDpr]);

  const publish = useCallback(() => {
    const r = running.current;
    if (!r) return;
    const { world, city } = r;
    const player = world.controllerManager.getActiveEntity();
    const ratio = gl.getPixelRatio();
    const scale = Math.min(1, world.settings.renderScale / ratio);
    events.current.onHud({
      mode: world.controllerManager.activeMode,
      camera: world.cameraSystem.activePresetId,
      time: world.lightingSystem.activePresetId,
      weather: world.sky.weather,
      season: world.sky.season,
      live: world.sky.live,
      place: city.getLocationLabel(player.position.x, player.position.z),
      speed: Math.round(Math.abs(player.speed || 0) * 3.6),
      altitude: Math.max(0, Math.round(player.position.y)),
      aircraft: world.controllerManager.activeMode === 'helicopter' ? player.label : undefined,
      sound: world.audioSystem.supported && world.audioSystem.enabled,
      mapOpen: world.mapSystem.isFullMapOpen,
      card: world.play.card(),
      touch: r.touch.available,
      settings: { ...world.settings },
      fps: r.fps,
      resolution: `${Math.round(gl.domElement.width * scale)} × ${Math.round(gl.domElement.height * scale)}`,
    });
  }, [events, gl]);

  useEffect(() => {
    let cancelled = false;
    const onLost = () => !cancelled && events.current.onError('gpu-lost', '');
    gl.domElement.addEventListener('gpulost', onLost);
    const listeners = createListenerScope();

    const start = async () => {
      const renderer = gl as unknown as THREE.WebGPURenderer & { backend: { isWebGPUBackend?: boolean } };
      if (!renderer.backend.isWebGPUBackend) {
        events.current.onError('webgpu', '');
        return;
      }
      events.current.onProgress(1, 'Downloading the city');
      const city = await loadCityPack(cityId);
      if (cancelled) return;

      listeners.begin();
      const world = await createCityWorld({
        city, place, renderer, scene: scene as unknown as THREE.Scene,
        onProgress: (percent, message) => !cancelled && events.current.onProgress(percent, message),
        isCancelled: () => cancelled,
      });
      if (!world || cancelled) {
        world?.dispose();
        return;
      }
      set({ camera: world.camera as never });

      const { controllerManager, cameraSystem, audioSystem, mapSystem } = world;
      const touch = new TouchControls(controllerManager);
      const setMode = (id: string) => {
        controllerManager.setMode(id);
        touch.setMode(id);
        gamepad.reset();
        // From a fixed view, the player would be out of sight
        if (cameraSystem.getActivePreset().category !== 'follow') cameraSystem.setCameraPreset('chase');
        publish();
      };
      const setCamera = (id: string) => {
        cameraSystem.setCameraPreset(id, true);
        publish();
      };
      const toggleMap = (open = !mapSystem.isFullMapOpen) => {
        mapSystem.toggleFullMap(open);
        publish();
      };
      const cycle = (items: { id: string }[], current: string, step: number) =>
        items[(items.findIndex((item) => item.id === current) + step + items.length) % items.length].id;
      const follow = city.cameras.filter((c) => c.category === 'follow');
      const cycleCamera = (step: number) => setCamera(cameraSystem.getActivePreset().category === 'follow'
        ? cycle(follow, cameraSystem.activePresetId, step) : 'chase');
      const gamepad: GamepadControls = new GamepadControls(controllerManager, cameraSystem, {
        onCycleMode: (step) => setMode(cycle(city.modes, controllerManager.activeMode, step)),
        onCycleCamera: cycleCamera,
        onToggleMap: () => toggleMap(),
        onCloseMap: () => toggleMap(false),
        onAct: () => controls.act(),
      });
      listeners.end();

      const controls: CityControls = {
        city, setMode, setCamera, cycleCamera, toggleMap,
        setTime: (id) => {
          world.setTime(id);
          publish();
        },
        setWeather: (id) => {
          world.setWeather(id);
          publish();
        },
        setSeason: (id) => {
          world.setSeason(id);
          publish();
        },
        teleport: (id) => {
          const to = city.teleports.find((t) => t.id === id);
          if (!to) return;
          world.teleportTo(to.x, to.z, to.heading);
          toggleMap(false);
        },
        toggleSound: () => {
          audioSystem.setEnabled(!audioSystem.enabled);
          publish();
        },
        act: () => {
          world.play.act();
          publish();
        },
        honk: () => audioSystem.honk(controllerManager.getActiveEntity()),
        setGraphics: (patch) => {
          world.setGraphics(patch);
          if (patch.renderScale !== undefined) fitResolution(world);
          publish();
        },
      };
      fitResolution(world);
      touch.onAvailabilityChange = () => publish();
      running.current = { city, world, controls, gamepad, touch, hudAt: 0, frames: 0, seconds: 0, fps: null };
      publish();
      events.current.onReady(controls);
    };

    start().catch((error: unknown) => {
      if (cancelled) return;
      console.error(error);
      events.current.onError('failed', error instanceof Error ? error.message : String(error));
    });

    return () => {
      cancelled = true;
      gl.domElement.removeEventListener('gpulost', onLost);
      running.current?.world.dispose();
      running.current = null;
      listeners.dispose();
      const freed = new Set<{ dispose: () => void }>();
      scene.traverse((object) => {
        const { geometry, material } = object as THREE.Mesh;
        for (const part of [geometry, ...(Array.isArray(material) ? material : [material])]) {
          if (!part || freed.has(part)) continue;
          freed.add(part);
          part.dispose();
        }
      });
      scene.clear();
    };
  }, [cityId, place, gl, scene, set, events, publish, fitResolution]);

  // After the canvas itself has its new size
  const pixelRatio = useThree((state) => state.viewport.dpr);
  useEffect(() => {
    running.current?.world.onResize(size.width, size.height);
  }, [size.width, size.height, pixelRatio]);

  // A priority above 0 leaves the drawing to the city's own pipeline
  useFrame((_, delta) => {
    const r = running.current;
    if (!r) return;
    r.gamepad.update(Math.min(delta, 0.05));
    r.world.frame(delta);

    r.frames++;
    r.seconds += delta;
    if (r.seconds >= FPS_INTERVAL) {
      r.fps = r.frames / r.seconds;
      r.frames = r.seconds = 0;
    }
    r.hudAt += delta;
    if (r.hudAt >= HUD_INTERVAL) {
      r.hudAt = 0;
      publish();
    }
  }, 1);

  return null;
}

const createRenderer = (async ({ canvas }: { canvas: unknown }) => {
  const renderer = new THREE.WebGPURenderer({
    canvas: canvas as HTMLCanvasElement,
    antialias: LIMITS.antialias,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true,
  });
  renderer.lighting = new ClusteredLighting(LIMITS.lights, 32, 28, Math.min(48, LIMITS.lights));
  await renderer.init();
  // The GPU gave up, most likely for want of memory
  renderer.onDeviceLost = () => canvas instanceof HTMLCanvasElement && canvas.dispatchEvent(new CustomEvent('gpulost', { bubbles: true }));
  return renderer;
}) as unknown as ComponentProps<typeof Canvas>['gl'];

export default function CityCanvas({ cityId, place, events }: { cityId: string; place: Place; events: CityEvents }) {
  const latest = useRef(events);
  latest.current = events;
  return (
    <Canvas flat shadows="percentage" dpr={1} gl={createRenderer} className="city-canvas">
      <CityScene cityId={cityId} place={place} events={latest} />
    </Canvas>
  );
}
