import { bench, bin, busShelter, planter, bikeRack, orelhao, coconutKiosk, bollards } from '../../open-city/furniture.js';

// How Rio looks: flats with balconies shoulder to shoulder behind the beaches, houses of bare brick and bright paint up the
// hillsides, and granite domes in the middle of it all

export const palettes = {
  brickShare: 0.04,
  airConditioners: 0.3,
  pitchedShare: 0.6,
  carioca: [0xe9e2d3, 0xdccdb4, 0xd4c4b0, 0xe6d3bd, 0xc9c6bb, 0xf0eadd, 0xcfb79a, 0xbfc7c4, 0xe0c9b4, 0xb9a690],
  favela: [0xc0704a, 0xb8643f, 0xc97f58, 0xe3c14f, 0x4f9ab8, 0xd8604c, 0x7fae6a, 0xe8dcc4, 0xb56a86, 0xc0704a, 0xd99a4a, 0x8fb8b0],
  house: [0xe9ddc6, 0xd9c3a0, 0xe2cfb8, 0xc9d0cb, 0xe6c79f],
  flat: [0xeae2d4, 0xd8c8b2, 0xcfcac0, 0xe3d2bd, 0xc4b39c, 0xdfe0da],
  office: [0xcbc7bd, 0xb4b1a8, 0xdcd6c9, 0xa8a69f],
  block: [0xe4dac4, 0xd3c6ab, 0xefe7d6],
  brick: [0xb8643f, 0xa85a3a],
  tiles: [0xb0603c, 0xa2543a, 0xbf7048, 0x94503a]
};

export const street = {
  lamps: { color: 0x4a5054, mastFrom: 12 },
  housing: 0x24282a,
  sign: { background: '#1f4f9c', ink: '#ffffff' },
  parking: { from: 8, share: 0.6 },
  streetTrees: { share: { carioca: 0.55, houses: 0.6, favela: 0.05, generic: 0.4 }, species: ['raintree', 'evergreen', 'raintree', 'palm'] },
  hillTrees: { density: 0.72, species: ['evergreen', 'raintree', 'evergreen', 'weeping', 'palm'] },
  parkTrees: { density: 0.6, species: ['evergreen', 'raintree', 'palm', 'evergreen', 'weeping', 'raintree'] },
  furniture: [
    { geometry: orelhao, share: 0.035, half: 0.55, height: 2.3 },
    { geometry: coconutKiosk, share: 0.02, half: 1.1, height: 2.6, styles: { favela: 0 } },
    { geometry: bin(0xe8731f, 0xe8731f), share: 0.07, half: 0.3, height: 1 },
    { geometry: bench({ wood: 0x8a6a4a, metal: 0x3d4447 }), share: 0.04, half: 0.8, height: 0.9 },
    { geometry: bikeRack, share: 0.03, half: 0.9, height: 0.9 },
    { geometry: planter({ tub: 0xa9a498, leaf: 0x3f8a35, flower: 0xe0447a }), share: 0.06, half: 0.55, height: 1 },
    { geometry: bollards(0x8a8d8a, 0xc9ccc9), share: 0.05, half: 0.85, height: 0.95 },
    { geometry: busShelter({ frame: 0x5a6266, roof: 0x2f7a5a }), share: 0.014, half: 1.9, height: 2.6 }
  ]
};

// Rough coasts by latitude and longitude: the city between the ocean and Guanabara Bay, and Niterói across it
export const outline = {
  coasts: [
    [[-22.9900, -43.2300], [-22.9870, -43.2050], [-22.9885, -43.1950], [-22.9870, -43.1890], [-22.9760, -43.1880], [-22.9670, -43.1790], [-22.9640, -43.1700], [-22.9620, -43.1640], [-22.9560, -43.1640], [-22.9540, -43.1560],
      [-22.9480, -43.1530], [-22.9450, -43.1560], [-22.9470, -43.1650], [-22.9510, -43.1700], [-22.9500, -43.1790], [-22.9420, -43.1800], [-22.9350, -43.1720], [-22.9200, -43.1720], [-22.9100, -43.1640], [-22.9000, -43.1720],
      [-22.8900, -43.2000], [-22.8700, -43.2200], [-22.8300, -43.2500], [-22.7800, -43.2600], [-22.7200, -43.2000], [-22.6000, -43.1500], [-22.5500, -43.8000], [-23.0200, -43.8000], [-23.0150, -43.5000], [-23.0120, -43.3300], [-23.0100, -43.2900], [-22.9980, -43.2500]],
    [[-22.8800, -43.1250], [-22.9000, -43.1330], [-22.9080, -43.1150], [-22.9350, -43.1200], [-22.9420, -43.1080], [-22.9560, -43.0800], [-22.9700, -43.0200], [-22.9700, -42.8500], [-22.7000, -42.8500], [-22.7000, -43.0500], [-22.8000, -43.1000]]
  ],
  hillside: true,
  green: 0.9,
  density: 0.5,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [-22.9070, -43.1760, 700, 95, 0.55], [-22.9330, -43.1780, 600, 45, 0.6], [-22.9250, -43.2300, 900, 45, 0.55], [-22.9850, -43.2230, 500, 45, 0.6], [-22.9050, -43.1120, 800, 60, 0.5], [-22.9110, -43.2050, 700, 40, 0.5], [-23.0000, -43.3500, 1500, 60, 0.35]
  ],
  house: { height: [6, 14], width: [8, 15], depth: [8, 14] },
  tower: { width: [18, 30], depth: [16, 24], glass: 0.25 },
  tints: [[0.9, 0.86, 0.78], [0.82, 0.62, 0.48], [0.88, 0.79, 0.66], [0.78, 0.76, 0.72], [0.92, 0.9, 0.86], [0.76, 0.54, 0.42]]
};
