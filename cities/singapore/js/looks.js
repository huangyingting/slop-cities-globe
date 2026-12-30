import { kopitiamTables, bench, bin, busShelter, planter, bikeRack } from '../../open-city/furniture.js';

// How Singapore looks: its walls and roofs by kind and neighbourhood, its streets, and the island and straits around it

export const palettes = {
  brickShare: 0.06,
  airConditioners: 0.14,
  pitchedShare: 0.85,
  // Painted plaster: the pastels of the shophouse rows
  shophouse: [0xe9d8b4, 0xdfa98a, 0x9fc3b4, 0xa9c6dc, 0xf0e6d2, 0xe8c46f, 0xd4917f, 0xc7d6a8, 0xf3efe6, 0xc6a9bd, 0x86aeb5, 0xe5b99a],
  house: [0xf0ebe0, 0xe4d7c1, 0xd9d6cc, 0xe8dcc8, 0xcfd6d2],
  flat: [0xeeeae2, 0xe3ddd0, 0xdcd9d3, 0xe8dfcf, 0xd3dcdf, 0xe6d3c4, 0xd9e0d2],
  office: [0xd6d3cb, 0xc6c3ba, 0xe1ddd4, 0xb8b9b6, 0xcfc7b9, 0xddd9cf],
  block: [0xeeebe2, 0xe2dccd, 0xd7cfbd, 0xcbc4b4],
  brick: [0x9d5a45, 0xb0705a, 0x87503f],
  tiles: [0xa5563a, 0x8f4a35, 0x6f6259, 0x7d4838],
  terraceTiles: [0xb0593a, 0xa24e33, 0xbd6a47, 0x964a35]
};

const steel = { wood: 0x7a5a3e, metal: 0x4a5257 };
export const street = {
  lamps: { color: 0x8d9599, mastFrom: 10 },
  housing: 0x1d2124,
  sign: { background: '#0b6b45', ink: '#ffffff' },
  parking: { from: 8.4, share: 0.42 },
  minTreeHeight: 6.5,
  furniture: [
    { geometry: kopitiamTables, share: 0.02, half: 1.4, height: 2.6, styles: { shophouses: 0.09, 'glass-towers': 0 } },
    { geometry: bin(0x2f7d4a), share: 0.09, half: 0.3, height: 1 },
    { geometry: bench(steel), share: 0.08, half: 0.8, height: 0.9 },
    { geometry: planter({ leaf: 0x3f7a35, flower: 0xd65a8f }), share: 0.09, half: 0.55, height: 1, styles: { 'glass-towers': 0.16, shophouses: 0.12 } },
    { geometry: busShelter({ roof: 0x9aa3a8 }), share: 0.025, half: 1.9, height: 2.6 },
    { geometry: bikeRack, share: 0.04, half: 0.9, height: 0.9 }
  ]
};

// Rough coasts by latitude and longitude: the island, Sentosa, Johor over the strait and the Riau islands to the south
export const outline = {
  coasts: [
    [[1.206, 103.625], [1.24, 103.61], [1.29, 103.605], [1.33, 103.64], [1.37, 103.66], [1.41, 103.69], [1.445, 103.715], [1.45, 103.77], [1.47, 103.8],
      [1.465, 103.84], [1.43, 103.87], [1.42, 103.91], [1.395, 103.96], [1.39, 103.99], [1.355, 104.03], [1.32, 104.03], [1.314, 103.99], [1.304, 103.94],
      [1.297, 103.9], [1.293, 103.882], [1.275, 103.87], [1.266, 103.85], [1.262, 103.83], [1.264, 103.81], [1.273, 103.79], [1.29, 103.765], [1.298, 103.74],
      [1.285, 103.7], [1.25, 103.66]],
    [[1.2555, 103.812], [1.2552, 103.835], [1.247, 103.848], [1.239, 103.842], [1.244, 103.822], [1.253, 103.806]],
    [[1.44, 103.6], [1.452, 103.68], [1.462, 103.74], [1.482, 103.8], [1.476, 103.86], [1.445, 103.93], [1.43, 104], [1.44, 104.12], [1.7, 104.12], [1.7, 103.5], [1.42, 103.5]],
    [[1.17, 103.9], [1.185, 103.98], [1.16, 104.1], [1.02, 104.1], [1.04, 103.86], [1.13, 103.85]]
  ],
  hills: [[1.354, 103.776, 150, 1500], [1.275, 103.805, 90, 700], [1.6, 103.75, 260, 6000], [1.08, 103.98, 180, 4000]],
  green: 0.55,
  density: 0.42,
  // Housing estates: [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [1.3343, 103.851, 900, 48, 0.55], [1.3245, 103.8465, 500, 90, 0.6], [1.318, 103.893, 900, 45, 0.6], [1.305, 103.905, 700, 62, 0.55], [1.298, 103.803, 900, 60, 0.55],
    [1.35, 103.848, 1000, 46, 0.5], [1.333, 103.743, 1100, 70, 0.55], [1.319, 103.876, 800, 45, 0.6], [1.361, 103.886, 1200, 42, 0.5], [1.31, 103.79, 700, 58, 0.5],
    [1.302, 103.9, 500, 80, 0.5], [1.325, 103.93, 1200, 44, 0.5], [1.314, 103.765, 900, 46, 0.5], [1.486, 103.765, 1600, 110, 0.35]
  ],
  house: { height: [6, 15], width: [11, 30], depth: [9, 18] },
  tower: { width: [44, 78], depth: [11, 15], glass: 0.12 },
  tints: [[0.9, 0.88, 0.83], [0.86, 0.83, 0.76], [0.82, 0.83, 0.82], [0.89, 0.82, 0.74], [0.8, 0.85, 0.84]]
};
