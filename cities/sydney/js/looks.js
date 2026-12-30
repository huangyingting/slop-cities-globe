import { bench, bin, busShelter, planter, bikeRack, postBox, cafeTables, bollards } from '../../open-city/furniture.js';

// How Sydney looks: glass towers over sandstone, painted terraces with iron lace balconies, fig trees, and the drowned
// valley of its harbour

export const palettes = {
  brickShare: 0.3,
  airConditioners: 0.04,
  pitchedShare: 0.72,
  filigree: [0xe9e2d2, 0xd9c9b0, 0xc4cdd0, 0xdcc0b4, 0xb7c2b2, 0xefe9dc, 0x9fb0bb, 0xd8b69a, 0xe6d6b4, 0xb9aeb4, 0xcfd6d2],
  sandstone: [0xcfae7c, 0xc4a06c, 0xd8bb8c, 0xbd9a68, 0xdcc49a],
  house: [0xe6dfd0, 0xd3c6b0, 0xc3c9c8, 0xb98a6c, 0xe2d2b8],
  flat: [0xd8cbb4, 0xb98f72, 0xe5dfd2, 0xa97a5e, 0xcfc8bc, 0xc2a88c],
  office: [0xcdc8bc, 0xb4b2ac, 0xddd6c8, 0xa3a29e, 0xc9b491],
  block: [0xd2b483, 0xc9a873, 0xdcc398, 0xd9d0bf, 0xbfa074],
  brick: [0x9a5338, 0x8a4830, 0xa9634a, 0x7a4230],
  tiles: [0xa4573a, 0x95503a, 0x6a6460, 0xb0654a, 0x5c5a5a]
};

export const street = {
  lamps: { color: 0x3a4044, mastFrom: 13 },
  housing: 0x222628,
  sign: { background: '#f4f4f0', ink: '#1b2a4a' },
  parking: { from: 8.2, share: 0.6 },
  streetTrees: { share: { filigree: 0.5, midrise: 0.5, housing: 0.45, sandstone: 0.3, offices: 0.4, 'glass-towers': 0.4, brick: 0.35, generic: 0.4 }, species: ['plane', 'evergreen', 'plane', 'locust', 'raintree'] },
  parkTrees: { density: 0.42, species: ['raintree', 'evergreen', 'palm', 'evergreen', 'conifer', 'raintree'] },
  furniture: [
    { geometry: bin(0x4a5458), share: 0.07, half: 0.3, height: 1 },
    { geometry: bench({ wood: 0x9a6a42, metal: 0x3f4648 }), share: 0.06, half: 0.8, height: 0.9 },
    { geometry: postBox(0xc4161c), share: 0.02, half: 0.35, height: 1.3 },
    { geometry: planter({ tub: 0xc9ac7c, flower: 0xb06ad0 }), share: 0.04, half: 0.55, height: 1 },
    { geometry: bikeRack, share: 0.03, half: 0.9, height: 0.9 },
    { geometry: bollards(0x2c3032, 0xc9ced0), share: 0.04, half: 0.85, height: 0.95 },
    { geometry: cafeTables, share: 0.02, half: 1.4, height: 0.9, styles: { sandstone: 0.05, filigree: 0.015 } },
    { geometry: busShelter({ frame: 0x4c5458, roof: 0x3a5f86 }), share: 0.015, half: 1.9, height: 2.6 }
  ]
};

// Rough coasts by latitude and longitude: the harbour's two shores out to the Heads, and the ocean's
export const outline = {
  coasts: [
    [[-33.8565, 151.2130], [-33.8600, 151.2115], [-33.8590, 151.2168], [-33.8665, 151.2195], [-33.8590, 151.2235], [-33.8655, 151.2275], [-33.8620, 151.2330], [-33.8730, 151.2380],
      [-33.8660, 151.2440], [-33.8540, 151.2480], [-33.8680, 151.2560], [-33.8650, 151.2680], [-33.8500, 151.2700], [-33.8420, 151.2790], [-33.8330, 151.2810], [-33.8420, 151.2860],
      [-33.8600, 151.2890], [-33.8910, 151.2830], [-33.9200, 151.2640], [-33.9450, 151.2630], [-33.9700, 151.2530], [-33.9900, 151.2300], [-33.9700, 151.2150], [-33.9700, 151.1900],
      [-33.9500, 151.1500], [-33.9800, 151.1200], [-33.9900, 151.0700], [-33.9900, 151.0600], [-33.8250, 151.0600], [-33.8350, 151.0850], [-33.8450, 151.1100], [-33.8420, 151.1400],
      [-33.8560, 151.1500], [-33.8520, 151.1700], [-33.8620, 151.1800], [-33.8590, 151.1880], [-33.8700, 151.1910], [-33.8760, 151.2005], [-33.8640, 151.2003], [-33.8560, 151.2025], [-33.8545, 151.2100]],
    [[-33.8500, 151.2130], [-33.8530, 151.2190], [-33.8440, 151.2230], [-33.8510, 151.2300], [-33.8420, 151.2340], [-33.8530, 151.2420], [-33.8400, 151.2520], [-33.8250, 151.2500],
      [-33.8080, 151.2450], [-33.8200, 151.2640], [-33.8290, 151.2620], [-33.8210, 151.2720], [-33.8010, 151.2830], [-33.8230, 151.3000], [-33.8000, 151.2980], [-33.7700, 151.3020],
      [-33.7500, 151.3000], [-33.7500, 151.0600], [-33.8180, 151.0600], [-33.8300, 151.1000], [-33.8350, 151.1500], [-33.8250, 151.1700], [-33.8450, 151.1750], [-33.8420, 151.1900], [-33.8500, 151.1950], [-33.8440, 151.2030], [-33.8480, 151.2100]]
  ],
  green: 0.55,
  density: 0.8,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [-33.8355, 151.2065, 520, 90, 0.5], [-33.7960, 151.1830, 800, 110, 0.45], [-33.8915, 151.2480, 420, 80, 0.45], [-33.8230, 151.1950, 420, 90, 0.4], [-33.9000, 151.2050, 700, 40, 0.5],
    [-33.8640, 151.0800, 900, 70, 0.4], [-33.8740, 151.2440, 450, 40, 0.5]
  ],
  house: { height: [5, 9], width: [9, 17], depth: [10, 16] },
  tower: { width: [22, 36], depth: [20, 32], glass: 0.55 },
  tints: [[0.82, 0.52, 0.4], [0.9, 0.86, 0.77], [0.74, 0.5, 0.4], [0.86, 0.8, 0.7], [0.7, 0.66, 0.62], [0.92, 0.9, 0.86]]
};
