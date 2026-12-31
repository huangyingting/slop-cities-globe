import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { harbourFerry, yacht, riverClipper } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks, bridgeLanes } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Taxi' },
  taxi: { body: 'sedan', roofBox: '#ffb02a', ink: '#15171a', paints: [0xeef0f0, 0xeef0f0, 0xeef0f0, 0xf2c21a, 0xc9ced2], player: 0xeef0f0, badge: 0x1b3f86, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  police: { checks: [0x1b4fa8, 0xf4f6f8] },
  plates: {
    region: 'NSW',
    bus: { plate: 0xf4c21a, ink: 0x15171a },
    rows: ['DQK 41L', 'CZT 08X', 'EBN 73F', 'BXR 26J', 'FGA 90P'].map((label) => ({ bg: '#f2c21c', bar: '#f2c21c', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#eef0f0', ink: '#1b3f86', emblem: 'T', title: 'HARBOUR CABS', lines: ['T 4096', 'SYDNEY'] },
    plate: { bg: '#f4f4f0', band: '#1b3f86', ink: '#1b3f86', top: 'NSW', number: 'T 4096', bottom: 'TAXI' }
  },
  bus: {
    bikeRack: false,
    plain: [{ body: 0xeaf0f2, stripe: 0x2aa3d8, ribbon: 0x2aa3d8 }, { body: 0xeaf0f2, stripe: 0x2aa3d8, ribbon: 0x1b4f86 }, { body: 0x2a86c4, stripe: 0xeaf0f2, ribbon: 0xf2c21a }],
    routes: [
      ['333', 'BONDI BEACH', ...LED], ['311', 'MILLERS POINT', ...LED], ['324', 'WATSONS BAY', ...LED], ['396', 'MAROUBRA', ...LED],
      ['263', 'CREMORNE', ...LED], ['440', 'ROZELLE', ...LED], ['504', 'CHISWICK', ...LED], ['200', 'BONDI JUNCTION', ...LED]
    ]
  }
};

const shops = [
  ['FLAT WHITE COFFEE', 'COFFEE'], ['MEAT PIES', 'PIES'], ['FISH & CHIPS', 'CHIPS'], ['BOTTLE SHOP', 'BOTTLO'], ['SURF & SWIM', 'SURF'], ['BAKERY', 'BAKERY'],
  ['THAI KITCHEN', 'THAI'], ['NEWSAGENCY', 'NEWS'], ['CHEMIST', 'CHEMIST'], ['OPALS & GEMS', 'OPALS'], ['BOOKSHOP', 'BOOKS'], ['FLORIST', 'FLOWERS'],
  ['DUMPLINGS', 'DUMPLING'], ['HOTEL BAR', 'HOTEL'], ['GELATO', 'GELATO'], ['BARBER', 'BARBER']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'harbour', name: 'Opera House and bridge', fov: 42, from: [-33.8582, 151.2240, 24], to: [-33.8545, 151.2125, 34], sway: 12 }),
  scenic(project, { id: 'opera', name: 'Opera House', fov: 46, from: [-33.8536, 151.2117, 16], to: [-33.8570, 151.2153, 28], sway: 8 }),
  scenic(project, { id: 'skyline', name: 'City from Kirribilli', fov: 48, from: [-33.8497, 151.2175, 34], to: [-33.8640, 151.2100, 80], sway: 12 }),
  scenic(project, { id: 'bridge', name: 'Under the bridge', fov: 56, from: [-33.8553, 151.2110, 5], to: [-33.8515, 151.2110, 58], sway: 3 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [-33.8590, 151.2120], radius: 1050, height: 360, look: 50 })
];

const boats = [
  { model: harbourFerry, speed: 6.5, count: 3, path: [[-33.8596, 151.2117], [-33.8560, 151.2126], [-33.8536, 151.2160], [-33.8535, 151.2235], [-33.8560, 151.2330], [-33.8570, 151.2330], [-33.8547, 151.2235], [-33.8549, 151.2165], [-33.8568, 151.2129]] },
  { model: riverClipper, speed: 9, count: 2, path: [[-33.8590, 151.2122], [-33.8545, 151.2130], [-33.8527, 151.2100], [-33.8522, 151.2020], [-33.8530, 151.1960], [-33.8538, 151.2020], [-33.8538, 151.2095], [-33.8556, 151.2124]] },
  { model: yacht, speed: 2.6, count: 6, path: [[-33.8540, 151.2200], [-33.8515, 151.2270], [-33.8545, 151.2370], [-33.8590, 151.2400], [-33.8605, 151.2300], [-33.8575, 151.2235]] }
];

const crowds = [
  [-33.8612, 151.2108, 190, 3], [-33.8585, 151.2140, 170, 2.6], [-33.8592, 151.2085, 150, 2], [-33.8685, 151.2075, 240, 2.4], [-33.8705, 151.2085, 150, 2.6], [-33.8732, 151.2065, 160, 2.2],
  [-33.8745, 151.2232, 130, 2], [-33.8795, 151.2045, 160, 2.2], [-33.8715, 151.2015, 150, 1.8]
];

export const CITY_PACK = createOpenCity({
  flight: { from: [-33.8542, 151.2186], toward: [-33.8568, 151.2153], altitude: 106 },
  geodata: GEO, vehicles, shops, cameras, boats, crowds, lanes: bridgeLanes, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
