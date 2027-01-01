import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { starFerry, junk } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Red taxi' },
  // Red under a silver roof
  taxi: { body: 'comfort', roof: 0xd5d8d8, roofBox: '#fbfbf4', ink: '#c21a1f', box: { width: 0.4, height: 0.15 }, paints: [0xc4161c], player: 0xc4161c, badge: null, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { stripe: 0x1f3f9c, pin: 0xd3222a },
  plates: {
    region: '',
    rear: 0xf5c518, // white in front, yellow behind
    bus: { plate: 0xf2f2ee, ink: 0x15171a },
    rows: ['HK 4218', 'TX 3067', 'LM 8821', 'PR 1934', 'VB 6250'].map((label) => ({ bg: '#f4f4f0', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#c4161c', ink: '#ffffff', emblem: '4', title: 'TAXI 的士', lines: ['URBAN · 市區', 'HK 7948'] },
    plate: { bg: '#f4f4f0', ink: '#15171a', top: '', number: 'HK 7948', bottom: '' }
  },
  bus: {
    decks: 2,
    bikeRack: false,
    plain: [{ body: 0xb8161d, stripe: 0xb8161d, ribbon: 0xe8c36a }, { body: 0xf0c52a, stripe: 0xc62f2a, ribbon: 0x2456a0 }, { body: 0xb8161d, stripe: 0xb8161d, ribbon: 0xf2f0e8 }],
    routes: [
      ['1', '尖沙咀碼頭 STAR FERRY', ...LED], ['6', '荔枝角 LAI CHI KOK', ...LED], ['2', '蘇屋 SO UK', ...LED], ['10', '北角 NORTH POINT', ...LED],
      ['15', '山頂 THE PEAK', ...LED], ['234X', '荃灣 TSUEN WAN', ...LED], ['101', '堅尼地城 KENNEDY TOWN', ...LED], ['5B', '銅鑼灣 CAUSEWAY BAY', ...LED]
    ]
  }
};

const shops = [
  ['茶餐廳 TEA HOUSE', '茶餐廳'], ['藥房 PHARMACY', '藥房'], ['燒臘 ROAST GOOSE', '燒臘'], ['金行 GOLDSMITH', '金行'], ['海味 DRIED SEAFOOD', '海味'], ['麵家 NOODLES', '麵家'],
  ['士多 STORE', '士多'], ['餅店 BAKERY', '餅店'], ['涼茶 HERBAL TEA', '涼茶'], ['時裝 FASHION', '時裝'], ['電器 ELECTRICAL', '電器'], ['冰室 CAFÉ', '冰室'],
  ['書局 BOOKSHOP', '書局'], ['髮廊 HAIR SALON', '髮廊'], ['點心 DIM SUM', '點心'], ['眼鏡 OPTICIAN', '眼鏡']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'harbour', name: 'Victoria Harbour', fov: 46, from: [22.2915, 114.1695, 26], to: [22.2815, 114.1605, 140], sway: 12 }),
  scenic(project, { id: 'kowloon', name: 'Kowloon from Central', fov: 46, from: [22.2860, 114.1625, 60], to: [22.3030, 114.1650, 130], sway: 12 }),
  scenic(project, { id: 'nathan', name: 'Nathan Road', fov: 56, from: [22.2990, 114.17208, 9], to: [22.3054, 114.17161, 14], sway: 1 }),
  scenic(project, { id: 'icc', name: 'From the ICC', fov: 56, from: [22.3020, 114.1625, 400], to: [22.2820, 114.1620, 60] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [22.2905, 114.1670], radius: 1500, height: 480, look: 100 })
];

const boats = [
  { model: starFerry, speed: 5, count: 2, path: [[22.2925, 114.1677], [22.2905, 114.1655], [22.2882, 114.1626], [22.2880, 114.1618], [22.2888, 114.1622], [22.2912, 114.1650]] },
  { model: starFerry, speed: 5, count: 1, path: [[22.2922, 114.1688], [22.2885, 114.1716], [22.2858, 114.1741], [22.2856, 114.1733], [22.2882, 114.1708]] },
  { model: junk, speed: 3, count: 1, path: [[22.2902, 114.1690], [22.2895, 114.1760], [22.2872, 114.1800], [22.2868, 114.1770], [22.2882, 114.1735], [22.2890, 114.1680]] }
];

export const CITY_PACK = createOpenCity({
  flight: { from: [22.2913, 114.1658], toward: [22.285296, 114.159276], altitude: 240 },
  geodata: GEO, vehicles, shops, cameras, boats, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
