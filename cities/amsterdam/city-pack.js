import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { canalBoat, sloop, thereAndBack } from '../open-city/boats.js';
import { carriage, trainMaterial } from '../open-city/railways.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { CANALS } from './js/canals.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Taxi' },
  // Dark saloons with blue plates
  taxi: { body: 'saloon', roofBox: '#f6f7f2', ink: '#15181b', box: { width: 0.42, height: 0.14, depth: 0.16 }, paints: [0x101214, 0x24282c, 0x101214, 0x3a4046, 0xd9dcde], player: 0x101214, badge: null, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { stripe: 0x1f3fa8, pin: 0xe0561c, lights: [[0x0f3c9a, 0x286eff], [0x0f3c9a, 0x286eff]] },
  plates: {
    region: '',
    bus: { plate: 0xf5c518, ink: 0x15171a },
    rows: ['GX-418-K', 'TP-306-V', '8-KZL-21', 'RD-934-B', 'H-625-SN'].map((label) => ({ bg: '#f5c518', bar: '#1c3f9a', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#101214', ink: '#f1eee6', emblem: 'T', title: 'GRACHTENTAXI', lines: ['AMSTERDAM', 'TX-731-A'] },
    plate: { bg: '#8fc4e8', band: '#1c3f9a', ink: '#15171a', top: 'NL', number: 'TX-731-A', bottom: '' }
  },
  bus: {
    bikeRack: false,
    plain: [{ body: 0xe9ecee, stripe: 0x1f5fa8, ribbon: 0x1f5fa8 }, { body: 0xe9ecee, stripe: 0x1f5fa8, ribbon: 0xc9252c }, { body: 0xc9252c, stripe: 0xe9ecee, ribbon: 0x5c6166 }],
    routes: [
      ['18', 'CENTRAAL STATION', ...LED], ['21', 'GEUZENVELD', ...LED], ['22', 'MUIDERPOORT', ...LED], ['48', 'BORNEOEILAND', ...LED],
      ['397', 'SCHIPHOL', ...LED], ['347', 'UITHOORN', ...LED], ['304', 'PURMEREND', ...LED], ['316', 'EDAM', ...LED]
    ]
  }
};

const shops = [
  ['BRUIN CAFÉ', 'CAFÉ'], ['KAASWINKEL', 'KAAS'], ['BLOEMEN', 'BLOEMEN'], ['STROOPWAFELS', 'WAFELS'], ['FIETSEN', 'FIETSEN'], ['BAKKERIJ', 'BAKKER'],
  ['BOEKHANDEL', 'BOEKEN'], ['HARING & VIS', 'HARING'], ['PANNENKOEKEN', 'PANCAKES'], ['ANTIEK', 'ANTIEK'], ['APOTHEEK', 'APOTHEEK'], ['FRITES', 'FRITES'],
  ['KAPPER', 'KAPPER'], ['KOFFIE & THEE', 'KOFFIE'], ['TULPENBOLLEN', 'TULPEN'], ['SLIJTERIJ', 'SLIJTER']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'wester', name: 'Prinsengracht', fov: 44, from: [52.37690, 4.88495, 5], to: [52.37430, 4.88370, 26], sway: 2 }),
  scenic(project, { id: 'roofs', name: 'Over the canals', fov: 46, from: [52.3664, 4.8800, 62], to: [52.3725, 4.8890, 12], sway: 14 }),
  scenic(project, { id: 'rijks', name: 'Rijksmuseum', fov: 44, from: [52.36190, 4.88830, 14], to: [52.36000, 4.88530, 16], sway: 5 }),
  scenic(project, { id: 'magere', name: 'Skinny Bridge', fov: 40, from: [52.36260, 4.90265, 3], to: [52.36375, 4.90245, 5], sway: 5 }),
  scenic(project, { id: 'dam', name: 'Dam Square', fov: 56, from: [52.37290, 4.89390, 12], to: [52.37320, 4.89150, 14], sway: 4 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [52.3700, 4.8910], radius: 720, height: 260, look: 20 })
];

const boats = [
  ...['Prinsengracht', 'Keizersgracht', 'Herengracht', 'Singel'].map((name) => ({ model: canalBoat, speed: 2.4, count: 4, path: thereAndBack(CANALS[name], 3.4) })),
  ...['Prinsengracht', 'Brouwersgracht', 'Oudezijds Voorburgwal', 'Herengracht', 'Oudeschans'].map((name) => ({ model: sloop, speed: 2.4, count: 3, phase: 0.125, path: thereAndBack(CANALS[name], 3.2) })),
  { model: canalBoat, speed: 3, count: 3, path: thereAndBack(CANALS.Amstel, 7) }
];

const tracks = { car: 'tram', gauge: 1.435, slot: false, lines: [
  ['Damrak', [52.3785, 4.8900], [52.3725, 4.9000]], ['Rokin', [52.3730, 4.8900], [52.3668, 4.8960]], ['Vijzelstraat', [52.3670, 4.8900], [52.3630, 4.8940]], ['Vijzelgracht', [52.3632, 4.8890], [52.3600, 4.8940]],
  ['Raadhuisstraat', [52.3745, 4.8830], [52.3725, 4.8910]], ['Rozengracht', [52.3745, 4.8760], [52.3720, 4.8840]], ['Nieuwezijds Voorburgwal', [52.3780, 4.8890], [52.3690, 4.8960]],
  ['Leidsestraat', [52.3675, 4.8820], [52.3640, 4.8900]], ['Utrechtsestraat', [52.3665, 4.8960], [52.3600, 4.9000]], ['Weteringschans', [52.3630, 4.8820], [52.3590, 4.9000]], ['Marnixstraat', [52.3780, 4.8740], [52.3640, 4.8820]]
].map(([street, from, to]) => ({ street, from, to })) };

// The yellow and blue double-deck intercities
const trains = {
  length: 26, cars: 6, speed: 11, count: 5, gap: 20,
  material: trainMaterial,
  model() {
    const YELLOW = 0xf2c21a, BLUE = 0x1f3f8f, GLASS = 0x26323a, DARK = 0x24282b;
    const boxes = [[2.8, 0.5, 23, 0, 0.6, 0, DARK], [2.95, 3.5, 25.4, 0, 2.6, 0, YELLOW], [2.7, 0.3, 25, 0, 4.5, 0, 0xc9ccce], [2.6, 1.1, 0.1, 0, 3.1, 12.75, GLASS, 1], [2.96, 0.7, 0.1, 0, 1.5, 12.75, BLUE]];
    for (const x of [-1, 1]) boxes.push([0.3, 0.18, 0.1, x, 1.6, 12.82, 0xfff4d8, 2]);
    for (const s of [-1, 1]) {
      boxes.push([0.04, 0.85, 21, s * 1.485, 3.55, 0, GLASS, 1], [0.04, 0.85, 14, s * 1.485, 1.75, 0, GLASS, 1], [0.03, 0.55, 25, s * 1.485, 2.6, 0, BLUE]);
      for (const z of [-9, 9]) boxes.push([0.06, 2.1, 1.5, s * 1.485, 2, z, BLUE]);
    }
    for (const z of [-9, 9]) for (const o of [-1.2, 1.2]) boxes.push([1.4, 0.85, 0.85, 0, 0.44, z + o, 0x33373a]);
    return carriage(boxes);
  }
};

const crowds = [
  [52.3731, 4.8926, 130, 3.4], [52.3755, 4.8960, 190, 2.8], [52.3775, 4.8995, 150, 3], [52.3718, 4.8912, 170, 2.6], [52.3641, 4.8828, 130, 2.8], [52.3660, 4.8965, 130, 2.4],
  [52.3740, 4.8985, 170, 2.6], [52.3727, 4.9003, 110, 2], [52.3600, 4.8855, 170, 2], [52.3745, 4.8815, 260, 1.5]
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, tracks, trains, crowds, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
