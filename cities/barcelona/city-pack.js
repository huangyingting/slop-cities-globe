import * as config from './js/city-config.js';
import { ISLAND_BOUNDS, blockAt, TELEPORT_LOCATIONS, SPAWN, getLocationLabel, isTypingInField, signalPhase, walkSignal } from './js/city-config.js';
import { TIME_PRESETS } from './js/lighting.js';
import { canyonSkyAONode, cityUniforms } from './js/tsl-materials.js';
import { buildCityGrid } from './js/city-grid.js';
import { buildBoroughs } from './js/boroughs.js';
import { buildLandmarks } from './js/landmarks.js';
import { buildCityBlocks } from './js/buildings.js';
import { buildStreetDetails } from './js/street-details.js';
import { createTrafficSystem, createHighwayTraffic } from '../../engine/city/traffic.js';
import { buildRoadPaint } from '../../engine/city/road-paint.js';
import { ThirdPersonControllerManager } from '../../engine/city/controllers.js';
import { CameraSystem } from '../../engine/city/cameras.js';
import { activateCity } from '../../engine/city/active-city.js';
import { cityVehicles } from '../../engine/city/liveries.js';
import { CAMERA_PRESETS } from './js/cameras.js';
import { GEO } from './js/bcn-geodata.js';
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

const plate = (label) => ({ bg: '#f4f5f3', bar: '#1f4fa3', fg: '#17191c', label });
const vehicles = cityVehicles({
  labels: { car: 'Taxi' },
  // Black with yellow doors, and a green light on the roof when free
  taxi: { body: 'liftback', roofBox: '#7dff9c', doors: 0xffc21a, paints: [0x141518], player: 0x141518, badge: 0x141518, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  plates: { region: 'E', bus: { plate: 0xf4f5f3, ink: 0x17191c }, rows: ['4728 KBM', '8319 JTR', '2506 HXL', '1174 LFN', '6642 MDS'].map(plate) },
  playerTaxi: {
    door: { bg: '#ffc21a', ink: '#141518', emblem: '', title: 'TAXI', lines: ['BARCELONA · 7948', 'ÀREA METROPOLITANA'] },
    plate: { bg: '#f4f5f3', ink: '#17191c', top: '', number: '7948 LMK', bottom: '' }
  },
  police: { stripe: 0x1b2f6d, pin: 0xe3d31c, lights: [[0x0f3c9a, 0x286eff], [0x0f3c9a, 0x286eff]] },
  bus: {
    bikeRack: false,
    plain: [{ body: 0xd52b1e, stripe: 0xf4f2ee, ribbon: 0xf4f2ee }],
    routes: ['V15 BARCELONETA', 'H10 BADAL', 'V17 PORT VELL', 'H12 GORNAL', 'D20 PG. MARÍTIM', '24 PARK GÜELL', 'V13 AV. TIBIDABO', '7 DIAGONAL MAR']
      .map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1), '#5bb233', '#ff9d1c'])
  }
});

// Parks and squares are paved a little above the sidewalks, but not the beaches
function raisedGroundAt(x, z) {
  const b = blockAt(x, z);
  const paved = b && b.park > 0.6 && !b.median && b.area > 250 && !(b.beach > b.park && b.beach > b.square);
  return paved ? ISLAND_BOUNDS.parkPavingHeight : null;
}

const activate = () => activateCity({
  ...config,
  GEO,
  // Cerdà's crossings follow the compass of his grid
  CITY: { id: 'barcelona', open: false, driveSide: 'right', whiteCentreLines: true, compassSignals: true, scooters: true, vehicles },
  raisedGroundAt,
  PLAYER_START: { x: 0, z: 0 }, // moved to the spawn point as the world starts
  CAMERA_PRESETS
});

export const CITY_PACK = {
  id: 'barcelona',
  activate,
  modes: [
    { id: 'person', label: 'Walk' },
    { id: 'car', label: 'Drive' },
    { id: 'cyclist', label: 'Cycle' },
    { id: 'scooter', label: 'Scoot' },
    { id: 'helicopter', label: 'Fly' },
  ],
  cameras: CAMERA_PRESETS,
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
    streetDetails: (scene, colliders, renderer) => buildStreetDetails(scene, renderer),
    traffic: createTrafficSystem,
    highwayTraffic: createHighwayTraffic,
    roadPaint: buildRoadPaint,
    Controllers: ThirdPersonControllerManager,
    Cameras: CameraSystem,
    CityMap: CityMapSystem,
  },
};

export default CITY_PACK;
