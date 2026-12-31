import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { riverClipper } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const BLIND = ['#101113', '#f4f2e6'];
const RED = { body: 0xb5121b, stripe: 0xb5121b, ribbon: 0xe9e4d8 };
const BLUE_LIGHT = [0x0f3c9a, 0x286eff];
const vehicles = {
  labels: { car: 'Black cab' },
  taxi: { body: 'cab', roofBox: '#ff9d1c', box: { width: 0.42, height: 0.13, depth: 0.13, lift: 0.02 }, signAt: 0.06, paints: [0x0d0e10, 0x0d0e10, 0x0d0e10, 0x14251c, 0x0d0e10, 0x3a1016], player: 0x0d0e10, badge: null, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { checks: [0xe3d31c, 0x1d4b9c], lights: [BLUE_LIGHT, BLUE_LIGHT] },
  plates: {
    region: '',
    rear: 0xf5c518, // white in front, yellow behind
    bus: { plate: 0xf2f2ee, ink: 0x15171a },
    rows: ['LK24 TXC', 'LB21 VKD', 'GX19 HRO', 'LR70 PWN', 'KY23 EFM'].map((label) => ({ bg: '#f4f4f0', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#0d0e10', ink: '#e8e4d6', emblem: '', title: 'LICENSED TAXI', lines: ['LONDON · 79480', '6 PASSENGERS'] },
    plate: { bg: '#f4f4f0', ink: '#15171a', top: '', number: 'LK24 TXC', bottom: '' }
  },
  bus: {
    decks: 2,
    bikeRack: false,
    plain: [RED],
    routes: [
      ['11', 'FULHAM BROADWAY', ...BLIND], ['15', 'TOWER HILL', ...BLIND], ['9', 'HAMMERSMITH', ...BLIND], ['24', 'HAMPSTEAD HEATH', ...BLIND],
      ['73', 'STOKE NEWINGTON', ...BLIND], ['38', 'VICTORIA', ...BLIND], ['139', 'WATERLOO', ...BLIND], ['188', 'NORTH GREENWICH', ...BLIND]
    ]
  }
};

const shops = [
  ['THE RED LION', 'PUB'], ['FISH & CHIPS', 'CHIPS'], ['TEA ROOMS', 'TEA'], ['BOOKSELLERS', 'BOOKS'], ['GREENGROCER', 'FRUIT'], ['TAILORS & HATTERS', 'TAILOR'],
  ['THE KING’S ARMS', 'ALES'], ['CHEMIST', 'CHEMIST'], ['CURRY HOUSE', 'CURRY'], ['NEWSAGENT', 'NEWS'], ['PIE & MASH', 'PIES'], ['FLORIST', 'FLOWERS'],
  ['ANTIQUES', 'ANTIQUES'], ['UMBRELLAS & STICKS', 'BROLLY'], ['BAKERY', 'BAKERY'], ['COFFEE', 'COFFEE']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'westminster', name: 'Westminster', fov: 46, from: [51.5022, -0.1212, 14], to: [51.5006, -0.1250, 46], sway: 8 }),
  scenic(project, { id: 'eye', name: 'London Eye', fov: 58, from: [51.5045, -0.1222, 10], to: [51.5033, -0.1196, 66], sway: 8 }),
  scenic(project, { id: 'towerbridge', name: 'Tower Bridge', fov: 52, from: [51.5062, -0.0792, 12], to: [51.5054, -0.0754, 34], sway: 10 }),
  scenic(project, { id: 'shard', name: 'From the Shard', fov: 56, from: [51.5058, -0.0872, 240], to: [51.5136, -0.0925, 40] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [51.5085, -0.1050], radius: 1300, height: 400, look: 40 })
];

// Between the bridges, which are too low for them
const boats = [
  { model: riverClipper, speed: 5, count: 1, path: [[51.5018, -0.1218], [51.5036, -0.1214], [51.5052, -0.1206], [51.5053, -0.1214], [51.5036, -0.1222], [51.5018, -0.1226]] },
  { model: riverClipper, speed: 6, count: 1, path: [[51.5071, -0.0850], [51.5063, -0.0812], [51.5059, -0.0782], [51.5067, -0.0783], [51.5071, -0.0812], [51.5078, -0.0848]] }
];

export const CITY_PACK = createOpenCity({
  flight: { from: [51.5067, -0.0798], toward: [51.5045, -0.0865], altitude: 168 },
  geodata: GEO, vehicles, shops, cameras, boats, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
