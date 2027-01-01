import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { marketStall, cycleDock } from '../open-city/furniture.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: '台北計程車', emblem: '台', paint: 0xffc21c, stripe: null,
  plates: ['TDE-7281', 'TAX-2672', 'BKN-3288', 'RCD-3185', 'AFK-5826'],
  buses: [[0xffffff, 0x238865, 0xf28920], [0xffffff, 0x2975ac, 0xf0b431], [0xf9f6ea, 0xc22935, 0x228156]],
  routes: [['信義', '台北車站'], ['仁愛', '市政府'], ['307', '板橋'], ['262', '民生社區'], ['忠孝', '南港'], ['20', '永春'], ['22', '衡陽路'], ['270', '西門']]
});
const shops = ['牛肉麵', '豆花', '書局', '茶飲', '水餃', '藥局', '眼鏡', '電影院', '滷肉飯', '旅店', '唱片行', '雞排', '便利商店', '早餐店', '咖啡', '機車行'].map((name) => [name, name]);
const neon = {
  styles: ['neon', 'offices'], high: 13, reach: 1.1,
  tall: shops.slice(0, 12).map(([name], i) => [name, ['#ac192c', '#122335', '#075952'][i % 3], ['#ffe763', '#ff74bc', '#e3ffff'][i % 3]]),
  wide: [['西門戲院', 'CINEMA'], ['台北旅店', 'HOTEL'], ['珍珠奶茶', 'BUBBLE TEA'], ['牛肉麵', 'NOODLES'], ['音樂世界', 'RECORDS'], ['夜市小吃', 'NIGHT MARKET']]
    .map(([name, en], i) => [name, en, i % 2 ? '#0d4379' : '#a91c35', '#fffccd'])
};
const lighting = dayOf(
  { golden: [11, 261], midday: [61, 181], twilight: [-5, 270], midnight: [-58, 350] }, [[14, 88], [54, 161]],
  { golden: { fogDensity: 0.0002 }, midday: { fogDensity: 0.00017 }, twilight: { skyHorizon: 0xd18189, interiorGlow: 1.55 }, midnight: { interiorGlow: 1.7 } }
);
const looks = {
  palettes: { ...finishes, neon, brickShare: 0.32, airConditioners: 0.45, pitchedShare: 0.21 },
  street: streets('#147451', ['raintree', 'evergreen', 'plane', 'evergreen', 'palm'], 0.68, [
    { geometry: marketStall, share: 0.018, half: 1.1, height: 2.4, styles: { neon: 0.15, 'glass-towers': 0 } },
    { geometry: cycleDock(0xf9a826), share: 0.05, half: 1, height: 1.1 }
  ]),
  outline: {
    ...suburbs, density: 0.87, green: 0.34,
    coasts: [[[24.88, 121.3], [25.22, 121.3], [25.22, 121.8], [24.88, 121.8]]],
    rivers: [{ width: 350, path: [[24.97, 121.54], [25.02, 121.5], [25.05, 121.49], [25.1, 121.47], [25.18, 121.42]] }],
    hills: [[25.026, 121.595, 320, 1800], [25.01, 121.58, 230, 1700], [25.09, 121.57, 430, 2100], [25.14, 121.55, 840, 3100]],
    clusters: [[25.013, 121.465, 1400, 125, 0.55], [25.064, 121.55, 1000, 90, 0.6]]
  }
};
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'xinyi', name: 'Xinyi skyline', fov: 53, from: [25.0292, 121.5698, 250], to: [25.033668, 121.56481, 215] }),
  scenic(project, { id: 'liberty', name: 'Liberty Square', fov: 48, from: [25.0368, 121.5173, 59], to: [25.034637, 121.52182, 22] }),
  scenic(project, { id: 'hall', name: 'Memorial Hall', fov: 46, from: [25.0353, 121.5205, 24], to: [25.034637, 121.52182, 29] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 51, around: [25.033668, 121.56481], radius: 780, height: 375, look: 180 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks, scooters: true,
  flight: { from: [25.0304, 121.571], toward: [25.033668, 121.56481], altitude: 285 },
  crowds: [[25.0421, 121.5081, 340, 3.8], [25.0478, 121.517, 320, 3], [25.0337, 121.5648, 320, 2.6]]
});
