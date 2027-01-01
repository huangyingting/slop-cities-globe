import { bench, bin, busShelter, planter, bikeRack, bollards } from './furniture.js';

export function fleet({ title, emblem, paint, stripe, plates, bg = '#f7f7ef', ink = '#161d25', buses, routes }) {
  return {
    labels: { car: 'Taxi' }, pickups: false, boroTaxis: false,
    taxi: { body: 'sedan', roofBox: '#fff8d0', ink: '#162239', box: { width: 0.46, height: 0.15, depth: 0.18, lift: 0.02 },
      stripe, paints: [paint], player: paint, badge: null, numbers: ['TAXI', emblem] },
    plates: { region: '', bus: { plate: 0xf4f4ec, ink: 0x181a1e }, rows: plates.map((label) => ({ label, bar: bg, bg, fg: ink })) },
    playerTaxi: {
      door: { bg: `#${paint.toString(16).padStart(6, '0')}`, ink: '#142740', emblem, title, lines: [plates[0], 'TAXI'] },
      plate: { bg, ink, top: '', number: plates[0], bottom: '' }
    },
    bus: {
      bikeRack: false, plain: buses.map(([body, stripe, ribbon]) => ({ body, stripe, ribbon })),
      routes: routes.map(([route, dest]) => [route, dest, '#161b22', '#ffad31'])
    }
  };
}

export function streets(background, species, share, localFurniture = []) {
  return {
    lamps: { color: 0x434c51, mastFrom: 13 }, housing: 0x222629,
    sign: { background, ink: '#ffffff' }, parking: { from: 8.6, share: 0.38 },
    streetTrees: { species, share: { generic: share, housing: share, houses: share, midrise: share, offices: share, brick: share * 0.8, 'glass-towers': share * 0.8, neon: 0.3 } },
    parkTrees: { density: 0.48, species: [...species, 'evergreen', 'conifer'] },
    furniture: [
      { geometry: bin(0x405658), share: 0.08, half: 0.3, height: 1 },
      { geometry: bench({ wood: 0x996642, metal: 0x343b42 }), share: 0.06, half: 0.8, height: 0.9 },
      { geometry: bikeRack, share: 0.04, half: 0.9, height: 0.9 },
      { geometry: planter({ tub: 0x878986, leaf: 0x487445, flower: 0xd64b81 }), share: 0.05, half: 0.55, height: 1 },
      { geometry: bollards(0x535658, 0xe5e6de), share: 0.03, half: 0.85, height: 0.95 },
      { geometry: busShelter({ frame: 0x556069, roof: 0x305478 }), share: 0.02, half: 1.9, height: 2.6 },
      ...localFurniture
    ]
  };
}

export const finishes = {
  house: [0xe4ded2, 0xd9d5cb, 0xadc0ba, 0xb98d72, 0xe1d6b6],
  flat: [0xddcdb8, 0xbdada1, 0xe5e2d9, 0xc9cfce, 0xd9baa2],
  office: [0xd5d5cf, 0xafb4b9, 0xd9d9d3, 0x969ea2, 0xb6b3a5],
  block: [0xc2b39c, 0xbdaca1, 0xd3c8b1, 0xb4aea8],
  brick: [0x96533c, 0x8b4333, 0xab7057, 0x764737],
  tiles: [0x975342, 0x6a706e, 0x5d6066, 0xb16b51, 0x464d51]
};

export const suburbs = {
  house: { height: [8, 26], width: [12, 24], depth: [10, 16] },
  tower: { width: [22, 36], depth: [16, 28], glass: 0.45 },
  tints: [[0.85, 0.8, 0.74], [0.73, 0.74, 0.76], [0.82, 0.77, 0.69], [0.68, 0.69, 0.68]]
};
