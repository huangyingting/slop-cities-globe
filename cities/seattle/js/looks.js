import { coffeeCart, bench, bin, busShelter, bikeRack, hydrant, newsBoxes, postBox, planter } from '../../open-city/furniture.js';

// How Seattle looks: brick, terracotta and painted clapboard under dark shingles, its streets, and Puget Sound, the
// lakes, hills and mountains around it

export const palettes = {
  brickShare: 0.62,
  airConditioners: 0.025,
  pitchedShare: 0.8,
  house: [0x9fb0ad, 0xc9c2a9, 0x647b82, 0xdedacb, 0x7f8f78, 0x8a6f5b, 0x586a78, 0xb7a58a, 0xe6e2d6, 0x6f5a55],
  flat: [0xb9b2a4, 0x8d8a84, 0xcfc9bb, 0x6d7478, 0xa88f78, 0x9aa39f, 0x77645a, 0xd8d3c6],
  office: [0xb7b3aa, 0xa39f97, 0xc9c4b8, 0x8f9294, 0xbdb3a2],
  block: [0xd8cfb8, 0xc7bda6, 0xb9b2a2, 0xe0dac8],
  brick: [0x8a4b38, 0x7a4233, 0x9b5f45, 0x6b3b30, 0xa5725a, 0x8f5a45],
  tiles: [0x4a4a4a, 0x5a5048, 0x3f4346, 0x625a52, 0x4d4640]
};

export const street = {
  lamps: { color: 0x2c3a36, mastFrom: 13 },
  housing: 0x2a2d2b,
  sign: { background: '#0e6a48', ink: '#ffffff' },
  parking: { from: 8.4, share: 0.68 },
  streetTrees: { share: { houses: 0.72, midrise: 0.6, housing: 0.5, generic: 0.5, offices: 0.4, brick: 0.3, warehouses: 0.12, 'glass-towers': 0.25 }, species: ['plane', 'locust', 'elm', 'plane', 'conifer', 'elm', 'locust'] },
  parkTrees: { density: 0.45, species: ['conifer', 'conifer', 'elm', 'plane', 'conifer', 'locust'] },
  furniture: [
    { geometry: coffeeCart, share: 0.018, half: 0.9, height: 2.8, styles: { houses: 0 } },
    { geometry: hydrant(0xd9b23c, 0x3a5f86), share: 0.07, half: 0.25, height: 0.8 },
    { geometry: bin(0x3a5a4a), share: 0.08, half: 0.3, height: 1 },
    { geometry: bikeRack, share: 0.07, half: 0.9, height: 0.9 },
    { geometry: bench(), share: 0.05, half: 0.8, height: 0.9 },
    { geometry: newsBoxes, share: 0.02, half: 0.8, height: 1.1, styles: { houses: 0 } },
    { geometry: postBox(0x23467e), share: 0.02, half: 0.35, height: 1.3 },
    { geometry: busShelter({ frame: 0x2e4a52, roof: 0x3c5c66 }), share: 0.02, half: 1.9, height: 2.6 },
    { geometry: planter({ tub: 0x7f5a45, flower: 0x8a6fb5 }), share: 0.03, half: 0.55, height: 1, styles: { brick: 0.09, houses: 0 } }
  ]
};

