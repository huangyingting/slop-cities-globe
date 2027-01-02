import { bin, bench, busShelter, planter, curbRailing, marketStall, minibusStop } from '../../open-city/furniture.js';

// How Hong Kong looks: tiled tenements hung with air conditioners and signs, its streets behind steel railings, and the
// hills and islands around the harbour

export const palettes = {
  neon: { styles: ['tenements', 'offices'] },
  brickShare: 0.03,
  airConditioners: 0.3,
  pitchedShare: 0.1,
  // Authentic Hong Kong exterior mosaic/finger tile colours for composite tenements vs high-rise residential estates
  tenement: [0xdad1be, 0xc7d2c7, 0xd8c2b2, 0xbcc8d0, 0xe3dccb, 0xcab9a0, 0xb4c2b5, 0xd5bab0, 0xe0d3af, 0xaab5be, 0xcfc7b8, 0xb7c5c1],
  hkEstate: [0xe8e2d5, 0xddd0bd, 0xcbd5d1, 0xe4cec0, 0xc6cfd6, 0xded9ce, 0xd5c9b8],
  arcade: [0xf2f0e8, 0xece9df],
  house: [0xe6dfd0, 0xd5ccba, 0xc9c5b8],
  flat: [0xe5dccf, 0xd8b9a6, 0xc7d1cd, 0xe9e2d2, 0xd3c2a6, 0xb9c8d2, 0xe0c7b8, 0xcfcac0],
  office: [0xc9c7c0, 0xb5b8b8, 0xd9d4c8, 0xa7a9a8],
  block: [0xd9d2c2, 0xc7bfae, 0xb7b0a2],
  brick: [0x9d5a45, 0x8a4c3b],
  tiles: [0x5b5f5a, 0x7a5a48, 0x4f5a52]
};

export const street = {
  lamps: { color: 0x9aa1a4, mastFrom: 10 },
  housing: 0x1d2124,
  sign: { background: '#f2f2ee', ink: '#15181b' },
  parking: { from: 8.4, share: 0.3 },
  minTreeHeight: 5,
  streetTrees: { share: { 'glass-towers': 0.38, offices: 0.42, housing: 0.48, tenements: 0.19, generic: 0.32 }, species: ['evergreen', 'raintree', 'evergreen'] },
  parkTrees: { density: 0.68, species: ['evergreen', 'raintree', 'evergreen', 'palm'] },
  hillTrees: { density: 0.62, step: 18, species: ['evergreen', 'raintree', 'evergreen'] },
  furniture: [
    { geometry: curbRailing, share: 0.34, half: 0.2, height: 1.05, styles: { housing: 0.18 } },
    { geometry: bin(0xd9682a, 0x3a3f42), share: 0.07, half: 0.3, height: 1 },
    { geometry: minibusStop, share: 0.035, half: 0.2, height: 2.7 },
    { geometry: marketStall, share: 0, half: 1.1, height: 2.4, styles: { tenements: 0.05 } },
    { geometry: planter({ leaf: 0x3f7a35, flower: 0xd65a8f }), share: 0.03, half: 0.55, height: 1, styles: { tenements: 0.01 } },
    { geometry: bench({ wood: 0x7a5a3e }), share: 0.02, half: 0.8, height: 0.9, styles: { tenements: 0 } },
    { geometry: busShelter({ frame: 0x6a7276, roof: 0x3f7a5a }), share: 0.02, half: 1.9, height: 2.6 }
  ]
};

// Rough coasts by latitude and longitude: Hong Kong Island, Kowloon and the New Territories, and Lantau
export const outline = {
  coasts: [
    [[22.2865, 114.112], [22.289, 114.13], [22.288, 114.145], [22.286, 114.157], [22.282, 114.168], [22.284, 114.18], [22.286, 114.19], [22.292, 114.2],
      [22.29, 114.215], [22.278, 114.235], [22.262, 114.25], [22.24, 114.255], [22.215, 114.25], [22.225, 114.215], [22.235, 114.2], [22.215, 114.21],
      [22.208, 114.205], [22.235, 114.178], [22.243, 114.155], [22.25, 114.135], [22.27, 114.118]],
    [[22.34, 114.12], [22.325, 114.135], [22.318, 114.148], [22.305, 114.152], [22.298, 114.16], [22.2935, 114.168], [22.2945, 114.178], [22.303, 114.19],
      [22.31, 114.193], [22.325, 114.2], [22.308, 114.213], [22.298, 114.23], [22.285, 114.24], [22.29, 114.262], [22.32, 114.27], [22.36, 114.28],
      [22.45, 114.28], [22.45, 114], [22.37, 113.98], [22.365, 114.07]],
    [[22.33, 114.03], [22.29, 114.035], [22.25, 113.99], [22.2, 113.88], [22.28, 113.86], [22.3, 113.92]]
  ],
  hills: [
    [22.2655, 114.15, 500, 1000], [22.264, 114.166, 430, 900], [22.26, 114.19, 430, 1100], [22.255, 114.216, 330, 1200], [22.352, 114.187, 490, 1300],
    [22.355, 114.155, 430, 1500], [22.362, 114.22, 580, 1800], [22.41, 114.124, 900, 3200], [22.25, 113.93, 850, 2800], [22.32, 114.255, 320, 1300]
  ],
  green: 0.85,
  density: 0.16,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [22.285, 114.131, 700, 110, 0.55], [22.29, 114.2, 700, 100, 0.6], [22.285, 114.213, 700, 110, 0.55], [22.269, 114.184, 450, 90, 0.4], [22.332, 114.161, 1000, 62, 0.62],
    [22.323, 114.19, 700, 60, 0.6], [22.337, 114.19, 800, 80, 0.5], [22.313, 114.225, 1200, 90, 0.5], [22.37, 114.113, 1200, 130, 0.4], [22.382, 114.19, 1200, 110, 0.4],
    [22.248, 114.156, 700, 100, 0.5], [22.351, 114.128, 900, 110, 0.4]
  ],
  house: { height: [8, 26], width: [12, 26], depth: [10, 18] },
  tower: { width: [20, 32], depth: [16, 24], glass: 0.18 },
  tints: [[0.86, 0.82, 0.75], [0.78, 0.7, 0.62], [0.76, 0.8, 0.8], [0.88, 0.79, 0.72], [0.7, 0.72, 0.72]]
};
