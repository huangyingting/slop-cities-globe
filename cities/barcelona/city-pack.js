import { registerCityContext } from '../../engine/shared/city-context.js';
import {
  TELEPORT_LOCATIONS,
  SPAWN,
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
import { setupSceneCulling, updateSceneCulling } from './js/scene-culling.js';
import { CityAudioSystem } from '../../engine/shared/audio-system.js';
import { CityMapSystem } from './js/city-map.js';

const MODE_LIST = [
  { id: 'person', label: 'Walk', key: '1' },
  { id: 'car', label: 'Drive', key: '2' },
  { id: 'cyclist', label: 'Cycle', key: '3' },
  { id: 'scooter', label: 'Scooter', key: '4' },
  { id: 'helicopter', label: 'Fly', key: '5' },
];

const TELEPORT_LABELS = {
  sagrada: 'Sagrada Família',
  catalunya: 'Plaça de Catalunya',
  batllo: 'Casa Batlló',
  pedrera: 'La Pedrera (Casa Milà)',
  arc: 'Arc de Triomf',
  rambla: 'La Rambla · Liceu',
  glories: 'Torre Glòries',
  colom: 'Mirador de Colom',
  barceloneta: 'Platja de la Barceloneta',
  vela: 'W Barcelona (Hotel Vela)',
};

const TELEPORT_LIST = Object.entries(TELEPORT_LOCATIONS).map(([id, pos]) => ({
  id,
  name: TELEPORT_LABELS[id] || id,
  x: pos.x,
  z: pos.z,
  heading: pos.heading ?? 0,
}));

export const CITY_PACK = {
  id: 'barcelona',
  name: 'Barcelona',
  subtitle: 'Eixample · Sagrada Família · Barceloneta',
  upstream: 'https://biko8.github.io/slop-barcelona/',
  modes: MODE_LIST,
  cameras: CAMERA_PRESETS,
  times: ['golden', 'midday', 'twilight', 'midnight'],
  teleports: TELEPORT_LIST,

  async init({ renderer, scene, onProgress }) {
    registerCityContext({ signalPhase, walkSignal, isTypingInField });

    onProgress(5, 'Creating Mediterranean sky & sun lighting…');
    const lightingSystem = new LightingSystem(scene, renderer);

    onProgress(16, 'Building Eixample grid, avenues & coastline…');
    const cityGrid = buildCityGrid(scene);

    onProgress(28, 'Building Montjuïc, Collserola & surrounding metro…');
    const boroughs = buildBoroughs(scene, { sidewalks: cityGrid.sidewalks });

    onProgress(42, 'Constructing Sagrada Família, Casa Batlló & landmarks…');
    const { colliders: landmarkColliders } = buildLandmarks(scene);

    onProgress(56, 'Streaming & extruding Barcelona chamfered blocks…');
    const cityBlocks = buildCityBlocks(scene);

    const allColliders = [
      ...landmarkColliders,
      ...cityBlocks.colliders,
      ...boroughs.colliders,
      ...(cityGrid.colliders || []),
    ];

    onProgress(68, 'Placing plane trees, streetlamps & signals…');
    const streetDetails = buildStreetDetails(scene);

    onProgress(78, 'Creating live Barcelona traffic & pedestrians…');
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
    buildRoadPaint(scene, trafficSystem.network);

    onProgress(88, 'Preparing taxi, scooter, cameras & street atlas…');
    const controllerManager = new ThirdPersonControllerManager(scene, allColliders);

    const STORAGE_KEY = 'slop-unified:barcelona:player-state';
    let restored = false;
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
        restored = true;
      }
    } catch { /* ignore */ }

    if (!restored && SPAWN) {
      for (const mode of Object.keys(controllerManager.entities)) {
        controllerManager.setMode(mode);
        controllerManager.teleportActiveTo(SPAWN.x, SPAWN.z, SPAWN.heading ?? 0);
      }
      controllerManager.setMode('car');
    }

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
    const mapSystem = new CityMapSystem({
      controllerManager,
      cameraSystem,
      trafficSystem,
      allBlocks: cityBlocks.allBlocks,
      onTeleport: (x, z) => {
        controllerManager.teleportActiveTo(x, z);
        cameraSystem.snapToActive?.();
      },
    });

    const cullingRoots = ['CityGrid', 'CityBlocks', 'StreetDetails', 'Landmarks', 'Boroughs']
      .map((name) => scene.getObjectByName(name))
      .filter(Boolean);
    setupSceneCulling(scene, cullingRoots, lightingSystem.sunLight.shadow);

    const dynamicRoots = [
      trafficSystem.group,
      highwayTraffic.group,
      scene.getObjectByName('StoreClusteredLights'),
      scene.getObjectByName('StreetClusteredLights'),
      ...Object.values(controllerManager.entities).map((entity) => entity.mesh),
      controllerManager.entities.cyclist?.helmet,
      controllerManager.entities.scooter?.helmet,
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
        audioSystem.update(dt, elapsed, cameraSystem.camera, lightingSystem.activePresetId === 'midnight');
        mapSystem.update();

        if (frameIndex > 0) {
          updateSceneCulling(cameraSystem.camera.position);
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
