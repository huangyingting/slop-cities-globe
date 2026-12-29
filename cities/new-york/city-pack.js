import { registerCityContext } from '../../engine/shared/city-context.js';
import {
  TELEPORT_LOCATIONS,
  getLocationLabel,
  isTypingInField,
  signalPhase,
  walkSignal,
} from './js/city-config.js';
import { buildCityGrid } from './js/city-grid.js';
import { buildBoroughs } from './js/boroughs.js';
import { buildLandmarks } from './js/landmarks.js';
import { buildCityBlocks } from './js/buildings.js';
import { buildStreetDetails } from './js/street-details.js';
import { createTrafficSystem, createHighwayTraffic } from './js/traffic.js';
import { buildRoadPaint } from './js/road-paint.js';
import { ThirdPersonControllerManager } from './js/controllers.js';
import { CameraSystem, CAMERA_PRESETS } from './js/cameras.js';
import { LightingSystem } from './js/lighting.js';
import { createStreetLight } from './js/street-light.js';
import { createHeightMap, setupDistantShadows, createScreenLight } from './js/city-light.js';
import { setupSceneCulling, updateSceneCulling } from './js/scene-culling.js';
import { setupOcclusionCulling, updateOcclusionCulling, hideOccludedFromGBuffer } from './js/occlusion-culling.js';
import { CityAudioSystem } from '../../engine/shared/audio-system.js';
import { NYCMapSystem } from './js/nyc-map.js';

const MODE_LIST = [
  { id: 'person', label: 'Walk', key: '1' },
  { id: 'car', label: 'Drive', key: '2' },
  { id: 'cyclist', label: 'Cycle', key: '3' },
  { id: 'helicopter', label: 'Fly', key: '4' },
];

const TELEPORT_LABELS = {
  empire: 'Empire State Building',
  timessq: 'Times Square',
  chrysler: 'Chrysler Building',
  grandcentral: 'Grand Central Terminal',
  bryant: 'Bryant Park & NYPL',
  flatiron: 'Flatiron Building',
  centralpark: 'Central Park South',
  henge: 'Manhattanhenge (34th St)',
  owtc: 'One World Trade Center',
};

const TELEPORT_LIST = Object.entries(TELEPORT_LOCATIONS).map(([id, pos]) => ({
  id,
  name: TELEPORT_LABELS[id] || id,
  x: pos.x,
  z: pos.z,
  heading: pos.heading ?? 0,
}));

