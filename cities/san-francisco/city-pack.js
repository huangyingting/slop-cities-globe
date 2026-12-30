import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { riverClipper } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const vehicles = {
  labels: { car: 'Taxi' },
  taxi: { body: 'liftback', roofBox: '#fff1c2', paints: [0xf4c21c, 0xf4c21c, 0xc9271f, 0xf4c21c, 0x2f7d4c, 0xe9ebe6], player: 0xf4c21c, badge: 0xf4c21c, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  police: { stripe: 0x14171c, pin: 0xd0a63a },
  plates: {
    region: 'CALIFORNIA',
    bus: { plate: 0xf2f2ee, ink: 0x1c3f7a },
    rows: ['8KTR294', '7SFM160', '9BAY417', '6HLZ835', '8GGB037'].map((label) => ({ bg: '#f3f3ef', bar: '#b8322b', fg: '#1c3f7a', label }))
  },
  playerTaxi: {
    door: { bg: '#f4c21c', ink: '#15181c', emblem: 'T', title: 'BAY CAB', lines: ['CAB 1849', 'SAN FRANCISCO'] },
    plate: { bg: '#f3f3ef', band: '#b8322b', ink: '#1c3f7a', top: 'CALIFORNIA', number: 'CAB 1849', bottom: 'dmv.ca.gov' }
  },
  bus: {
    plain: [{ body: 0xd4d6d2, stripe: 0xb3242c, ribbon: 0xb3242c }, { body: 0xd4d6d2, stripe: 0xb3242c, ribbon: 0x6d7276 }, { body: 0xb3242c, stripe: 0xd4d6d2, ribbon: 0xf0efe9 }],
    routes: [
      ['30', 'STOCKTON / MARINA', '#1c1c1c', '#ff9d1c'], ['38', 'GEARY / OCEAN BEACH', '#1c1c1c', '#ff9d1c'], ['45', 'UNION / STOCKTON', '#1c1c1c', '#ff9d1c'],
      ['1', 'CALIFORNIA ST', '#1c1c1c', '#ff9d1c'], ['8', 'BAYSHORE', '#1c1c1c', '#ff9d1c'], ['14', 'MISSION / DALY CITY', '#1c1c1c', '#ff9d1c'],
      ['49', 'VAN NESS', '#1c1c1c', '#ff9d1c'], ['19', 'POLK / WHARF', '#1c1c1c', '#ff9d1c']
    ]
  }
};

const shops = [
  ['SOURDOUGH BAKERY', 'BAKERY'], ['DIM SUM HOUSE', 'DIM SUM'], ['COFFEE ROASTERS', 'COFFEE'], ['BOOKS & POETRY', 'BOOKS'], ['CRAB & CHOWDER', 'CRAB'], ['BURRITOS', 'BURRITO'],
  ['TRATTORIA', 'PASTA'], ['RECORDS & TAPES', 'VINYL'], ['WINE MERCHANT', 'WINE'], ['HERBS & TEA', 'TEA'], ['CORNER GROCERY', 'GROCERY'], ['VINTAGE CLOTHING', 'VINTAGE'],
  ['BICYCLES', 'BIKES'], ['FLOWERS', 'FLOWERS'], ['LAUNDROMAT', 'LAUNDRY'], ['CHOCOLATE', 'SWEETS']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'skyline', name: 'Downtown from the bay', fov: 46, from: [37.8085, -122.3905, 42], to: [37.7945, -122.4005, 70], sway: 14 }),
  scenic(project, { id: 'california', name: 'Down California Street', fov: 38, from: [37.79172, -122.4120, 5.5], to: [37.7930, -122.4018, 4], sway: 1 }),
  scenic(project, { id: 'ladies', name: 'Painted Ladies', fov: 56, from: [37.77578, -122.43303, 6], to: [37.77650, -122.43278, 6.5], sway: 1 }),
  scenic(project, { id: 'coit', name: 'Coit Tower and the bay', fov: 52, from: [37.7995, -122.4128, 85], to: [37.8055, -122.4025, 40] }),
  scenic(project, { id: 'goldengate', name: 'Golden Gate', fov: 30, from: [37.8068, -122.4262, 70], to: [37.8185, -122.4785, 90], sway: 10 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [37.7955, -122.4060], radius: 1250, height: 420, look: 70 })
];

// The cable car lines
const tracks = { car: 'cableCar', gauge: 1.067, slot: true, lines: [
  { street: 'California Street', from: [37.7940, -122.3958], to: [37.7898, -122.4228] },
  { street: 'Powell Street', from: [37.7848, -122.4070], to: [37.7955, -122.4112] },
  { street: 'Hyde Street', from: [37.7940, -122.4170], to: [37.8068, -122.4215] },
  { street: 'Mason Street', from: [37.7952, -122.4105], to: [37.8030, -122.4138] },
  { street: 'Jackson Street', from: [37.7960, -122.4100], to: [37.7940, -122.4186] },
  { street: 'Washington Street', from: [37.7952, -122.4100], to: [37.7932, -122.4186] },
  { street: 'Columbus Avenue', from: [37.8020, -122.4125], to: [37.8052, -122.4168] },
  { street: 'Taylor Street', from: [37.8038, -122.4140], to: [37.8068, -122.4160] }
] };

const boats = [
  { model: riverClipper, speed: 9, count: 3, path: [[37.7975, -122.3895], [37.8035, -122.3930], [37.8120, -122.4060], [37.8180, -122.4250], [37.8230, -122.4400], [37.8260, -122.4330], [37.8190, -122.4100], [37.8080, -122.3860]] }
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, tracks, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
