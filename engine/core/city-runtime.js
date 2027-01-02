import * as THREE from 'three/webgpu';
import { registerCityContext } from '../shared/city-context.js';
import { CityAudioSystem } from '../shared/audio-system.js';
import { LightingSystem } from '../render/lighting.js';
import { createHeightMap, createScreenLight, setupDistantShadows, SCREEN_LIGHT_PARTS } from '../render/city-light.js';
import { createStreetLight } from '../render/street-light.js';
import { setupSceneCulling, updateSceneCulling } from '../render/scene-culling.js';
import { setupOcclusionCulling, updateOcclusionCulling, hideOccludedFromGBuffer } from '../render/occlusion-culling.js';
import { createRendering } from '../render/rendering.js';
import { precompileShaders, renderWarmUpFrame } from '../render/shader-warmup.js';
import { CityDrawingPipeline } from '../render/drawing-pipeline.js';
import { applyGraphics, loadGraphicsSettings, setShadowTile } from './graphics-settings.js';
import { WEATHER, WEATHER_KEYS, blendWeather, liveConditions } from './weather.js';
import { Leaves, Lightning, Rain, Snow } from '../render/precipitation.js';
import { setAir } from '../shared/air.js';
import { createLawnGrass } from '../city/lawn-grass.js';
import { createStreetField } from '../city/street-field.js';
import { loadSurfaces } from '../city/surface-textures.js';
import { LIMITS, PHONE } from './device.js';
import { releaseUploadedArrays } from '../render/release-arrays.js';
import { setSeason } from '../shared/season.js';
import { createPlay } from '../play/play.js';

// Builds any city pack (cities/registry.ts) into a running world: its models, lit and drawn by the shared pipeline in
// engine/render/, with its traffic, player, cameras, sound and map.

const TIME_CHANGE = 2; // s
const WEATHER_CHANGE = 5; // s
const SAVE_INTERVAL = 5000; // ms
const RELEASE_INTERVAL = 20000; // ms
const LIVE_INTERVAL = 600000; // ms
const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Player positions from the last visit, or the city's spawn point */
function restorePlayer(key, controllerManager, spawn) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.version === 1) {
      for (const mode of Object.keys(controllerManager.entities)) {
        const p = saved.entities?.[mode];
        if (!p || ![p.x, p.y, p.z, p.heading].every(Number.isFinite)) continue;
        controllerManager.setMode(mode);
        controllerManager.teleportActiveTo(p.x, p.z, p.heading, p.y);
      }
      controllerManager.setMode(Object.hasOwn(controllerManager.entities, saved.activeMode) ? saved.activeMode : 'car');
      return;
    }
  } catch { /* Missing or unavailable storage does not prevent playing. */ }
  if (!spawn) return;
  // The car starts in its lane, the others on the sidewalk beside it: [forward, to the curb] (m)
  const beside = { person: [2, 8.5], cyclist: [-9, 7.5], scooter: [-6, 8], helicopter: [-55, 0] };
  const heading = spawn.heading ?? 0, sin = Math.sin(heading), cos = Math.cos(heading);
  for (const mode of Object.keys(controllerManager.entities)) {
    const [ahead, across] = beside[mode] ?? [0, 0], side = across * (spawn.curb ?? 1);
    controllerManager.setMode(mode);
    if (mode === 'helicopter' && spawn.helicopter) {
      const { x, z, heading, y } = spawn.helicopter;
      controllerManager.teleportActiveTo(x, z, heading, y);
      continue;
    }
    controllerManager.teleportActiveTo(spawn.x + sin * ahead - cos * side, spawn.z + cos * ahead + sin * side, heading);
  }
  controllerManager.setMode('car');
}

function savePlayer(key, controllerManager) {
  try {
    const entities = Object.fromEntries(Object.entries(controllerManager.entities).map(([mode, { position: p, heading }]) =>
      [mode, { x: p.x, y: p.y, z: p.z, heading }]));
    localStorage.setItem(key, JSON.stringify({ version: 1, activeMode: controllerManager.activeMode, entities }));
  } catch { /* Storage may be disabled or full. */ }
}

/**
 * `city`: a city pack. `place`: { lat, lon, blossom? } of the city. `isCancelled`: whether the player has left while it was loading.
 * Returns null if so, and else what the interface controls (components/UnifiedCityCanvas.tsx).
 */
