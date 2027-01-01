import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { cafeTables, coffeeCart } from '../open-city/furniture.js';
import { harbourFerry, sloop, thereAndBack } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: 'CITY CABS', emblem: 'A', paint: 0xf5f5ee, stripe: 0x195676,
  plates: ['KPA681', 'LHE728', 'NRC294', 'JYA581', 'MBK832'],
  buses: [[0x1c3c66, 0x34aedd, 0xfafafa], [0x4daa42, 0xffffff, 0x283342], [0xc83238, 0xfefefe, 0x23282a]],
  routes: [['CTY', 'Wynyard Quarter'], ['INN', 'Ponsonby'], ['OUT', 'Parnell'], ['NX1', 'Albany'], ['NX2', 'City'], ['70', 'Botany'], ['T2', 'New Lynn'], ['27H', 'Britomart']]
});
const shops = ['Fish & Chips', 'Dairy', 'Flat White', 'Bakery', 'Books', 'Pies', 'Surf', 'Coffee', 'Market', 'Flowers', 'Bikes', 'Chemist', 'Seafood', 'Gelato', 'Barber', 'Sails'].map((name) => [name, name]);
const lighting = dayOf(
  { golden: [12, 279], midday: [53, 3], twilight: [-5, 265], midnight: [-48, 181] }, [[11, 96], [49, 21]],
  { golden: { fogDensity: 0.00013 }, midday: { fogDensity: 0.0001, skyTop: 0x236bb6 }, twilight: { skyHorizon: 0xcd8074 } }
);
const looks = {
  palettes: { ...finishes, brickShare: 0.36, airConditioners: 0.04, pitchedShare: 0.9 },
  street: streets('#20528a', ['evergreen', 'plane', 'raintree', 'conifer', 'evergreen'], 0.55, [
    { geometry: cafeTables, share: 0.025, half: 1.4, height: 0.9, styles: { midrise: 0.065, houses: 0 } },
    { geometry: coffeeCart, share: 0.016, half: 0.9, height: 2.8, styles: { houses: 0 } }
  ]),
  outline: {
    ...suburbs, density: 0.55, green: 0.58, house: { height: [4, 10], width: [10, 18], depth: [9, 15] },
    coasts: [
      [[-37, 174.6], [-36.83, 174.65], [-36.85, 174.71], [-36.835, 174.74], [-36.846, 174.79], [-36.85, 174.82], [-36.84, 174.88], [-37, 174.94]],
      [[-36.7, 174.63], [-36.82, 174.69], [-36.824, 174.75], [-36.81, 174.77], [-36.835, 174.8], [-36.83, 174.815], [-36.71, 174.76]],
      [[-36.81, 174.84], [-36.78, 174.83], [-36.76, 174.87], [-36.8, 174.9]]
    ],
    hills: [[-36.79, 174.86, 255, 1450], [-36.877, 174.764, 185, 640]],
    clusters: [[-36.87, 174.777, 600, 54, 0.44]]
  }
};
const boats = [
  { model: harbourFerry, count: 3, speed: 7, path: thereAndBack([[-36.839, 174.768], [-36.836, 174.77], [-36.836, 174.779], [-36.837, 174.79]], 42) },
  { model: sloop, count: 6, speed: 3, path: thereAndBack([[-36.831, 174.751], [-36.833, 174.76], [-36.831, 174.773]], 68) }
];
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'sky', name: 'Sky Tower', fov: 53, from: [-36.8524, 174.759, 251], to: [-36.84846, 174.76218, 159] }),
  scenic(project, { id: 'quay', name: 'Waitematā Harbour', fov: 46, from: [-36.836, 174.768, 90], to: [-36.847, 174.765, 92] }),
  scenic(project, { id: 'bridge', name: 'Harbour Bridge', fov: 49, from: [-36.8277, 174.7425, 64], to: [-36.82918, 174.74661, 24] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [-36.84846, 174.76218], radius: 810, height: 330, look: 105 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks, boats,
  flight: { from: [-36.841, 174.759], toward: [-36.84846, 174.76218], altitude: 215 },
  crowds: [[-36.843, 174.767, 250, 3], [-36.84846, 174.76218, 210, 2.5], [-36.843, 174.762, 240, 2]]
});
