import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { riverCruise, riverClipper, thereAndBack } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ff5a2a'];
const vehicles = {
  labels: { car: 'Taxi' },
  // Turquoise, yellow, white, blue and gold, a colour for each of the companies
  taxi: { body: 'liftback', roofBox: '#f2f6f2', ink: '#0f6a72', box: { width: 0.44, height: 0.14, depth: 0.16, lift: 0.02 }, signAt: 0.3, paints: [0x2fa9b8, 0x2fa9b8, 0xe9bb1f, 0xeef0f0, 0x2a5fb0, 0x2fa9b8, 0xc9a45a], player: 0x2fa9b8, badge: null, numbers: ['出租', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { stripe: 0x1f4fa8, pin: 0x1f4fa8 },
  plates: {
    region: '',
    bus: { plate: 0xf2c21a, ink: 0x15171a },
    rows: [['沪A·7K208', '#1f55a5'], ['沪B·3M961', '#1f55a5'], ['沪AD·18652', '#7fc79a'], ['沪C·9R174', '#1f55a5'], ['沪AF·50937', '#7fc79a']].map(([label, bg]) => ({ bg, bar: bg, fg: bg === '#1f55a5' ? '#ffffff' : '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#2fa9b8', ink: '#ffffff', emblem: '沪', title: '浦江出租', lines: ['PUJIANG TAXI', '电调 96822'] },
    plate: { bg: '#1f55a5', ink: '#ffffff', top: '', number: '沪A·X2608', bottom: '' }
  },
  bus: {
    decks: 1,
    bikeRack: false,
    plain: [{ body: 0xf1f3f2, stripe: 0x2a86d0, ribbon: 0x36b06a }, { body: 0xf1f3f2, stripe: 0xd8402a, ribbon: 0xf0a81c }, { body: 0x2a86d0, stripe: 0xf1f3f2, ribbon: 0xf1f3f2 }],
    routes: [
      ['20', '九江路外滩 THE BUND', ...LED], ['37', '南京东路 NANJING RD', ...LED], ['11', '老西门 LAOXIMEN', ...LED], ['26', '淮海路 HUAIHAI RD', ...LED],
      ['65', '上海火车站 RAILWAY STN', ...LED], ['81', '陆家嘴 LUJIAZUI', ...LED], ['911', '人民广场 PEOPLE’S SQ', ...LED], ['55', '五角场 WUJIAOCHANG', ...LED]
    ]
  }
};

const shops = [
  ['小笼包 DUMPLINGS', '小笼包'], ['生煎 FRIED BUNS', '生煎'], ['茶庄 TEA', '茶庄'], ['旗袍 QIPAO', '旗袍'], ['面馆 NOODLES', '面馆'], ['药房 PHARMACY', '药房'],
  ['书店 BOOKS', '书店'], ['咖啡 COFFEE', '咖啡'], ['点心 PASTRIES', '点心'], ['水果 FRUIT', '水果'], ['丝绸 SILK', '丝绸'], ['理发 BARBER', '理发'],
  ['便利店 24H', '便利'], ['熟食 DELI', '熟食'], ['眼镜 OPTICIAN', '眼镜'], ['花店 FLOWERS', '花店']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'lujiazui', name: 'Lujiazui from the Bund', fov: 58, from: [31.2402, 121.4864, 18], to: [31.2382, 121.4990, 190], sway: 10 }),
  scenic(project, { id: 'bund', name: 'The Bund from the river', fov: 46, from: [31.2396, 121.48865, 26], to: [31.2388, 121.4854, 32], sway: 10 }),
  scenic(project, { id: 'bridge', name: 'Garden Bridge', fov: 52, from: [31.24475, 121.48465, 12], to: [31.24535, 121.4858, 9], sway: 5 }),
  scenic(project, { id: 'swfc', name: 'From the Shanghai Tower', fov: 56, from: [31.2360, 121.5000, 480], to: [31.2410, 121.4870, 40] }),
  scenic(project, { id: 'garden', name: 'Yu Garden teahouse', fov: 46, from: [31.22857, 121.48783, 14], to: [31.22863, 121.48749, 4], sway: 2 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [31.2385, 121.4945], radius: 1350, height: 470, look: 120 })
];

// Down the Huangpu past the Bund and round the bend at Lujiazui
const RIVER = [[31.2230, 121.4965], [31.2290, 121.4935], [31.2345, 121.4905], [31.2390, 121.4890], [31.2430, 121.4900], [31.2465, 121.4945], [31.2490, 121.5010]];
const boats = [
  { model: riverCruise, speed: 4, count: 4, path: thereAndBack(RIVER, 70) },
  { model: riverClipper, speed: 6.5, count: 3, phase: 0.1, path: thereAndBack(RIVER, 110) }
];

const crowds = [
  [31.2390, 121.4860, 230, 3], [31.2420, 121.4855, 200, 2.4], [31.2395, 121.4800, 230, 3.4], [31.2380, 121.4740, 260, 3], [31.2285, 121.4875, 170, 4], [31.2405, 121.4965, 230, 2.4],
  [31.2316, 121.4695, 260, 1.8], [31.2210, 121.4690, 190, 2.4], [31.2225, 121.4620, 300, 2]
];

export const CITY_PACK = createOpenCity({
  flight: { from: [31.239, 121.491], toward: [31.23562, 121.50127], altitude: 330 },
  geodata: GEO, vehicles, shops, cameras, boats, crowds, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
