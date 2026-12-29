import { TELEPORT_LOCATIONS, SPAWN, getLocationLabel, isTypingInField, signalPhase, walkSignal } from './js/city-config.js';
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
import { CityMapSystem } from './js/city-map.js';

const LANDMARK_NAMES = {
  sagrada: 'Sagrada Família',
  catalunya: 'Plaça de Catalunya',
  batllo: 'Casa Batlló',
  pedrera: 'La Pedrera',
  arc: 'Arc de Triomf',
  rambla: 'La Rambla, Liceu',
  glories: 'Torre Glòries',
  colom: 'Mirador de Colom',
  barceloneta: 'Barceloneta Beach',
  vela: 'W Barcelona',
};
const CAMERA_NAMES = { chase: 'Chase', action: 'Low angle', pov: 'First person', drone: 'Auto drone', beach: 'Barceloneta Beach' };

export const CITY_PACK = {
  id: 'barcelona',
  modes: [
    { id: 'person', label: 'Walk' },
    { id: 'car', label: 'Drive' },
    { id: 'cyclist', label: 'Cycle' },
    { id: 'scooter', label: 'Scoot' },
    { id: 'helicopter', label: 'Fly' },
  ],
  cameras: CAMERA_PRESETS.map((c) => ({ ...c, name: CAMERA_NAMES[c.id] || c.name })),
  teleports: Object.entries(TELEPORT_LOCATIONS).map(([id, p]) => ({ id, name: LANDMARK_NAMES[id] || id, ...p })),
  getLocationLabel,
  spawn: SPAWN,

  context: { signalPhase, walkSignal, isTypingInField },
  lighting: TIME_PRESETS,
  cityUniforms,
  distantVisibility: canyonSkyAONode,
  staticGroups: ['CityGrid', 'CityBlocks', 'StreetDetails', 'Landmarks', 'Boroughs', 'RoadMarkings'],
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
    CityMap: CityMapSystem,
  },
};

export default CITY_PACK;