export const CITY_PACK = {
  id: 'new-york',
  name: 'New York City',
  subtitle: 'Manhattan · Bridges · Boroughs',
  upstream: 'https://mrdoob.github.io/slop-newyork/',
  modes: MODE_LIST,
  cameras: CAMERA_PRESETS,
  times: ['golden', 'midday', 'twilight', 'midnight'],
  teleports: TELEPORT_LIST,

  async init({ renderer, scene, onProgress }) {
    registerCityContext({ signalPhase, walkSignal, isTypingInField });

    onProgress(5, 'Creating NYC sky & physical sun lighting…');
    const lightingSystem = new LightingSystem(scene, renderer);

    onProgress(16, 'Building Manhattan streets, parks & waterfronts…');
    const cityGrid = buildCityGrid(scene);

    onProgress(28, 'Building bridges & surrounding boroughs…');
    const boroughs = buildBoroughs(scene, { sidewalks: cityGrid.sidewalks });

    onProgress(40, 'Constructing iconic Manhattan landmarks…');
    const { colliders: landmarkColliders } = buildLandmarks(scene);

    onProgress(54, 'Streaming & extruding NYC building footprints…');
    const cityBlocks = buildCityBlocks(scene, landmarkColliders);

    const allColliders = [
      ...landmarkColliders,
      ...cityBlocks.colliders,
      ...boroughs.colliders,
      ...(cityGrid.colliders || []),
    ];
    const heightMap = createHeightMap(allColliders);
    const shade = setupDistantShadows(heightMap);
    const streetLight = createStreetLight(heightMap, shade);
    createScreenLight(scene, heightMap);

    onProgress(68, 'Placing trees, signals & street furniture…');
    const streetDetails = buildStreetDetails(scene, allColliders);

    onProgress(78, 'Creating live traffic & pedestrian crowds…');
    const trafficSystem = createTrafficSystem(
      scene,
      cityGrid.sidewalks,
      [
        ...cityGrid.footprints,
        ...streetDetails.footprints,
        ...allColliders.filter((c) => !c.obb && (c.minY ?? 0) < 3.5),
      ],
      streetDetails.signalIntersections,
    );
    const highwayTraffic = createHighwayTraffic(scene, cityGrid.highwayLanes);
    buildRoadPaint(scene, trafficSystem.network, cityGrid.roadPaint);

    onProgress(88, 'Preparing vehicles, cameras, audio & street atlas…');
    const controllerManager = new ThirdPersonControllerManager(scene, allColliders);
    trafficSystem.setWorld({
      ground: (x, z) => controllerManager.getGroundHeight(x, z, 'person'),
      colliders: (x, z, r) => controllerManager.nearColliders(x, z, r),
      contact: (c, x, y, z, r, out) => controllerManager.sphereContact(c, x, y, z, r, out),
    });

    const STORAGE_KEY = 'slop-unified:new-york:player-state';
    // Restore per-city player state
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved?.version === 1) {
        for (const mode of Object.keys(controllerManager.entities)) {
          const p = saved.entities?.[mode];
          if (!p || ![p.x, p.y, p.z, p.heading].every(Number.isFinite)) continue;
          controllerManager.setMode(mode);
          controllerManager.teleportActiveTo(p.x, p.z, p.heading, p.y);
        }
        controllerManager.setMode(Object.hasOwn(controllerManager.entities, saved.activeMode) ? saved.activeMode : 'car');
      }
    } catch { /* ignore */ }

    const savePlayerState = () => {
      try {
        const entities = Object.fromEntries(
          Object.entries(controllerManager.entities).map(([mode, entity]) => [
            mode,
            { x: entity.position.x, y: entity.position.y, z: entity.position.z, heading: entity.heading },
          ]),
        );
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, activeMode: controllerManager.activeMode, entities }));
      } catch { /* ignore */ }
    };

    const cameraSystem = new CameraSystem(renderer.domElement, controllerManager);
    const audioSystem = new CityAudioSystem({ controllerManager, trafficSystem, highwayTraffic, streetDetails });
    const mapSystem = new NYCMapSystem({
      controllerManager,
      cameraSystem,
      allBlocks: cityBlocks.allBlocks,
      onTeleport: (x, z) => {
        controllerManager.teleportActiveTo(x, z);
        cameraSystem.snapToActive?.();
      },
    });

    const cullingRoots = [
      'ManhattanCityGrid',
      'ManhattanCityBlocks',
      'ManhattanStreetDetails',
      'ManhattanLandmarks',
      'Boroughs',
      'RoadMarkings',
    ]
      .map((name) => scene.getObjectByName(name))
      .filter(Boolean);
    const occludable = setupSceneCulling(scene, cullingRoots, lightingSystem.sunLight.shadow);
    setupOcclusionCulling(scene, occludable);

    const dynamicRoots = [
      trafficSystem.group,
      highwayTraffic.group,
      scene.getObjectByName('StoreClusteredLights'),
      scene.getObjectByName('StreetClusteredLights'),
      ...Object.values(controllerManager.entities).map((entity) => entity.mesh),
      controllerManager.entities.cyclist?.helmet,
    ].filter(Boolean);

    scene.updateMatrixWorld(true);
    scene.matrixWorldAutoUpdate = false;

    let frameIndex = 0;
    let nextSave = performance.now() + 5000;

    return {
      controllerManager,
      cameraSystem,
      lightingSystem,
      audioSystem,
      mapSystem,
      getLocationLabel,
      savePlayerState,
      teleportTo(dest) {
        controllerManager.teleportActiveTo(dest.x, dest.z, dest.heading ?? 0);
        if (cameraSystem.activePresetId && !['chase', 'action', 'pov'].includes(cameraSystem.activePresetId)) {
          cameraSystem.setPreset('chase');
        }
        cameraSystem.snapToActive?.();
      },
      update(dt, elapsed, now) {
        controllerManager.update(dt, elapsed, cameraSystem.initialized ? cameraSystem.currentPos : null);
        cameraSystem.update(dt, elapsed);
        if (streetDetails.signalClock) streetDetails.signalClock.value = elapsed;
        trafficSystem.update(
          dt,
          elapsed,
          cameraSystem.currentPos,
          controllerManager.getActiveEntity(),
          controllerManager.activeMode,
          cameraSystem.camera,
        );
        highwayTraffic.update(dt, cameraSystem.camera, controllerManager.getActiveEntity(), controllerManager.activeMode);
        if (boroughs.update) boroughs.update(elapsed);
        cityBlocks.update(cameraSystem.currentPos.x, cameraSystem.currentPos.z);
        if (cityBlocks.updateLights) cityBlocks.updateLights(cameraSystem.camera);
        if (streetDetails.update) streetDetails.update(cameraSystem.camera);
        lightingSystem.update(cameraSystem.currentPos);
        if (streetLight?.update) streetLight.update(renderer, cameraSystem.currentPos, lightingSystem.sunLight);
        audioSystem.update(dt, elapsed, cameraSystem.camera, lightingSystem.activePresetId === 'midnight');
        mapSystem.update();

        if (frameIndex > 0) {
          updateOcclusionCulling(cameraSystem.camera);
          updateSceneCulling(cameraSystem.camera.position);
          hideOccludedFromGBuffer();
        }
        frameIndex++;

        for (const root of dynamicRoots) root.updateMatrixWorld();

        if (!document.hidden && now >= nextSave) {
          savePlayerState();
          nextSave = now + 5000;
        }
      },
    };
  },
};

export default CITY_PACK;
