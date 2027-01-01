import { bench, bin, busShelter, planter, bollards, cafeTables, simitCart, marketStall } from '../../open-city/furniture.js';

// How Istanbul looks: wooden houses in faded colours below the mosques, tall narrow flats up the hills of Beyoğlu, red tiles over
// all of it, and water on three sides

export const palettes = {
  brickShare: 0.06,
  airConditioners: 0.18,
  pitchedShare: 0.88,
  ottoman: [0xb8543f, 0xd9b45a, 0x6f8f9c, 0xe3d6bc, 0x8a6a4c, 0xc98a6a, 0x9fae92, 0xd9c7a8, 0x7f5a44, 0xc0a58e],
  beyoglu: [0xd8c9ad, 0xc9b190, 0xe3d8c4, 0xcf9f7c, 0xbfae98, 0xd9b9a0, 0xb9b3a6, 0xe0c998, 0xc58f7a, 0xcdc4b4, 0xa9b0a8],
  house: [0xe0d3bd, 0xc9a98c, 0xd9c0a0, 0xbfb29f, 0xd4a48a],
  flat: [0xe0d2bb, 0xcdb79c, 0xe7dccb, 0xc9a78e, 0xd6cbb8, 0xbdb4a6],
  office: [0xc9c0b0, 0xb5afa3, 0xd8cfbd, 0xa9a49b],
  block: [0xcfc2a8, 0xbfb196, 0xd9cdb4, 0xb0a48c],
  brick: [0xa0593f, 0x8f4e38, 0xb06a4c],
  tiles: [0xb0563a, 0xa34e34, 0xbd6442, 0x96472f, 0xa85c40]
};

export const street = {
  lamps: { color: 0x2d3130, mastFrom: 12 },
  housing: 0x202324,
  sign: { background: '#1f4f9c', ink: '#ffffff' },
  parking: { from: 7.4, share: 0.55 },
  streetTrees: { share: { ottoman: 0.3, beyoglu: 0.24, offices: 0.46, generic: 0.38 }, species: ['plane', 'plane', 'locust', 'evergreen'] },
  parkTrees: { density: 0.5, species: ['plane', 'conifer', 'plane', 'locust', 'conifer'] },
  furniture: [
    { geometry: simitCart, share: 0.03, half: 0.9, height: 2.3 },
    { geometry: cafeTables, share: 0.04, half: 1.4, height: 0.9, styles: { beyoglu: 0.07 } },
    { geometry: marketStall, share: 0.01, half: 1.1, height: 2.4, styles: { ottoman: 0.04 } },
    { geometry: bollards(0x3a3d3e, 0xc9a24a), share: 0.08, half: 0.85, height: 0.95 },
    { geometry: planter({ tub: 0xb0613f, leaf: 0x4a7a3a, flower: 0xd8324a }), share: 0.06, half: 0.55, height: 1 },
    { geometry: bin(0x3f5a6a), share: 0.05, half: 0.3, height: 1 },
    { geometry: bench({ wood: 0x7a5a3a, metal: 0x2d3130 }), share: 0.03, half: 0.8, height: 0.9 },
    { geometry: busShelter({ frame: 0x4a4f52, roof: 0xb3262a }), share: 0.012, half: 1.9, height: 2.6 }
  ]
};

// Rough coasts by latitude and longitude: the peninsula between the Marmara and the Golden Horn, Beyoğlu and the shore up the
// Bosphorus, and Asia
export const outline = {
  coasts: [
    [[41.0165, 28.9845], [41.0170, 28.9760], [41.0200, 28.9660], [41.0270, 28.9560], [41.0340, 28.9480], [41.0400, 28.9430], [41.0480, 28.9350], [41.0600, 28.9400], [41.0700, 28.9450], [41.1200, 28.9200], [41.3500, 28.9000], [41.3500, 28.4500], [40.9700, 28.4500],
      [40.9600, 28.7000], [40.9580, 28.8300], [40.9750, 28.8800], [40.9850, 28.9150], [40.9950, 28.9300], [41.0010, 28.9500], [41.0010, 28.9750], [41.0050, 28.9850]],
    [[41.0225, 28.9740], [41.0245, 28.9800], [41.0290, 28.9870], [41.0350, 28.9940], [41.0400, 29.0040], [41.0470, 29.0230], [41.0580, 29.0350], [41.0750, 29.0440], [41.0850, 29.0560], [41.1080, 29.0560], [41.1400, 29.0600], [41.1700, 29.0600], [41.2300, 29.1100], [41.3500, 29.1000],
      [41.3500, 28.9100], [41.1200, 28.9300], [41.0700, 28.9560], [41.0580, 28.9500], [41.0480, 28.9450], [41.0400, 28.9520], [41.0310, 28.9610], [41.0250, 28.9680]],
    [[41.0060, 29.0100], [41.0220, 29.0080], [41.0270, 29.0130], [41.0370, 29.0270], [41.0430, 29.0400], [41.0540, 29.0520], [41.0680, 29.0600], [41.0850, 29.0680], [41.1100, 29.0800], [41.1500, 29.0850], [41.2100, 29.1400], [41.3500, 29.1500], [41.3500, 29.6000], [40.8300, 29.6000],
      [40.8300, 29.3000], [40.8900, 29.2000], [40.9500, 29.0900], [40.9700, 29.0500], [40.9780, 29.0250], [40.9950, 29.0180]]
  ],
  green: 0.45,
  density: 0.9,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [41.0780, 29.0110, 900, 150, 0.4], [41.0680, 28.9900, 900, 70, 0.45], [41.1080, 29.0200, 800, 140, 0.35], [41.0500, 28.9850, 700, 35, 0.6], [41.0250, 29.0300, 900, 30, 0.6], [40.9900, 29.0350, 900, 35, 0.6], [41.0200, 28.9200, 1100, 28, 0.6], [40.9950, 29.1000, 900, 110, 0.35]
  ],
  house: { height: [10, 20], width: [9, 16], depth: [9, 15] },
  tower: { width: [22, 34], depth: [18, 28], glass: 0.55 },
  tints: [[0.86, 0.79, 0.68], [0.8, 0.68, 0.56], [0.9, 0.85, 0.77], [0.76, 0.58, 0.48], [0.72, 0.7, 0.65], [0.86, 0.73, 0.6]]
};
