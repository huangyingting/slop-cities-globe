import { bench, bin, busShelter, bikeRack, hydrant, newsBoxes, postBox, planter, coffeeCart, cafeTables } from '../../open-city/furniture.js';

// How San Francisco looks: row houses in every pastel, white stucco and terracotta downtown, its streets, and the bay
// with its islands and the hills on the other shore

export const palettes = {
  brickShare: 0.3,
  airConditioners: 0.004,
  pitchedShare: 0.12,
  victorian: [0xefe8d8, 0xd9dfda, 0xeadbcd, 0xccd3c2, 0xf3efe6, 0xc3ccd3, 0xe0cbbf, 0xeae0bd, 0xd2cad6, 0xf5f2ea, 0xb9c6bd, 0xe2dacb, 0xaeb9c3, 0xe2c2b3, 0xe3e6e6, 0xf1ebdd, 0xe9e4d8],
  house: [0xe9e2d2, 0xd8cdb9, 0xc9d2cf, 0xe5cdb8, 0xf0ebe0, 0xb8c3c9, 0xdcc6a4],
  flat: [0xe6dfd0, 0xd3cabb, 0xc4beb2, 0xede7da, 0xd8c3ab, 0xbcc4c4],
  office: [0xd6d0c3, 0xc2bcb0, 0xe2dccf, 0xada9a1, 0xcfc3ae],
  block: [0xe3dac5, 0xd2c7b0, 0xc4baa6, 0xe9e2d0, 0xd9c4a6],
  brick: [0x94503b, 0x844836, 0xa8674c, 0x74402f, 0xb07a5e],
  tiles: [0x5b5550, 0x4d4a48, 0x6a6058, 0x8a5a44]
};

export const street = {
  lamps: { color: 0x3a4a44, mastFrom: 14 },
  housing: 0x2b2c2a,
  sign: { background: '#f2f1ea', ink: '#15171a' },
  parking: { from: 8.2, share: 0.76 },
  streetTrees: { share: { victorian: 0.42, midrise: 0.36, offices: 0.32, brick: 0.22, warehouses: 0.2, lowrise: 0.2, 'glass-towers': 0.3, generic: 0.3 }, species: ['plane', 'evergreen', 'locust', 'evergreen', 'plane', 'elm'] },
  parkTrees: { density: 0.42, species: ['conifer', 'evergreen', 'conifer', 'plane', 'evergreen', 'palm'] },
  furniture: [
    { geometry: hydrant(0xeceae2, 0x2f66a8), share: 0.08, half: 0.25, height: 0.8 },
    { geometry: bin(0x3d5a45), share: 0.08, half: 0.3, height: 1 },
    { geometry: bikeRack, share: 0.07, half: 0.9, height: 0.9 },
    { geometry: newsBoxes, share: 0.03, half: 0.8, height: 1.1, styles: { victorian: 0.006 } },
    { geometry: bench(), share: 0.04, half: 0.8, height: 0.9 },
    { geometry: postBox(0x23467e), share: 0.02, half: 0.35, height: 1.3 },
    { geometry: planter({ tub: 0x8d857a, flower: 0xd86a4a }), share: 0.05, half: 0.55, height: 1 },
    { geometry: busShelter({ frame: 0x5a5f62, roof: 0xb5372f }), share: 0.015, half: 1.9, height: 2.6 },
    { geometry: cafeTables, share: 0.012, half: 1.4, height: 0.9, styles: { victorian: 0.02, brick: 0.03 } },
    { geometry: coffeeCart, share: 0.008, half: 0.9, height: 2.8, styles: { victorian: 0 } }
  ]
};

// Rough coasts by latitude and longitude: the peninsula, Marin, the East Bay and the islands between them
export const outline = {
  coasts: [
    [[37.8065, -122.443], [37.8068, -122.4485], [37.805, -122.456], [37.804, -122.464], [37.8078, -122.472], [37.8108, -122.477], [37.804, -122.479], [37.792, -122.483],
      [37.7885, -122.49], [37.788, -122.506], [37.78, -122.514], [37.764, -122.511], [37.735, -122.507], [37.708, -122.502], [37.66, -122.495], [37.595, -122.52], [37.595, -122.35],
      [37.62, -122.36], [37.64, -122.38], [37.665, -122.38], [37.7, -122.39], [37.711, -122.378], [37.728, -122.357], [37.738, -122.374], [37.75, -122.378], [37.765, -122.385],
      [37.77, -122.386], [37.779, -122.387], [37.79, -122.388], [37.796, -122.393], [37.802, -122.4], [37.808, -122.41], [37.8085, -122.42], [37.8065, -122.43]],
    [[37.8255, -122.4787], [37.8262, -122.492], [37.8155, -122.5295], [37.833, -122.54], [37.86, -122.58], [37.9, -122.65], [37.95, -122.7], [37.95, -122.49], [37.9, -122.48],
      [37.873, -122.455], [37.888, -122.472], [37.88, -122.495], [37.858, -122.478], [37.84, -122.474]],
    [[37.872, -122.437], [37.869, -122.42], [37.858, -122.419], [37.851, -122.43], [37.859, -122.444], [37.868, -122.446]],
    [[37.831, -122.376], [37.829, -122.364], [37.818, -122.363], [37.813, -122.358], [37.806, -122.362], [37.809, -122.3715], [37.817, -122.373]],
    [[37.96, -122.39], [37.915, -122.39], [37.905, -122.33], [37.89, -122.315], [37.86, -122.313], [37.835, -122.302], [37.825, -122.31], [37.809, -122.34], [37.798, -122.33],
      [37.788, -122.33], [37.772, -122.3], [37.75, -122.25], [37.72, -122.22], [37.66, -122.16], [37.6, -122.14], [37.6, -121.95], [37.96, -121.95]]
  ],
  green: 0.46,
  density: 0.86,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [37.8045, -122.271, 800, 85, 0.45], [37.8695, -122.268, 700, 26, 0.6], [37.8395, -122.292, 500, 60, 0.4], [37.764, -122.3905, 700, 34, 0.55], [37.7625, -122.4575, 420, 34, 0.4], [37.825, -122.371, 500, 16, 0.4]
  ],
  house: { height: [6, 11], width: [9, 24], depth: [12, 20] },
  tower: { width: [20, 36], depth: [20, 32], glass: 0.45 },
  tints: [[0.93, 0.89, 0.8], [0.84, 0.86, 0.85], [0.91, 0.8, 0.71], [0.78, 0.82, 0.75], [0.95, 0.93, 0.89], [0.75, 0.79, 0.84], [0.88, 0.84, 0.68]]
};
