import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { tourBoat, yacht, thereAndBack } from '../open-city/boats.js';
import { carriage, trainMaterial } from '../open-city/railways.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Cab' },
  // Green and white, yellow, and blue: every company its own
  taxi: { body: 'sedan', roofBox: '#ffd23a', ink: '#15171a', box: { width: 0.5, height: 0.14 }, stripe: 0x1f8a4c, paints: [0xf0f2f0, 0xf0f2f0, 0xf2b91a, 0xf0f2f0, 0x2f6fb8], player: 0xf0f2f0, badge: 0x1f8a4c, numbers: ['CAB', '2741'] },
  boroTaxis: false,
  police: { stripe: 0x2a66b8, pin: 0xd3222a, lights: [[0x0f3c9a, 0x286eff], [0x0f3c9a, 0x286eff]] },
  plates: {
    region: 'ILLINOIS',
    bus: { plate: 0xe9eef2, ink: 0xb3262a },
    rows: ['CK 41 827', 'BN 70 315', 'DV 22 964', '908 TX', 'EL 63 170'].map((label) => ({ bg: '#e4ecf2', bar: '#5a9ad0', fg: '#b3262a', label }))
  },
  playerTaxi: {
    door: { bg: '#f0f2f0', ink: '#1f8a4c', emblem: '✶', title: 'WINDY CITY CAB', lines: ['2741', 'CHICAGO'] },
    plate: { bg: '#e4ecf2', band: '#5a9ad0', ink: '#b3262a', top: 'ILLINOIS', number: '2741 TX', bottom: 'TAXI' }
  },
  bus: {
    bikeRack: true,
    plain: [{ body: 0xe6e9ea, stripe: 0x2a66b8, ribbon: 0xc8202c }, { body: 0xe6e9ea, stripe: 0x2a66b8, ribbon: 0x2a66b8 }, { body: 0xe6e9ea, stripe: 0xc8202c, ribbon: 0x2a66b8 }],
    routes: [
      ['151', 'SHERIDAN', ...LED], ['22', 'CLARK', ...LED], ['146', 'MUSEUM CAMPUS', ...LED], ['36', 'BROADWAY', ...LED],
      ['20', 'MADISON', ...LED], ['65', 'GRAND / NAVY PIER', ...LED], ['3', 'KING DRIVE', ...LED], ['124', 'UNION STATION', ...LED]
    ]
  }
};

const shops = [
  ['DEEP DISH PIZZA', 'PIZZA'], ['RED HOTS', 'HOT DOGS'], ['ITALIAN BEEF', 'BEEF'], ['CARAMEL POPCORN', 'POPCORN'], ['JAZZ RECORDS', 'JAZZ'], ['BLUES BAR', 'BLUES'],
  ['STEAKHOUSE', 'STEAKS'], ['TAVERN', 'TAVERN'], ['HARDWARE', 'TOOLS'], ['BOOKS & MAPS', 'BOOKS'], ['HATS', 'HATS'], ['PIEROGI', 'PIEROGI'],
  ['COFFEE ROASTERS', 'COFFEE'], ['DRUGSTORE', 'DRUGS'], ['TAQUERIA', 'TACOS'], ['BARBER', 'BARBER']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'river', name: 'Along the river', fov: 52, from: [41.88865, -87.6215, 15], to: [41.88800, -87.6290, 50], sway: 5 }),
  scenic(project, { id: 'lake', name: 'Skyline from the lake', fov: 44, from: [41.8760, -87.6040, 24], to: [41.8815, -87.6270, 130], sway: 14 }),
  scenic(project, { id: 'loop', name: 'The L on Wabash', fov: 56, from: [41.8811, -87.62617, 13], to: [41.8840, -87.62625, 9], sway: 0.6 }),
  scenic(project, { id: 'bean', name: 'Cloud Gate', fov: 50, from: [41.88274, -87.62352, 3], to: [41.88266, -87.62330, 7], sway: 5 }),
  scenic(project, { id: 'hancock', name: 'From the Hancock', fov: 56, from: [41.8980, -87.6232, 330], to: [41.8830, -87.6270, 90] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [41.8845, -87.6270], radius: 1100, height: 420, look: 120 })
];

const boats = [
  { model: tourBoat, speed: 2.6, count: 4, path: thereAndBack([[41.88855, -87.6140], [41.88870, -87.6190], [41.88880, -87.6235], [41.88790, -87.6270], [41.88740, -87.6310], [41.88700, -87.6350]], 9) },
  { model: tourBoat, speed: 2.6, count: 2, path: thereAndBack([[41.88560, -87.6382], [41.88200, -87.6381], [41.87800, -87.6377], [41.87400, -87.6358]], 8) },
  { model: yacht, speed: 2.6, count: 7, path: [[41.8860, -87.6060], [41.8800, -87.6030], [41.8720, -87.6020], [41.8700, -87.5960], [41.8800, -87.5930], [41.8900, -87.5970]] }
];

// Stainless cars of 14.6 m on the elevated tracks over the streets
const trains = {
  length: 14.8, cars: 6, speed: 8.5, count: 10, gap: 12, gauge: 1.435, steelwork: 0x4c4038,
  material: trainMaterial,
  model() {
    const STEEL = 0xc0c5c8, BLUE = 0x2456a0, RED = 0xc02a30, GLASS = 0x26303a, DARK = 0x24282b, boxes = [
      [2.5, 0.45, 12.6, 0, 0.6, 0, DARK], [2.8, 2.6, 14.4, 0, 2.15, 0, STEEL], [2.5, 0.26, 14.3, 0, 3.55, 0, 0x9ba1a4], [1.6, 0.36, 3.4, 0, 3.8, 2.6, 0xaab0b3],
      [2.5, 1.15, 0.1, 0, 2.45, 7.2, DARK, 1], [2.82, 0.16, 14.42, 0, 1.62, 0, BLUE], [2.82, 0.1, 14.42, 0, 1.44, 0, RED], [1.2, 0.3, 0.1, 0, 3.24, 7.22, GLASS, 1]
    ];
    for (const x of [-0.95, 0.95]) boxes.push([0.26, 0.16, 0.1, x, 1.3, 7.26, 0xfff4d8, 2]);
    for (const s of [-1, 1]) {
      for (const z of [-3.6, 3.6]) boxes.push([0.05, 2, 1.3, s * 1.4, 1.95, z, 0xb0b6b9], [0.03, 0.9, 1, s * 1.43, 2.4, z, GLASS, 1]);
      for (const z of [-5.7, -1.5, 0.3, 1.8, 5.7]) boxes.push([0.04, 0.9, 1.35, s * 1.405, 2.4, z, GLASS, 1]);
    }
    for (const z of [-4.9, 4.9]) for (const o of [-0.9, 0.9]) boxes.push([1.6, 0.7, 0.7, 0, 0.38, z + o, 0x33373a]);
    return carriage(boxes);
  }
};

const crowds = [
  [41.8827, -87.6235, 170, 3], [41.8820, -87.6278, 260, 2.4], [41.8895, -87.6242, 230, 2.6], [41.8950, -87.6243, 330, 2.4], [41.8917, -87.6090, 300, 2.4], [41.8853, -87.6279, 170, 2],
  [41.8795, -87.6240, 170, 2], [41.8900, -87.6310, 260, 1.8], [41.8757, -87.6190, 170, 1.6]
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, trains, crowds, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
