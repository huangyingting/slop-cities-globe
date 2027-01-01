import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { bumboat } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const vehicles = {
  labels: { car: 'Taxi' },
  taxi: { body: 'sedan', roofBox: '#f4f6f8', paints: [0x1f63c3, 0x1f63c3, 0xf2c200, 0x1f63c3, 0xc9cdd2, 0x1f63c3, 0xc8102e], player: 0x1f63c3, badge: 0xffffff, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { stripe: 0x1f3f9c, pin: 0xc8242c },
  plates: {
    region: '',
    bus: { plate: 0x17191c, ink: 0xf2f2ee },
    rows: ['SHC 4721 D', 'SHD 318 G', 'SLA 5062 K', 'SGX 842 Z', 'SNB 7305 M'].map((label) => ({ bg: '#17191c', fg: '#f2f2ee', label }))
  },
  playerTaxi: {
    door: { bg: '#1f63c3', ink: '#ffffff', emblem: '', title: 'CITY TAXI', lines: ['SHC 7948 A', 'BOOK · HAIL · RIDE'] },
    plate: { bg: '#17191c', ink: '#f2f2ee', top: '', number: 'SHC 7948A', bottom: '' }
  },
  bus: {
    decks: 2,
    bikeRack: false,
    plain: [{ body: 0x55a83f, stripe: 0x2f7a30, ribbon: 0xd3ecc6 }],
    routes: [
      ['36', 'ORCHARD / CHANGI AIRPORT', '#1c1c1c', '#ff9d1c'], ['97', 'MARINA CENTRE', '#1c1c1c', '#ff9d1c'], ['106', 'SHENTON WAY', '#1c1c1c', '#ff9d1c'],
      ['133', 'BUGIS', '#1c1c1c', '#ff9d1c'], ['56', 'MARINA CTR TER', '#1c1c1c', '#ff9d1c'], ['14', 'CLEMENTI', '#1c1c1c', '#ff9d1c'],
      ['124', 'HARBOURFRONT', '#1c1c1c', '#ff9d1c'], ['7', 'BEDOK INT', '#1c1c1c', '#ff9d1c']
    ]
  }
};

const shops = [
  ['KOPITIAM', 'KOPI'], ['CHICKEN RICE', 'RICE'], ['KAYA TOAST & COFFEE', 'KOPI'], ['LAKSA HOUSE', 'LAKSA'], ['TAILOR & TEXTILES', 'TAILOR'], ['MINIMART', 'MART'],
  ['BUBBLE TEA', 'TEA'], ['SEAFOOD RESTAURANT', 'CRAB'], ['MEDICAL HALL', 'HERBS'], ['ROTI PRATA', 'PRATA'], ['GOLDSMITH', 'GOLD'], ['BOOKSHOP', 'BOOKS'],
  ['HAIR SALON', 'HAIR'], ['ICE KACANG DESSERTS', 'DESSERT'], ['BAKERY', 'BAKERY'], ['SATAY & GRILL', 'SATAY']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'marinabay', name: 'Marina Bay', fov: 50, from: [1.28705, 103.8541, 14], to: [1.2836, 103.8606, 95] }),
  scenic(project, { id: 'gardens', name: 'Gardens by the Bay', fov: 51, from: [1.28124, 103.86503, 52], to: [1.28195, 103.86394, 27] }),
  scenic(project, { id: 'skypark', name: 'SkyPark', fov: 56, from: [1.2852, 103.86115, 208], to: [1.2845, 103.8515, 90] }),
  scenic(project, { id: 'flyer', name: 'Singapore Flyer', fov: 52, from: [1.2879, 103.8606, 20], to: [1.2894, 103.8631, 84] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [1.2848, 103.8568], radius: 1050, height: 420, look: 90 })
];

const boats = [
  { model: bumboat, speed: 2.4, count: 4, path: [[1.2874, 103.8553], [1.2873, 103.8570], [1.2862, 103.8576], [1.2848, 103.8572], [1.2830, 103.8566], [1.2820, 103.8557], [1.2832, 103.8553], [1.2852, 103.8556], [1.2866, 103.8550]] }
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
