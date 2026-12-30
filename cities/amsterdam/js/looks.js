import { bench, bin, bollards, cafeTables, planter, cycleDock, dutchBikes } from '../../open-city/furniture.js';

// How Amsterdam looks: narrow houses of dark brick with white windows and gables, elms and bicycles along the canals, and
// flat green polders around

export const palettes = {
  brickShare: 0.86,
  airConditioners: 0,
  pitchedShare: 0.8,
  brick: [0x6b3a2c, 0x5a3026, 0x7c4632, 0x4a2a24, 0x83523c, 0x3d2824, 0x94604a, 0x6f4a3a],
  canalhouse: [0xe6e0d2, 0xcfc6b2, 0x8f9a94, 0xd9d3c4, 0x3c4440],
  schoolbrick: [0x7a4634, 0x8a5440, 0x693c2e],
  house: [0xd9d2c4, 0xb8a894, 0xe6e1d6],
  flat: [0x8f6a54, 0xb4a490, 0x7a5a48, 0xcfc9be],
  office: [0xc4beb2, 0xa8a49c, 0x8f6f5c, 0xd6d1c6],
  block: [0xd0c4aa, 0xb7a88c, 0xc2b59c],
  tiles: [0x8a4030, 0x7a3a2e, 0x4a4a4c, 0x964a36]
};

export const street = {
  lamps: { color: 0x1f3a30, mastFrom: 13 },
  housing: 0x1b2022,
  sign: { background: '#1d3f9a', ink: '#ffffff' },
  parking: { from: 5.4, share: 0.34 },
  minTreeHeight: 6,
  streetTrees: { share: { canal: 0.32, amsterdamschool: 0.5, offices: 0.3, generic: 0.4 }, species: ['elm', 'elm', 'locust', 'elm', 'plane'] },
  parkTrees: { density: 0.5, species: ['elm', 'plane', 'elm', 'locust', 'conifer'] },
  furniture: [
    { geometry: dutchBikes, share: 0.3, half: 1.1, height: 1.1, styles: { canal: 0.42, offices: 0.2 } },
    { geometry: bollards(0x6e1c1a, 0xe9e6dc), share: 0.16, half: 0.85, height: 0.95 }, // the red iron posts with three crosses
    { geometry: planter({ tub: 0x6f4a38, leaf: 0x466b38, flower: 0xe0526a }), share: 0.07, half: 0.55, height: 1 },
    { geometry: bench({ wood: 0x5c4634, metal: 0x24302a }), share: 0.05, half: 0.8, height: 0.9 },
    { geometry: bin(0x3a4a44), share: 0.03, half: 0.3, height: 1 },
    { geometry: cafeTables, share: 0.03, half: 1.4, height: 0.9, styles: { canal: 0.045 } },
    { geometry: cycleDock(0x2a4a8a), share: 0.03, half: 1, height: 1.1 }
  ]
};

// The flat country round the city, the water of the IJ and the IJmeer
export const outline = {
  coasts: [
    [[52.26, 4.72], [52.383, 4.72], [52.392, 4.80], [52.393, 4.86], [52.385, 4.885], [52.3805, 4.905], [52.3775, 4.925], [52.376, 4.955], [52.365, 4.985], [52.350, 5.01], [52.332, 5.05], [52.26, 5.09]],
    [[52.48, 4.72], [52.398, 4.72], [52.400, 4.80], [52.399, 4.86], [52.390, 4.89], [52.3855, 4.905], [52.3835, 4.925], [52.386, 4.955], [52.392, 4.985], [52.410, 5.01], [52.440, 5.03], [52.48, 5.07]]
  ],
  green: 0.62,
  density: 0.62,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [52.3390, 4.8730, 750, 95, 0.45], [52.3440, 4.9180, 450, 90, 0.4], [52.3860, 4.8730, 420, 40, 0.5], [52.3850, 4.9020, 300, 60, 0.4], [52.3120, 4.9450, 900, 60, 0.4], [52.3880, 4.8350, 600, 60, 0.35]
  ],
  house: { height: [8, 14], width: [12, 30], depth: [9, 13] },
  tower: { width: [22, 36], depth: [20, 30], glass: 0.55 },
  tints: [[0.55, 0.36, 0.29], [0.62, 0.43, 0.34], [0.48, 0.32, 0.27], [0.76, 0.71, 0.64], [0.68, 0.5, 0.4]]
};
