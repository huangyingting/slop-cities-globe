import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { carriage, trainMaterial } from '../open-city/railways.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Taxi' },
  // Tall, in deep indigo, as most of them are now; some of the older black and yellow ones
  taxi: { body: 'cab', roofBox: '#f4f6ff', ink: '#1a2a5c', box: { width: 0.4, height: 0.15, depth: 0.15, lift: 0.02 }, signAt: 0.2, paints: [0x1a2348, 0x1a2348, 0x1a2348, 0x101216, 0x1a2348, 0xe0a81c], player: 0x1a2348, badge: null, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { stripe: 0x15171a, pin: 0x15171a, lights: [[0x8e0d14, 0xff1820], [0x8e0d14, 0xff1820]] },
  plates: {
    region: '',
    bus: { plate: 0x1f7a4a, ink: 0xf4f4f0 },
    rows: ['渋谷 38-16', '新宿 52-07', '品川 71-45', '練馬 20-93', '足立 64-28'].map((label) => ({ bg: '#f4f4f0', fg: '#1c6b3f', label }))
  },
  playerTaxi: {
    door: { bg: '#1a2348', ink: '#f4f1e6', emblem: '東', title: '東京タクシー', lines: ['TOKYO TAXI', '新宿 28-40'] },
    plate: { bg: '#1f7a4a', ink: '#f4f4f0', top: '品川 500', number: '28-40', bottom: '' }
  },
  bus: {
    decks: 1,
    bikeRack: false,
    plain: [{ body: 0xe6dfb8, stripe: 0x3f9a5a, ribbon: 0x3f9a5a }, { body: 0xe9eef0, stripe: 0xc4242b, ribbon: 0xc4242b }, { body: 0xe6dfb8, stripe: 0x3f9a5a, ribbon: 0xe08a2a }],
    routes: [
      ['都01', '新橋駅 SHIMBASHI', ...LED], ['早77', '早稲田 WASEDA', ...LED], ['渋66', '阿佐ケ谷 ASAGAYA', ...LED], ['宿91', '新代田 SHINDAITA', ...LED],
      ['池86', '池袋駅 IKEBUKURO', ...LED], ['渋88', '新橋駅 SHIMBASHI', ...LED], ['品97', '品川駅 SHINAGAWA', ...LED], ['学03', '日赤 HIROO', ...LED]
    ]
  }
};

const shops = [
  ['ラーメン RAMEN', 'ラーメン'], ['寿司 SUSHI', '寿司'], ['居酒屋 IZAKAYA', '居酒屋'], ['薬局 DRUGSTORE', '薬局'], ['書店 BOOKS', '書店'], ['喫茶 COFFEE', '喫茶'],
  ['古着 VINTAGE', '古着'], ['カレー CURRY', 'カレー'], ['そば SOBA', 'そば'], ['花屋 FLOWERS', '花屋'], ['レコード RECORDS', '音楽'], ['コンビニ 24H', '24H'],
  ['美容室 HAIR', '美容室'], ['焼肉 YAKINIKU', '焼肉'], ['文具 STATIONERY', '文具'], ['クレープ CREPES', 'クレープ']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'scramble', name: 'Shibuya Crossing', fov: 58, from: [35.65920, 139.70125, 30], to: [35.65955, 139.70035, 3], sway: 3 }),
  scenic(project, { id: 'fuji', name: 'Shinjuku and Mount Fuji', fov: 34, from: [35.6962, 139.7085, 150], to: [35.6892, 139.6925, 150], sway: 14 }),
  scenic(project, { id: 'kabukicho', name: 'Kabukicho', fov: 52, from: [35.69362, 139.70149, 5], to: [35.69475, 139.70191, 9], sway: 0.8 }),
  scenic(project, { id: 'gymnasium', name: 'Yoyogi Gymnasium', fov: 46, from: [35.6654, 139.7022, 45], to: [35.6680, 139.6998, 14], sway: 10 }),
  scenic(project, { id: 'south', name: 'Tokyo Tower', fov: 30, from: [35.6640, 139.6940, 170], to: [35.6586, 139.7454, 130], sway: 12 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [35.6605, 139.7005], radius: 850, height: 330, look: 60 })
];

// A carriage of the loop line: steel sides with green doors, 20 m
const trains = {
  length: 20, cars: 11, speed: 15, count: 9, gap: 14,
  material: trainMaterial,
  model() {
    const STEEL = 0xc3c8cb, GREEN = 0x6fae2c, GLASS = 0x2a343a, DARK = 0x24282b, boxes = [
      [2.9, 0.5, 17.5, 0, 0.62, 0, DARK], [2.95, 2.75, 19.5, 0, 2.25, 0, STEEL], [2.7, 0.28, 19.5, 0, 3.72, 0, 0x9aa0a3], [1.7, 0.42, 4.2, 0, 4.02, -3, 0xb4b9bb],
      [2.6, 1.3, 0.1, 0, 2.55, 9.74, DARK, 1], [2.96, 0.5, 0.1, 0, 1.25, 9.75, GREEN], [2.2, 0.35, 0.1, 0, 3.42, 9.75, GLASS, 1]
    ];
    for (const x of [-1, 1]) boxes.push([0.3, 0.16, 0.1, x, 1.72, 9.8, 0xfff4d8, 2]);
    for (const s of [-1, 1]) {
      for (const z of [-7.2, -2.4, 2.4, 7.2]) { boxes.push([0.05, 2.1, 1.35, s * 1.48, 2.02, z, GREEN]); boxes.push([0.03, 0.95, 1.05, s * 1.515, 2.45, z, GLASS, 1]); }
      for (const z of [-4.8, 0, 4.8]) boxes.push([0.04, 0.95, 2.5, s * 1.48, 2.45, z, GLASS, 1]);
    }
    for (const z of [-6.8, 6.8]) for (const o of [-1.05, 1.05]) boxes.push([1.3, 0.8, 0.8, 0, 0.42, z + o, 0x33373a]);
    return carriage(boxes);
  }
};

// The scramble, Center-gai, Takeshita Street, the station's east side and Kabukicho
const crowds = [
  [35.65948, 139.70055, 95, 6], [35.6603, 139.6988, 130, 3.4], [35.6586, 139.6980, 140, 2.4], [35.6714, 139.7040, 130, 3], [35.6680, 139.7070, 220, 1.8],
  [35.6915, 139.7015, 170, 3], [35.6945, 139.7022, 150, 3.4], [35.6905, 139.7055, 200, 2.2], [35.6896, 139.6985, 150, 2]
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, trains, crowds, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
