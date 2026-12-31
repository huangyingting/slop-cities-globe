import { bench, bin, busShelter, planter, bollards, sharedBikes, postBox } from '../../open-city/furniture.js';

// How Shanghai looks: banks of granite along the Bund, brick lane houses under tiled roofs, plane trees over the streets
// of the old concessions, and glass towers on both sides of the Huangpu

export const palettes = {
  brickShare: 0.62,
  airConditioners: 0.22,
  pitchedShare: 0.9,
  neon: {
    styles: ['bund', 'offices'], high: 10, reach: 0.9, font: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
    tall: [
      ['沈大成', '#8e1015', '#ffd84f'], ['老凤祥', '#b01318', '#ffd84f'], ['第一食品', '#d8261f', '#ffffff'], ['药房', '#0d6b3f', '#ffffff'], ['茶叶', '#0d6b3f', '#ffe14a'], ['丝绸', '#15171c', '#ff5fb0'],
      ['照相', '#1457a8', '#ffffff'], ['大饭店', '#15171c', '#ffb84a'], ['书城', '#1457a8', '#ffffff'], ['小笼馒头', '#8e1015', '#ffffff'], ['百货', '#d8261f', '#ffe14a'], ['旗袍', '#15171c', '#59d6ff']
    ],
    wide: [
      ['南京路步行街', 'NANJING ROAD', '#8e1015', '#ffd84f'], ['和平大戏院', 'THEATRE', '#15171c', '#ff5fb0'], ['永安百货', 'DEPARTMENT STORE', '#b01318', '#ffd84f'], ['外滩咖啡', 'BUND CAFÉ', '#f4f4ee', '#1457a8'],
      ['新世界', 'NEW WORLD', '#1457a8', '#ffffff'], ['梨膏糖', 'PEAR SWEETS', '#f2b81e', '#8e1015']
    ]
  },
  lilong: [0xb9a48c, 0xc9b79c, 0xa79c90, 0xd3c4a8, 0xb5aca0],
  bund: [0xcfc3ab, 0xbfb196, 0xb3a78f, 0xd9cfba, 0xa79d8a, 0xc4b8a0],
  house: [0xd9cfbc, 0xc4b8a4, 0xe2dacb, 0xb7ada0],
  flat: [0xe3d8c6, 0xd4c1ab, 0xc9cfcd, 0xe8ddcf, 0xd9b9a2, 0xcfc6b6, 0xddd0b9],
  office: [0xc6c2b8, 0xb3b4b1, 0xd6cfc1, 0xa8a59d, 0xcdb99c],
  block: [0xc9bca2, 0xb9ab92, 0xd4c8b0, 0xa89c88],
  brick: [0x8d4a3a, 0x7a4034, 0x6f6a66, 0x9a5a46, 0x85817c, 0x774a3e],
  tiles: [0x9c4a34, 0x8a4230, 0x5f6264, 0xa85a40, 0x55585a]
};

export const street = {
  lamps: { color: 0x3b4246, mastFrom: 14 },
  housing: 0x1c1f22,
  sign: { background: '#1c5fa8', ink: '#ffffff' },
  parking: { from: 8.6, share: 0.35 },
  streetTrees: { share: { lilong: 0.85, bund: 0.45, offices: 0.6, housing: 0.6, 'glass-towers': 0.4, generic: 0.7, brick: 0.7 }, species: ['plane', 'plane', 'plane', 'evergreen', 'plane'] },
  parkTrees: { density: 0.5, species: ['plane', 'evergreen', 'plane', 'locust', 'evergreen', 'conifer'] },
  furniture: [
    { geometry: sharedBikes, share: 0.13, half: 1.2, height: 1.1 },
    { geometry: bin(0x4c5a52), share: 0.07, half: 0.3, height: 1 },
    { geometry: bench({ wood: 0x8a6a48, metal: 0x3a3f42 }), share: 0.04, half: 0.8, height: 0.9 },
    { geometry: planter({ tub: 0x8c8f8c, leaf: 0x3f7a3a, flower: 0xd8486a }), share: 0.05, half: 0.55, height: 1 },
    { geometry: bollards(0x7a7d7c, 0xc9ccc9), share: 0.03, half: 0.85, height: 0.95 },
    { geometry: postBox(0x1f7a4a), share: 0.012, half: 0.35, height: 1.3 },
    { geometry: busShelter({ frame: 0x54606a, roof: 0x3a5f7a }), share: 0.02, half: 1.9, height: 2.6 }
  ]
};

// The delta is flat for a hundred kilometres: the Huangpu winds through it to the Yangtze
export const outline = {
  coasts: [[[31.55, 121.05], [31.60, 121.25], [31.47, 121.42], [31.40, 121.50], [31.36, 121.60], [31.30, 121.72], [31.20, 121.86], [31.08, 121.92], [30.92, 121.95], [30.85, 121.75], [30.80, 121.45], [30.70, 121.20], [30.70, 120.95], [31.20, 120.90]]],
  rivers: [
    { width: 480, path: [[31.395, 121.500], [31.370, 121.520], [31.345, 121.548], [31.315, 121.560], [31.285, 121.568], [31.268, 121.556], [31.258, 121.535], [31.2515, 121.515], [31.2475, 121.4985], [31.2405, 121.4900], [31.2290, 121.4960]] },
    { width: 480, path: [[31.2290, 121.4960], [31.2150, 121.5060], [31.2020, 121.4960], [31.1930, 121.4780], [31.1780, 121.4620], [31.1560, 121.4640], [31.1200, 121.4660], [31.0700, 121.4700], [31.0000, 121.4500], [30.9900, 121.3300], [30.9900, 121.2000]] }
  ],
  green: 0.25,
  density: 0.85,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [31.1950, 121.4360, 900, 130, 0.5], [31.2250, 121.4430, 700, 140, 0.45], [31.2240, 121.5400, 1100, 110, 0.45], [31.2090, 121.4000, 1200, 110, 0.45], [31.2700, 121.4800, 1100, 95, 0.5],
    [31.2820, 121.5150, 1300, 80, 0.45], [31.2480, 121.4200, 1200, 90, 0.5], [31.1700, 121.4900, 1200, 100, 0.4], [31.2400, 121.5600, 1200, 85, 0.45], [31.1900, 121.5200, 1200, 85, 0.45], [31.2980, 121.4300, 1400, 75, 0.45]
  ],
  house: { height: [12, 32], width: [14, 30], depth: [10, 16] },
  tower: { width: [22, 36], depth: [16, 28], glass: 0.4 },
  tints: [[0.84, 0.79, 0.71], [0.78, 0.72, 0.65], [0.74, 0.77, 0.77], [0.86, 0.76, 0.66], [0.66, 0.66, 0.66], [0.9, 0.87, 0.81]]
};