// Rough coasts by latitude and longitude: the city between Puget Sound and Lake Washington, Mercer Island, the Eastside,
// and Bainbridge Island and the Kitsap Peninsula across the sound
export const outline = {
  coasts: [
    [[47.85, -122.36], [47.78, -122.392], [47.72, -122.377], [47.692, -122.404], [47.672, -122.411], [47.661, -122.434], [47.643, -122.419], [47.632, -122.39],
      [47.628, -122.376], [47.618, -122.359], [47.608, -122.344], [47.6, -122.338], [47.588, -122.341], [47.584, -122.352], [47.571, -122.361], [47.583, -122.386],
      [47.5945, -122.387], [47.583, -122.41], [47.576, -122.42], [47.55, -122.4], [47.52, -122.396], [47.5, -122.39], [47.42, -122.35], [47.36, -122.32],
      [47.3, -122.36], [47.25, -122.1], [47.48, -122.1], [47.495, -122.215], [47.51, -122.252], [47.55, -122.256], [47.58, -122.286], [47.6, -122.285],
      [47.64, -122.278], [47.66, -122.264], [47.7, -122.26], [47.75, -122.28], [47.85, -122.25]],
    [[47.76, -122.265], [47.7, -122.212], [47.65, -122.212], [47.62, -122.232], [47.58, -122.196], [47.54, -122.196], [47.5, -122.195], [47.48, -122.09], [47.48, -121.75], [47.85, -121.75], [47.85, -122.24]],
    [[47.594, -122.232], [47.58, -122.212], [47.54, -122.216], [47.531, -122.232], [47.56, -122.248], [47.589, -122.25]],
    [[47.73, -122.53], [47.66, -122.5], [47.62, -122.5], [47.58, -122.51], [47.57, -122.55], [47.5, -122.5], [47.4, -122.53], [47.35, -122.9], [47.85, -122.9], [47.85, -122.55]]
  ],
  lakes: [
    [[47.6353, -122.3425], [47.6353, -122.3305], [47.641, -122.3265], [47.6478, -122.3255], [47.6483, -122.334], [47.643, -122.341]],
    [[47.6715, -122.344], [47.683, -122.343], [47.684, -122.334], [47.677, -122.327], [47.672, -122.334]]
  ],
  hills: [
    [47.641, -122.359, 105, 850], [47.644, -122.399, 85, 900], [47.563, -122.386, 105, 1700], [47.565, -122.306, 85, 1300], [47.632, -122.302, 80, 700],
    [47.69, -122.36, 95, 2600], [47.69, -122.3, 80, 2400], [47.6, -122.13, 160, 3200], [47.64, -122.53, 90, 2500], [47.56, -122.64, 420, 4200], [47.53, -122.09, 480, 3000]
  ],
  green: 0.72,
  density: 0.5,
  // [latitude, longitude, radius (m), height (m), share built]
  clusters: [
    [47.6613, -122.3135, 550, 62, 0.5], [47.6165, -122.1995, 750, 120, 0.42], [47.668, -122.378, 500, 22, 0.6], [47.5605, -122.3865, 300, 24, 0.6], [47.6085, -122.302, 700, 26, 0.55],
    [47.708, -122.327, 500, 60, 0.4], [47.5795, -122.3, 600, 24, 0.5]
  ],
  house: { height: [5, 10], width: [8, 15], depth: [8, 13] },
  tower: { width: [22, 38], depth: [20, 32], glass: 0.7 },
  tints: [[0.72, 0.74, 0.7], [0.8, 0.77, 0.68], [0.52, 0.56, 0.58], [0.62, 0.46, 0.38], [0.85, 0.83, 0.78], [0.55, 0.52, 0.46]],
  // Seen over the city on clear days, on their own bearings but nearer, and smaller by as much
  mountains: [
    { // Mount Rainier, 4,392 m, 95 km to the south-south-east
      ridge: [[46.86, -121.98, 500], [46.862, -121.88, 2300], [46.858, -121.8, 3900], [46.8523, -121.7603, 4392], [46.856, -121.72, 4050], [46.862, -121.62, 2100], [46.87, -121.5, 500]],
      distance: 21000, scale: 0.24, depth: 2300, snowFrom: 430, rock: 0x5d6670, smooth: true
    },
    { // The Olympics, west over the sound
      ridge: [[48.05, -123.0, 500], [47.95, -123.15, 1700], [47.86, -123.13, 2100], [47.8, -123.33, 1950], [47.74, -123.2, 2300], [47.68, -123.3, 1900], [47.6, -123.14, 1850], [47.52, -123.3, 1500], [47.42, -123.2, 900], [47.3, -123.1, 300]],
      distance: 19000, scale: 0.3, depth: 1700, snowFrom: 400, rock: 0x4d5b66
    },
    { // The Cascades, east behind the lakes
      ridge: [[48.1, -121.6, 500], [47.95, -121.4, 1700], [47.8, -121.45, 1500], [47.65, -121.3, 1900], [47.5, -121.45, 1600], [47.38, -121.4, 1500], [47.2, -121.5, 1300], [47.05, -121.6, 500]],
      distance: 20000, scale: 0.26, depth: 1700, snowFrom: 330, rock: 0x4b5a5c
    }
  ]
};
