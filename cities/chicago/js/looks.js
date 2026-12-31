import { bench, bin, busShelter, bikeRack, hydrant, newsBoxes, postBox, planter, hotDogCart, cycleDock } from '../../open-city/furniture.js';

// How Chicago looks: broad-windowed blocks of brick and terracotta, black steel and glass, greystones further out, and the
// lake as wide as a sea

export const palettes = {
  brickShare: 0.46,
  airConditioners: 0.03,
  pitchedShare: 0.35,
  chicagoschool: [0xd9cfb8, 0xc9bda4, 0xb8ab93, 0xe4dccb, 0xa89c88, 0xcbb491, 0xbfb5a4],
  house: [0xb9ae9c, 0xa3988a, 0xc9c0b0, 0x8f867a, 0xd3c8b4],
  flat: [0xbcb3a4, 0xa79d8f, 0xd2c9b9, 0x8e867c, 0xc6b8a2, 0x9d9a94],
  office: [0xb9b5ac, 0x9c9a94, 0xcac5b8, 0x86888a, 0xc2b79f],
  block: [0xd5cbb5, 0xc2b69d, 0xb1a690, 0xe0d8c6],
  brick: [0x7f3f30, 0x8f4e3a, 0x6b382d, 0xa06248, 0x9a7a5c, 0x74493a],
  tiles: [0x4b4c4e, 0x5a5450, 0x414548, 0x66605a]
};

export const street = {
  lamps: { color: 0x2b302e, mastFrom: 13 },
  housing: 0x1c1f20,
  sign: { background: '#0c6b45', ink: '#ffffff' },
  parking: { from: 8.4, share: 0.6 },
  streetTrees: { share: { chicagoschool: 0.3, brick: 0.4, midrise: 0.65, housing: 0.5, 'glass-towers': 0.35, offices: 0.4, generic: 0.5 }, species: ['locust', 'elm', 'locust', 'plane'] },
  parkTrees: { density: 0.35, species: ['elm', 'locust', 'plane', 'elm', 'conifer'] },
  furniture: [
    { geometry: hydrant(0xb8261f, 0x9aa1a5), share: 0.07, half: 0.25, height: 0.8 },
    { geometry: bin(0x2f3538), share: 0.08, half: 0.3, height: 1 },
    { geometry: newsBoxes, share: 0.05, half: 0.8, height: 1.1, styles: { midrise: 0.01 } },
    { geometry: planter({ tub: 0x5c5f5e, leaf: 0x4a7f3a, flower: 0xe07a2a }), share: 0.08, half: 0.55, height: 1 },
    { geometry: bikeRack, share: 0.05, half: 0.9, height: 0.9 },
    { geometry: cycleDock(0x5fb8e6), share: 0.02, half: 1.1, height: 1.1 },
    { geometry: hotDogCart, share: 0.014, half: 0.9, height: 2.9 },
    { geometry: bench({ wood: 0x6a4a34, metal: 0x23282a }), share: 0.04, half: 0.8, height: 0.9 },
    { geometry: postBox(0x23467e), share: 0.02, half: 0.35, height: 1.3 },
    { geometry: busShelter({ frame: 0x23282a, roof: 0x3a4a52 }), share: 0.025, half: 1.9, height: 2.6 }
  ]
};

// The prairie on one side, Lake Michigan on the other
export const outline = {
  coasts: [[[42.35, -87.82], [42.20, -87.80], [42.08, -87.69], [42.02, -87.665], [41.96, -87.635], [41.925, -87.628], [41.905, -87.6225], [41.8935, -87.612], [41.888, -87.6105], [41.885, -87.6145], [41.874, -87.6165],
    [41.866, -87.6145], [41.855, -87.6095], [41.830, -87.6030], [41.795, -87.5780], [41.765, -87.5600], [41.730, -87.5250], [41.690, -87.5000], [41.650, -87.4000], [41.610, -87.2000], [41.630, -87.0500], [41.45, -87.05], [41.45, -88.15], [42.35, -88.15]]],
  green: 0.4,
  density: 0.9,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [41.9250, -87.6400, 700, 80, 0.45], [41.9420, -87.6420, 700, 75, 0.45], [41.9650, -87.6480, 800, 65, 0.4], [41.9850, -87.6560, 700, 70, 0.4], [41.8450, -87.6200, 700, 60, 0.3], [41.8100, -87.5920, 800, 55, 0.35],
    [41.8780, -87.6700, 700, 35, 0.4], [42.0450, -87.6830, 700, 55, 0.35]
  ],
  house: { height: [6, 12], width: [8, 15], depth: [12, 20] },
  tower: { width: [20, 34], depth: [18, 28], glass: 0.45 },
  tints: [[0.55, 0.36, 0.29], [0.62, 0.45, 0.36], [0.76, 0.72, 0.65], [0.5, 0.42, 0.37], [0.82, 0.79, 0.72], [0.6, 0.57, 0.52]]
};
