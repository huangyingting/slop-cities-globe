import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { carFerry } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const vehicles = {
  labels: { car: 'Taxi' },
  taxi: { body: 'hatch', roofBox: '#fff3c4', paints: [0xf2a51e, 0xf2a51e, 0x2f7a4a, 0xf2a51e], player: 0xf2a51e, badge: 0xf2a51e, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  plates: {
    region: 'WASHINGTON',
    bus: { plate: 0xe9edf0, ink: 0x23407a },
    rows: ['CAB 4217', 'BXK 2906', 'CFR 8143', 'AVT 5572', 'BMN 7031'].map((label) => ({ bg: '#dfe8f0', bar: '#2c5b8c', fg: '#23407a', label }))
  },
  playerTaxi: {
    door: { bg: '#f2a51e', ink: '#15181c', emblem: 'T', title: 'EMERALD CAB', lines: ['CAB 4217', 'SEATTLE · KING COUNTY'] },
    plate: { bg: '#dfe8f0', band: '#2c5b8c', ink: '#23407a', top: 'WASHINGTON', number: 'CAB 4217', bottom: 'EVERGREEN STATE' }
  },
  bus: {
    plain: [{ body: 0x1f5f8b, stripe: 0xf0c14b, ribbon: 0xf4f1e6 }, { body: 0x2f7d5b, stripe: 0xf0c14b, ribbon: 0xf4f1e6 }, { body: 0x5a3f86, stripe: 0xf0c14b, ribbon: 0xf4f1e6 }],
    routes: [
      ['40', 'BALLARD / FREMONT', '#1c1c1c', '#ff9d1c'], ['7', 'RAINIER BEACH', '#1c1c1c', '#ff9d1c'], ['62', 'GREEN LAKE', '#1c1c1c', '#ff9d1c'],
      ['10', 'CAPITOL HILL', '#1c1c1c', '#ff9d1c'], ['5', 'PHINNEY RIDGE', '#1c1c1c', '#ff9d1c'], ['2', 'QUEEN ANNE', '#1c1c1c', '#ff9d1c'],
      ['49', 'UNIVERSITY DIST', '#1c1c1c', '#ff9d1c'], ['70', 'EASTLAKE', '#1c1c1c', '#ff9d1c']
    ]
  }
};

const shops = [
  ['COFFEE ROASTERS', 'COFFEE'], ['RECORD STORE', 'VINYL'], ['BOOKS & MAPS', 'BOOKS'], ['ALEHOUSE', 'ALES'], ['FISH & CHOWDER', 'CHOWDER'], ['BAKERY', 'BAKERY'],
  ['TERIYAKI', 'TERIYAKI'], ['OUTDOOR GEAR', 'GEAR'], ['FLOWERS', 'FLOWERS'], ['PHO & NOODLES', 'PHO'], ['BICYCLE REPAIR', 'BIKES'], ['VINTAGE CLOTHING', 'VINTAGE'],
  ['GROCERY & DELI', 'DELI'], ['PHARMACY', 'PHARMACY'], ['OYSTER BAR', 'OYSTERS'], ['DOUGHNUTS', 'DONUTS']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'skyline', name: 'Space Needle & skyline', fov: 44, from: [47.6293, -122.3598, 96], to: [47.6125, -122.342, 95], sway: 8 }),
  scenic(project, { id: 'needle', name: 'Space Needle', fov: 52, from: [47.6189, -122.3510, 39], to: [47.62051, -122.3493, 91] }),
  scenic(project, { id: 'observation', name: 'Observation deck', fov: 54, from: [47.62035, -122.3492, 158], to: [47.606, -122.334, 110] }),
  scenic(project, { id: 'waterfront', name: 'Elliott Bay', fov: 48, from: [47.6035, -122.3492, 22], to: [47.6072, -122.3385, 60], sway: 14 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [47.6075, -122.3375], radius: 1150, height: 430, look: 90 })
];

const boats = [
  { model: carFerry, speed: 6, count: 2, path: [[47.6025, -122.3425], [47.6040, -122.3520], [47.6085, -122.3700], [47.6130, -122.3950], [47.6110, -122.3960], [47.6060, -122.3710], [47.6020, -122.3530]] }
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
