import * as config from './js/city-config.js';
import { TELEPORT_LOCATIONS, CENTRAL_PARK_BOUNDS, getLocationLabel, isTypingInField, signalPhase, walkSignal, streetZ } from './js/city-config.js';
import { GEO } from './js/nyc-geodata.js';
import { activateCity } from '../../engine/city/active-city.js';
import { cityVehicles } from '../../engine/city/liveries.js';
import { TIME_PRESETS } from './js/lighting.js';
import { canyonSkyAONode, cityUniforms } from '../../engine/city/tsl-materials.js';
import { buildCityGrid } from './js/city-grid.js';
import { buildBoroughs } from './js/boroughs.js';
import { buildLandmarks, bryantParkLawn } from './js/landmarks.js';
import { buildCityBlocks } from './js/buildings.js';
import { buildStreetDetails } from './js/street-details.js';
import { createTrafficSystem, createHighwayTraffic } from '../../engine/city/traffic.js';
import { buildRoadPaint } from '../../engine/city/road-paint.js';
import { ThirdPersonControllerManager } from '../../engine/city/controllers.js';
import { CameraSystem } from '../../engine/city/cameras.js';
import { CAMERA_PRESETS } from './js/cameras.js';
import { collectScreens, createBillboardPlayer, channelLight, CHANNEL_COUNT } from './js/billboards.js';
import { NYCMapSystem } from './js/nyc-map.js';

const LANDMARK_NAMES = {
  empire: 'Empire State Building',
  timessq: 'Times Square',
  chrysler: 'Chrysler Building',
  grandcentral: 'Grand Central Terminal',
  bryant: 'Bryant Park',
  flatiron: 'Flatiron Building',
  centralpark: 'Central Park South',
  henge: 'Manhattanhenge, 34th St',
  owtc: 'One World Trade Center',
};

// The raised lawns of Central Park and Bryant Park (west of the Public Library)
function raisedGroundAt(x, z) {
  const inside = (r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;
  if (inside(CENTRAL_PARK_BOUNDS)) return 1.24;
  return bryantParkLawn && inside(bryantParkLawn) ? bryantParkLawn.top : null;
}

const activate = () => activateCity({
  ...config,
  GEO,
  CITY: { id: 'new-york', open: false, driveSide: 'right', vehicles: cityVehicles() },
  raisedGroundAt,
  PLAYER_START: { x: 0, z: streetZ(37) }, // on 5th Ave, facing down it to the Empire State Building
  CAMERA_PRESETS,
});

export const CITY_PACK = {
  id: 'new-york',
  activate,
  modes: [
    { id: 'person', label: 'Walk' },
    { id: 'car', label: 'Drive' },
    { id: 'cyclist', label: 'Cycle' },
    { id: 'helicopter', label: 'Fly' },
  ],
  cameras: CAMERA_PRESETS,
  teleports: Object.entries(TELEPORT_LOCATIONS).map(([id, p]) => ({ id, name: LANDMARK_NAMES[id] || id, ...p })),
  getLocationLabel,

  context: { signalPhase, walkSignal, isTypingInField },
  lighting: TIME_PRESETS,
  cityUniforms,
  distantVisibility: canyonSkyAONode,
  staticGroups: [
    'ManhattanCityGrid', 'ManhattanCityBlocks', 'ManhattanStreetDetails', 'ManhattanLandmarks', 'Boroughs', 'RoadMarkings',
  ],
  build: {
    cityGrid: buildCityGrid,
    surroundings: buildBoroughs,
    landmarks: buildLandmarks,
    cityBlocks: buildCityBlocks,
    streetDetails: (scene, colliders, renderer) => buildStreetDetails(scene, renderer, colliders),
    traffic: createTrafficSystem,
    highwayTraffic: createHighwayTraffic,
    roadPaint: buildRoadPaint,
    Controllers: ThirdPersonControllerManager,
    Cameras: CameraSystem,
    CityMap: NYCMapSystem,
    billboards(scene) {
      const screens = collectScreens(scene);
      const player = createBillboardPlayer(screens);
      return { ...player, screens, channels: CHANNEL_COUNT, radianceOf: channelLight };
    },
  },
};

export default CITY_PACK;
