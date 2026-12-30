import { bench, bin, planter, vendingMachines, barLantern, bikeRack, busShelter } from '../../open-city/furniture.js';

// How Tokyo looks: narrow buildings of bars and shops hung with signs, tiled apartments and small houses under a web of
// wires, and the plain around it with Mount Fuji beyond

const FONT = '"Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", "Meiryo", sans-serif';

export const palettes = {
  neon: {
    high: 22, reach: 0.7, font: FONT,
    tall: [
      ['居酒屋', '#b3161c', '#ffffff'], ['カラオケ', '#1a4fb0', '#ffe94a'], ['焼鳥', '#15171c', '#ff8a2a'], ['ラーメン', '#d8261f', '#ffe14a'], ['喫茶', '#4a2c1c', '#f4e6c8'], ['薬局', '#f4f6f2', '#1c8a4a'],
      ['寿司', '#f4f1e6', '#15171c'], ['麻雀', '#0d6b3f', '#ffffff'], ['酒場', '#15171c', '#ff5fb0'], ['書店', '#1d3a6e', '#ffffff'], ['美容室', '#f2c4d2', '#7a1f45'], ['歯科', '#ffffff', '#1c6fb0']
    ],
    wide: [
      ['牛丼', 'BEEF BOWL', '#e06a1c', '#ffffff'], ['家電', 'ELECTRONICS', '#c4161c', '#ffffff'], ['劇場', 'THEATRE', '#15171c', '#ffd84f'],
      ['古着', 'USED CLOTHING', '#2c5f86', '#ffffff'], ['回転寿司', 'SUSHI', '#ffffff', '#c4161c'], ['音楽', 'RECORDS', '#ffd21c', '#15171c']
    ]
  },
  brickShare: 0.06,
  airConditioners: 0.05,
  pitchedShare: 0.42,
  zakkyo: [0xd6d3cc, 0xbfc1c0, 0xe6e3dc, 0xa9a7a2, 0x8c8f92, 0xcabda9, 0xdcd8d2, 0x6f7376, 0xb8a894, 0xc9cfd1],
  house: [0xe8e4da, 0xd8d0c0, 0xc6c4bd, 0xefece4, 0xb4aea2, 0xa89a88, 0xd3d6d4, 0x8f8a82],
  flat: [0xd9d2c6, 0xc2b19c, 0xe4e0d8, 0xb09a84, 0xcfd0cc, 0xa8a49c, 0xd8c6b2, 0x9c8878],
  office: [0xc8c8c4, 0xb0b3b4, 0xdad8d2, 0x9b9ea0, 0xc4bcae],
  block: [0xd2cdc2, 0xbfb8aa, 0xa8a59c],
  brick: [0x8a5a48, 0x9c6a54, 0x74483a],
  tiles: [0x3f454c, 0x4a4f56, 0x5a4a42, 0x36424c, 0x565a5c]
};

export const street = {
  lamps: { color: 0x8c9294, mastFrom: 11 },
  housing: 0xd9dbd8,
  sign: { background: '#1f4fa3', ink: '#ffffff' },
  parking: { from: 9.5, share: 0.06 },
  minTreeHeight: 4,
  streetTrees: { share: { offices: 0.55, 'glass-towers': 0.6, neon: 0.14, jutaku: 0.06, generic: 0.2 }, species: ['locust', 'elm', 'locust', 'evergreen'] },
  parkTrees: { density: 0.86, species: ['evergreen', 'evergreen', 'elm', 'evergreen', 'conifer', 'locust'] },
  wires: { styles: ['jutaku', 'neon', 'generic'], widest: 8 },
  furniture: [
    { geometry: vendingMachines, share: 0.05, half: 1.4, height: 1.9, styles: { neon: 0.07, 'glass-towers': 0.015, offices: 0.03 } },
    { geometry: barLantern, share: 0, half: 0.5, height: 2.2, styles: { neon: 0.11, jutaku: 0.008 } },
    { geometry: planter({ tub: 0x8b8880, leaf: 0x3a6b34, flower: 0xd6789a }), share: 0.05, half: 0.55, height: 1 },
    { geometry: bikeRack, share: 0.05, half: 0.9, height: 0.9 },
    { geometry: bin(0x9ba1a3, 0x3a3f42), share: 0.015, half: 0.3, height: 1 },
    { geometry: bench({ wood: 0x8a6a4a }), share: 0.02, half: 0.8, height: 0.9, styles: { neon: 0 } },
    { geometry: busShelter({ frame: 0x5c6468, roof: 0x4a7a5a }), share: 0.01, half: 1.9, height: 2.6, styles: { jutaku: 0 } }
  ]
};

// The Kanto plain from the hills in the west to Tokyo Bay
export const outline = {
  coasts: [
    [[35.95, 139.3], [35.95, 139.99], [35.68, 139.99], [35.655, 139.93], [35.64, 139.86], [35.645, 139.82], [35.635, 139.795], [35.65, 139.775], [35.638, 139.76], [35.61, 139.755],
      [35.585, 139.765], [35.555, 139.79], [35.53, 139.8], [35.5, 139.775], [35.47, 139.7], [35.4, 139.68], [35.3, 139.6], [35.3, 139.3]]
  ],
  green: 0.24,
  density: 0.95,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [35.6815, 139.7655, 1300, 130, 0.5], [35.6660, 139.7580, 800, 150, 0.45], [35.6605, 139.7300, 650, 150, 0.45], [35.6250, 139.7420, 800, 120, 0.45], [35.7300, 139.7150, 700, 120, 0.45],
    [35.6730, 139.7370, 700, 130, 0.4], [35.6430, 139.7140, 450, 90, 0.45], [35.6630, 139.7860, 700, 110, 0.35], [35.7000, 139.7720, 600, 60, 0.55]
  ],
  house: { height: [6, 14], width: [8, 17], depth: [8, 15] },
  tower: { width: [24, 42], depth: [22, 36], glass: 0.6 },
  tints: [[0.86, 0.85, 0.82], [0.76, 0.76, 0.75], [0.9, 0.88, 0.84], [0.66, 0.65, 0.63], [0.8, 0.74, 0.66], [0.7, 0.73, 0.76]],
  // Seen on clear days on its own bearing, but nearer, and smaller by as much
  mountains: [
    { // Mount Fuji, 3,776 m, 97 km to the west-south-west
      ridge: [[35.50, 138.66, 700], [35.44, 138.69, 1700], [35.395, 138.71, 2900], [35.372, 138.722, 3700], [35.3606, 138.7274, 3776], [35.349, 138.733, 3700], [35.325, 138.745, 2900], [35.28, 138.77, 1700], [35.22, 138.80, 700]],
      distance: 21000, scale: 0.29, depth: 2600, snowFrom: 640, rock: 0x55627a, smooth: true
    },
    { // The Tanzawa mountains in front of it
      ridge: [[35.62, 138.95, 500], [35.55, 139.0, 1300], [35.49, 139.04, 1550], [35.46, 139.12, 1500], [35.44, 139.2, 1250], [35.41, 139.25, 500]],
      distance: 19500, scale: 0.3, depth: 1700, snowFrom: 5000, rock: 0x4d5f66
    }
  ]
};
