import { TELEPORT_LOCATIONS, getLocationLabel, isTypingInField, signalPhase, walkSignal } from './js/city-config.js';
import { TIME_PRESETS } from './js/lighting.js';
import { canyonSkyAONode, cityUniforms } from './js/tsl-materials.js';
import { buildCityGrid } from './js/city-grid.js';
import { buildBoroughs } from './js/boroughs.js';
import { buildLandmarks } from './js/landmarks.js';
import { buildCityBlocks } from './js/buildings.js';
import { buildStreetDetails } from './js/street-details.js';
import { createTrafficSystem, createHighwayTraffic } from './js/traffic.js';
import { buildRoadPaint } from './js/road-paint.js';
import { ThirdPersonControllerManager } from './js/controllers.js';
import { CameraSystem, CAMERA_PRESETS } from './js/cameras.js';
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
const CAMERA_NAMES = { chase: 'Chase', action: 'Low angle', pov: 'First person' };

export const CITY_PACK = {
  id: 'new-york',
  modes: [
    { id: 'person', label: 'Walk' },
    { id: 'car', label: 'Drive' },
    { id: 'cyclist', label: 'Cycle' },
    { id: 'helicopter', label: 'Fly' },
  ],
  cameras: CAMERA_PRESETS.map((c) => ({ ...c, name: CAMERA_NAMES[c.id] || c.name })),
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
    streetDetails: buildStreetDetails,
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