export async function createCityWorld({ city, place, renderer, scene, onProgress, isCancelled }) {
  const { build } = city;
  city.activate?.();
  registerCityContext(city.context);
  const stage = async (percent, message) => {
    onProgress(percent, message);
    await nextTask();
    return isCancelled();
  };

  if (await stage(4, 'Lighting the sky')) return null;
  const lightingSystem = new LightingSystem(scene, renderer, { presets: city.lighting, cityUniforms: city.cityUniforms });

  await loadSurfaces(renderer).catch((error) => console.warn('No surface textures:', error.message));
  if (await stage(10, 'Laying out streets')) return null;
  const streetField = createStreetField();
  const cityGrid = build.cityGrid(scene, streetField.sample);
  if (await stage(18, 'Raising the surroundings')) return null;
  const boroughs = build.surroundings(scene, { sidewalks: cityGrid.sidewalks });
  if (await stage(24, 'Building landmarks')) return null;
  const landmarks = build.landmarks(scene);
  const { colliders: landmarkColliders } = landmarks;
  if (await stage(30, 'Building city blocks')) return null;
  const cityBlocks = build.cityBlocks(scene, landmarkColliders);

  const colliders = [...landmarkColliders, ...cityBlocks.colliders, ...boroughs.colliders, ...(cityGrid.colliders || [])];
  const heightMap = createHeightMap(colliders);
  const shade = setupDistantShadows(heightMap);
  const streetLight = createStreetLight(heightMap, shade, city.distantVisibility, cityBlocks.shopLights);
  const billboards = build.billboards?.(scene);
  const screenLight = billboards
    ? createScreenLight(scene, heightMap, billboards.screens, billboards.channels, billboards.radianceOf)
    : null;

  if (await stage(40, 'Planting trees and street lights')) return null;
  const streetDetails = build.streetDetails(scene, colliders, renderer);
  if (await stage(48, 'Starting traffic')) return null;
  const trafficSystem = build.traffic(scene, cityGrid.sidewalks, [
    ...cityGrid.footprints,
    ...streetDetails.footprints,
    ...colliders.filter((c) => !c.obb && (c.minY ?? 0) < 3.5),
  ], streetDetails.signalIntersections);
  streetDetails.attach?.(trafficSystem.network);
  const highwayTraffic = build.highwayTraffic(scene, cityGrid.highwayLanes, trafficSystem.crunch);
  build.roadPaint(scene, trafficSystem.network, cityGrid.roadPaint);

  if (await stage(56, 'Getting your ride ready')) return null;
  // (trunks, poles and parked cars stop the player, but not the traffic, whose lanes run clear of them)
  const controllerManager = new build.Controllers(scene, [...colliders, ...(streetDetails.colliders ?? [])]);
  trafficSystem.setWorld?.({
    ground: (x, z) => controllerManager.getGroundHeight(x, z, 'person'),
    colliders: (x, z, r) => controllerManager.nearColliders(x, z, r),
    contact: (c, x, y, z, r, out) => controllerManager.sphereContact(c, x, y, z, r, out),
  });
  const storageKey = `slop-unified:${city.id}:player-state`;
  restorePlayer(storageKey, controllerManager, city.spawn);
  streetField.update(controllerManager.getActiveEntity().position, trafficSystem.network, controllerManager);

  const cameraSystem = new build.Cameras(renderer.domElement, controllerManager);
  const { camera } = cameraSystem;
  const audioSystem = new CityAudioSystem({ controllerManager, trafficSystem, highwayTraffic, streetDetails });
  const teleportTo = (x, z, heading) => {
    controllerManager.teleportActiveTo(x, z, heading);
    cameraSystem.resetForTeleport(); // also returns from a scenic camera to the player
  };
  const mapSystem = new build.CityMap({
    controllerManager, cameraSystem, trafficSystem, allBlocks: cityBlocks.allBlocks, onTeleport: teleportTo,
  });
  const rain = new Rain(scene, (x, z) => Math.max(0, controllerManager.getGroundHeight(x, z, 'person')));
  const snow = new Snow(scene);
  const leaves = new Leaves(scene);
  const lawnGrass = cityGrid.grass?.length && !PHONE ? createLawnGrass(scene, cityGrid.grass) : null;
  const lightning = new Lightning(scene, (distance, delay) => audioSystem.thunder(distance, delay));
  const play = createPlay(scene, { city, trafficSystem, controllerManager, mapSystem, audioSystem });

  const cullingRoots = city.staticGroups.map((name) => scene.getObjectByName(name)).filter(Boolean);
  if (!LIMITS.shadows) scene.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  setupOcclusionCulling(scene, setupSceneCulling(scene, cullingRoots, LIMITS.shadows ? lightingSystem.sunLight.shadow : null));

  // Static matrices are final from here on; only what moves is updated every frame
  const dynamicRoots = [
    trafficSystem.group,
    highwayTraffic.group,
    scene.getObjectByName('StoreClusteredLights'),
    scene.getObjectByName('StreetClusteredLights'),
    ...Object.values(controllerManager.entities).flatMap((entity) => [entity.mesh, entity.helmet]),
  ].filter(Boolean);
  scene.updateMatrixWorld(true);
  scene.matrixWorldAutoUpdate = false;

  const settings = loadGraphicsSettings();
  setShadowTile(lightingSystem, settings.shadowTile);
  if (await stage(62, 'Setting up the renderer')) return null;
  const rendering = createRendering({
    renderer, scene, camera, lightingSystem, streetLight, heightMap, shade, cityUniforms: city.cityUniforms, settings,
  });
  billboards?.warmUp(renderer);
  screenLight?.update(renderer, SCREEN_LIGHT_PARTS);
  await precompileShaders({
    renderer, scene, camera, rendering,
    loading: {
      show: async () => {},
      mark: () => {},
      setStatus: () => {},
      setStageProgress: (share) => onProgress(64 + share * 32, 'Compiling shaders'),
    },
  });
  if (await stage(97, 'Rendering the first frame')) {
    streetField.dispose();
    rendering.dispose();
    return null;
  }
  const drawingPipeline = new CityDrawingPipeline(renderer, scene, cullingRoots, { stillShadows: LIMITS.shadows });

  // The time of day, the weather and the season: as chosen, or all three as they are there now ('live')
  const sky = { weather: 'clear', season: 'summer', live: null, nextLive: 0 };
  let weatherChange = null;
  let liveRequest = 0;
  function stopLive() {
    if (sky.weather !== 'live') return;
    liveRequest++;
    sky.weather = 'custom';
    sky.live = null;
  }
  const skyLight = new THREE.Color();
  const changeWeather = (to) => {
    const clearing = settings.rain > 0.05 && !to.rain && !to.snowfall && to.clouds < 0.4 && !to.dust && !to.fog;
    const after = clearing ? to : null;
    if (clearing) to = { ...to, wetness: Math.max(settings.wetness, to.wetness), rainbow: 1 };
    weatherChange = { from: { ...settings }, to, after, start: performance.now(), duration: WEATHER_CHANGE, shown: 0 };
  };
  const setGraphics = (patch) => {
    if (WEATHER_KEYS.some((key) => key in patch)) {
      stopLive();
      sky.weather = 'custom';
      weatherChange = null;
      patch = { ...patch, rainbow: 0 };
    }
    applyGraphics(patch, { settings, rendering, lightingSystem });
  };
  function setTime(id) {
    if (id === lightingSystem.activePresetId) return;
    lightingSystem.transitionTo(id, TIME_CHANGE);
    rendering.colorGrade.transitionTo(id, TIME_CHANGE);
  }
  function chooseSeason(id) {
    sky.season = id;
    setSeason(id, place);
  }
  function refreshLive() {
    const request = ++liveRequest;
    sky.nextLive = performance.now() + LIVE_INTERVAL;
    liveConditions(place).then((now) => {
      if (request !== liveRequest) return;
      sky.live = `${now.temperature}°C`;
      changeWeather(now.weather);
      setTime(now.time);
      chooseSeason(now.season);
    }).catch((error) => {
      console.warn('No live weather:', error.message);
      if (request === liveRequest) sky.live = 'No connection';
    });
  }
  /** `atOnce`: without the sky changing over a few seconds first */
  function setWeather(id, atOnce = false) {
    if (id === 'custom') return stopLive();
    if (id !== 'live' && !Object.hasOwn(WEATHER, id)) return;
    stopLive();
    sky.weather = id;
    sky.live = null;
    if (id === 'live') {
      refreshLive();
      return;
    }
    changeWeather(WEATHER[id]);
    if (atOnce) weatherChange.start = -Infinity;
    if (WEATHER[id].snowfall) chooseSeason('winter');
  }
  chooseSeason(sky.season);

  let elapsed = 0;
  let warmedUp = false;
  let nextSave = 0;
  let nextRelease = 0;
  let releaseArrays = null;

  function frame(delta) {
    const dt = Math.min(Math.max(delta, 0.001), 0.05);
    const now = performance.now();
    elapsed += dt;

    controllerManager.update(dt, elapsed, cameraSystem.initialized ? cameraSystem.currentPos : null);
    // On board a bus or tram, the camera follows it: it moves first. The traffic doesn't mind its passengers.
    const { aboard } = play;
    if (!aboard) cameraSystem.update(dt, elapsed);
    const player = controllerManager.getActiveEntity();
    const eye = cameraSystem.currentPos;
    if (streetDetails.signalClock) streetDetails.signalClock.value = elapsed;
    trafficSystem.update(dt, elapsed, eye, player, aboard ? 'helicopter' : controllerManager.activeMode, camera);
    play.update(dt, elapsed);
    if (aboard) cameraSystem.update(dt, elapsed);
    streetField.update(eye, trafficSystem.network, controllerManager);
    highwayTraffic.update(dt, camera, player, aboard ? 'helicopter' : controllerManager.activeMode);
    boroughs.update?.(elapsed);
    landmarks.update?.(elapsed);
    cityBlocks.update(eye.x, eye.z);
    cityBlocks.updateLights?.(camera);
    if (!PHONE) cityBlocks.updateRelief?.(camera, settings.relief);
    streetDetails.update?.(camera);
    lawnGrass?.update(eye, settings.relief > 0 && settings.snowfall === 0);
    lightingSystem.update(camera.position);
    streetLight.update(renderer, eye, lightingSystem.sunLight, city.cityUniforms.uInteriorGlow.value);
    if (billboards?.update(renderer, camera, elapsed)) screenLight?.update(renderer);
    if (weatherChange) {
      // In steps, as the sky is baked for every one of them
      const t = Math.min(1, (now - weatherChange.start) / (weatherChange.duration * 1000));
      if (t >= 1 || t - weatherChange.shown > 0.025) {
        const { from, to } = weatherChange;
        weatherChange.shown = t;
        applyGraphics(blendWeather(from, to, t * t * (3 - 2 * t)), { settings, rendering, lightingSystem });
        if (t >= 1) {
          const { after } = weatherChange;
          weatherChange = after ? { from: to, to: after, start: now, duration: 60, shown: 0 } : null;
        }
      }
    }
    setAir(settings);
    lightning.update(dt, camera, settings.storm);
    lightingSystem.setFlash(lightning.level);
    skyLight.copy(lightingSystem.hemiLight.color).multiplyScalar(lightingSystem.hemiLight.intensity * 0.4);
    rain.update(dt, elapsed, camera, settings.rain, settings.wind, skyLight);
    snow.update(dt, camera, settings.snowfall, settings.wind, skyLight);
    leaves.update(dt, camera, settings.wind, sky.season === 'autumn' || sky.season === 'winter' ? 0 : 1, skyLight);
    if (sky.weather === 'live' && now > sky.nextLive) refreshLive();
    rendering.update(dt, player.mesh?.position ?? player.position);
    audioSystem.setWeather(settings);
    audioSystem.update(dt, elapsed, camera, lightingSystem.activePresetId === 'midnight');
    mapSystem.update();
    if (!document.hidden && now >= nextSave) {
      savePlayer(storageKey, controllerManager);
      nextSave = now + SAVE_INTERVAL;
    }
    if (releaseArrays && now >= nextRelease) {
      releaseArrays();
      nextRelease = now + RELEASE_INTERVAL;
    }

    if (warmedUp) { // the warm-up frame draws every chunk
      updateOcclusionCulling(camera);
      updateSceneCulling(camera.position);
      hideOccludedFromGBuffer();
    }
    // Collisions with traffic can move the player after the controllers' update
    for (const root of dynamicRoots) root.updateMatrixWorld();

    drawingPipeline.beginFrame();
    if (!warmedUp) renderWarmUpFrame(scene, rendering.renderPipeline);
    rendering.renderPipeline.render();
    if (!warmedUp) {
      warmedUp = true;
      drawingPipeline.enabled = true;
      rendering.compose(); // leaves out the effects that are off
    }
  }

  frame(0);
  await renderer.backend.device?.queue.onSubmittedWorkDone();
  if (isCancelled()) {
    drawingPipeline.dispose();
    rendering.dispose();
    audioSystem.dispose();
    streetField.dispose();
    return null;
  }
  audioSystem.ready = true;
  // What the GPU has by now, and later on what it gets as the player comes near
  const uploaded = [...cullingRoots, ...scene.children.filter((o) => o.userData.shadowProxy)];
  releaseArrays = () => releaseUploadedArrays(renderer, uploaded, PHONE ? [] : ['facadeWall']);
  releaseArrays();

  return {
    camera, controllerManager, cameraSystem, lightingSystem, audioSystem, mapSystem, trafficSystem, play, settings, frame,
    teleportTo,
    setGraphics, setWeather, sky,
    setTime(id) { stopLive(); setTime(id); },
    setSeason(id) { stopLive(); chooseSeason(id); },
    onResize(width, height) {
      cameraSystem.onResize(width, height);
      rendering.updateResolution();
    },
    dispose() {
      liveRequest++;
      savePlayer(storageKey, controllerManager);
      drawingPipeline.dispose();
      audioSystem.dispose();
      streetField.dispose();
      rendering.dispose();
    },
  };
}
