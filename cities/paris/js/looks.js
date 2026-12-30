import { bench, bin, busShelter, bollards, cycleDock, morrisColumn, wallaceFountain, kiosk, cafeTables, metroEntrance } from '../../open-city/furniture.js';

// How Paris looks: cream stone under zinc, its streets and their green ironwork, and the city beyond the boulevards

export const palettes = {
  brickShare: 0.04,
  airConditioners: 0.004,
  pitchedShare: 0.8,
  haussmann: [0xe3d7bd, 0xdacdb1, 0xe8dec8, 0xd3c4a6, 0xded3bb, 0xe6dac0],
  oldtown: [0xe4dac4, 0xd6c9ad, 0xe9e2d2, 0xcdbd9f, 0xdccfb8, 0xe0d2b4],
  house: [0xe3d8c0, 0xd6c8ab],
  flat: [0xdfd6c4, 0xcfc6b4, 0xe6dfcf, 0xc7bba4],
  office: [0xd9d2c2, 0xc8c2b4, 0xe0d9ca],
  block: [0xdfd3b8, 0xd4c7aa, 0xe5dbc5],
  brick: [0xa9654c, 0xb47a5a],
  tiles: [0x6a747c, 0x7b858c, 0x59636b]
};

export const street = {
  lamps: { color: 0x26352e, mastFrom: 15 },
  housing: 0x1c2620,
  sign: { background: '#1c3f8f', ink: '#ffffff' },
  parking: { from: 8.4, share: 0.55 },
  streetTrees: { share: { haussmann: 0.2, oldtown: 0.08, generic: 0.2 }, species: ['plane', 'elm', 'plane', 'locust'] },
  parkTrees: { density: 0.55, species: ['elm', 'plane', 'elm', 'locust'] },
  furniture: [
    { geometry: morrisColumn, share: 0.022, half: 0.8, height: 3.6 },
    { geometry: wallaceFountain, share: 0.014, half: 0.55, height: 2.7 },
    { geometry: kiosk, share: 0.012, half: 1.4, height: 2.8, styles: { oldtown: 0.004 } },
    { geometry: metroEntrance, share: 0.009, half: 1.2, height: 3.6 },
    { geometry: cafeTables, share: 0.085, half: 1.4, height: 0.9, styles: { oldtown: 0.12 } },
    { geometry: bollards(0x2a2d2f, 0x2a2d2f), share: 0.14, half: 0.9, height: 1 },
    { geometry: bench({ wood: 0x2f5a3f, metal: 0x24382c }), share: 0.07, half: 0.8, height: 0.9 },
    { geometry: bin(0x5c6f63, 0x39463f), share: 0.06, half: 0.3, height: 1 },
    { geometry: cycleDock(0x6cb545), share: 0.022, half: 1, height: 1.1 },
    { geometry: busShelter({ frame: 0x3a4247, roof: 0x515a60 }), share: 0.016, half: 1.9, height: 2.6 }
  ]
};

export const outline = {
  coasts: [[[49.06, 2.02], [49.06, 2.68], [48.66, 2.68], [48.66, 2.02]]],
  // (each reach lies on one side of the city: see buildSurroundings)
  rivers: [
    { width: 150, path: [[48.8512, 2.3546], [48.848, 2.365], [48.839, 2.375], [48.827, 2.389], [48.818, 2.406], [48.805, 2.415], [48.79, 2.413]] },
    { width: 150, path: [[48.8545, 2.2866], [48.8506, 2.2824]] },
    { width: 150, path: [[48.8494, 2.2812], [48.846, 2.276], [48.839, 2.267], [48.832, 2.255], [48.824, 2.23], [48.835, 2.222], [48.8494, 2.223]] },
    { width: 170, path: [[48.8506, 2.2231], [48.865, 2.227], [48.8748, 2.238]] },
    { width: 170, path: [[48.8764, 2.24], [48.9, 2.268], [48.923, 2.3], [48.93, 2.325], [48.922, 2.336]] }
  ],
  hills: [[48.8867, 2.3431, 62, 480], [48.875, 2.392, 62, 900], [48.873, 2.214, 110, 800], [48.79, 2.2, 90, 2600]],
  green: 0.32,
  density: 0.66,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [[48.892, 2.238, 650, 150, 0.5], [48.8421, 2.322, 70, 260, 1], [48.8475, 2.2835, 240, 88, 0.6], [48.8295, 2.376, 500, 75, 0.45], [48.8265, 2.358, 500, 85, 0.35]],
  house: { height: [14, 21], width: [12, 30], depth: [11, 15] },
  tower: { width: [22, 40], depth: [18, 30], glass: 0.5 },
  tints: [[0.86, 0.8, 0.68], [0.82, 0.76, 0.64], [0.89, 0.84, 0.74], [0.78, 0.72, 0.6], [0.7, 0.68, 0.64]]
};
