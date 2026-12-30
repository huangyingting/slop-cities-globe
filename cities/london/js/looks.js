import { bench, bin, busShelter, bikeRack, phoneBox, pillarBox, belishaBeacon, bollards, cycleDock, undergroundSign, planter } from '../../open-city/furniture.js';

// How London looks: stock brick, white stucco and Portland stone, its streets with their red boxes, and the suburbs along
// the Thames

export const palettes = {
  brickShare: 0.52,
  airConditioners: 0.01,
  pitchedShare: 0.7,
  georgian: [0xeae5d8, 0xddd6c5, 0xf0ece2, 0xcfc7b4, 0xe2d9c6],
  house: [0xe8e2d4, 0xcdbfa6, 0xa88a6c, 0xd8cdb8],
  flat: [0xb59a7c, 0xa98a70, 0xcfc4b0, 0xbfb5a4, 0x9c7a62],
  office: [0xd6d1c4, 0xc3bfb4, 0xb8b2a6, 0xddd8cb],
  block: [0xdedacd, 0xd2ccbc, 0xe4e0d4, 0xc6bfae],
  brick: [0x9c7a55, 0x8f6a4a, 0xa5835c, 0x8a4f3c, 0x7d5a42, 0xb08d63],
  tiles: [0x4a4f55, 0x565b60, 0x6b4a3c, 0x40454a]
};

export const street = {
  lamps: { color: 0x17191b, mastFrom: 14 },
  housing: 0x141618,
  sign: { background: '#f4f4f0', ink: '#15181b' },
  parking: { from: 8.4, share: 0.36 },
  streetTrees: { share: { terraces: 0.16, stone: 0.2, offices: 0.24, brick: 0.22, generic: 0.24, 'glass-towers': 0.12 }, species: ['plane', 'plane', 'elm', 'locust'] },
  parkTrees: { density: 0.55, species: ['plane', 'elm', 'plane', 'locust'] },
  furniture: [
    { geometry: phoneBox, share: 0.035, half: 0.5, height: 2.5, styles: { stone: 0.055, terraces: 0.05 } },
    { geometry: pillarBox, share: 0.03, half: 0.28, height: 1.5 },
    { geometry: belishaBeacon, share: 0.03, half: 0.12, height: 2.8 },
    { geometry: bollards(), share: 0.12, half: 0.9, height: 1 },
    { geometry: bin(0x1b1e20), share: 0.07, half: 0.3, height: 1 },
    { geometry: bench({ wood: 0x6e5238 }), share: 0.05, half: 0.8, height: 0.9 },
    { geometry: cycleDock(0xc0262d), share: 0.025, half: 1, height: 1.1 },
    { geometry: undergroundSign, share: 0.008, half: 0.15, height: 3.6 },
    { geometry: busShelter({ frame: 0x23272a, roof: 0x8f1f24 }), share: 0.02, half: 1.9, height: 2.6 },
    { geometry: bikeRack, share: 0.03, half: 0.9, height: 0.9 },
    { geometry: planter({ flower: 0xc94f6d }), share: 0.02, half: 0.55, height: 1 }
  ]
};

export const outline = {
  coasts: [[[51.72, -0.55], [51.72, 0.35], [51.3, 0.35], [51.3, -0.55]]],
  rivers: [
    { width: 270, path: [[51.5047, -0.0692], [51.504, -0.056], [51.5075, -0.048], [51.511, -0.037], [51.506, -0.029], [51.495, -0.0285], [51.4855, -0.02], [51.484, -0.008],
      [51.492, -0.001], [51.504, 0.004], [51.505, 0.011], [51.496, 0.025], [51.495, 0.05], [51.502, 0.075], [51.508, 0.12]] },
    { width: 220, path: [[51.4976, -0.1234], [51.49, -0.124], [51.4855, -0.129], [51.484, -0.145], [51.483, -0.162], [51.479, -0.176], [51.468, -0.19], [51.464, -0.205],
      [51.47, -0.223], [51.487, -0.229], [51.482, -0.25], [51.47, -0.262]] }
  ],
  hills: [[51.56, -0.165, 110, 1600], [51.42, -0.075, 95, 1900], [51.5, 0.07, 60, 1500]],
  green: 0.55,
  density: 0.6,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [51.5045, -0.0195, 520, 190, 0.5], [51.4945, -0.099, 300, 110, 0.35], [51.483, -0.133, 450, 130, 0.4], [51.518, -0.176, 350, 62, 0.5], [51.527, -0.134, 420, 62, 0.5],
    [51.543, -0.005, 600, 90, 0.35], [51.525, -0.083, 420, 85, 0.5], [51.5, -0.16, 400, 40, 0.4]
  ],
  house: { height: [8, 15], width: [9, 28], depth: [9, 14] },
  tower: { width: [22, 40], depth: [20, 34], glass: 0.65 },
  tints: [[0.68, 0.56, 0.44], [0.62, 0.48, 0.38], [0.84, 0.8, 0.72], [0.55, 0.42, 0.34], [0.74, 0.68, 0.58], [0.5, 0.5, 0.5]]
};
