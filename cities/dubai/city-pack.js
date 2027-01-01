import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { curbRailing, cafeTables } from '../open-city/furniture.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: 'DUBAI TAXI', emblem: 'DXB', paint: 0xf1dfb9, stripe: null,
  plates: ['T 36214', 'L 21854', 'V 39201', 'D 58460', 'H 78216'],
  buses: [[0xeeeef0, 0xd22432, 0x23262b], [0xececee, 0xc11f27, 0x313234], [0xd32834, 0xf9fafb, 0x282931]],
  routes: [['27', 'Dubai Mall'], ['29', 'Business Bay'], ['F13', 'Burj Khalifa'], ['X22', 'Al Qusais'], ['50', 'Silicon Oasis'], ['30', 'Dubai Mall'], ['15', 'Al Ghubaiba'], ['21', 'Al Quoz']]
});
vehicles.taxi.roof = 0xc7252d;
const shops = ['Dates', 'Perfumes', 'Café', 'Jewellery', 'Souk', 'Bakery', 'Karaki', 'Shawarma', 'Spices', 'Gold', 'Optics', 'Pharmacy', 'Tailor', 'Flowers', 'Market', 'Sweets'].map((name) => [name, name]);
const lighting = dayOf(
  { golden: [11, 258], midday: [63, 180], twilight: [-5, 266], midnight: [-59, 355] }, [[11, 90], [52, 158]],
  { golden: { fogColor: 0xe0b78d, mieCoefficient: 0.035 }, midday: { fogDensity: 0.00019, fogColor: 0xe1d2ba }, twilight: { interiorGlow: 1.5 } }
);
const looks = {
  palettes: { ...finishes, brickShare: 0.03, airConditioners: 0.19, pitchedShare: 0.02, flat: [0xe4c99e, 0xeee2cd, 0xd7bf9e, 0xe5d3b7] },
  street: streets('#14663d', ['palm', 'palm', 'evergreen', 'palm'], 0.55, [
    { geometry: curbRailing, share: 0.12, half: 0.2, height: 1.05 },
    { geometry: cafeTables, share: 0.02, half: 1.4, height: 0.9, styles: { 'glass-towers': 0.05 } }
  ]),
  outline: {
    ...suburbs, green: 0.04, density: 0.49, tints: [[0.88, 0.81, 0.7], [0.91, 0.86, 0.77], [0.76, 0.73, 0.7]],
    coasts: [[[25.06, 55.08], [25.19, 55.22], [25.24, 55.26], [25.28, 55.28], [25.35, 55.34], [25.33, 55.51], [25.04, 55.47]]],
    clusters: [[25.155, 55.223, 1100, 122, 0.35], [25.253, 55.304, 1400, 140, 0.55]]
  }
};
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'downtown', name: 'Downtown Dubai', fov: 54, from: [25.19, 55.2803, 404], to: [25.19722, 55.274155, 360] }),
  scenic(project, { id: 'museum', name: 'Museum of the Future', fov: 48, from: [25.21995, 55.28052, 53], to: [25.219106, 55.2818, 37] }),
  scenic(project, { id: 'frame', name: 'Dubai Frame', fov: 51, from: [25.2336, 55.2996, 88], to: [25.235456, 55.300367, 72] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 55, around: [25.19722, 55.274155], radius: 1020, height: 520, look: 320 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks,
  flight: { from: [25.195, 55.282], toward: [25.19722, 55.274155], altitude: 455 },
  crowds: [[25.1972, 55.2742, 390, 2.7], [25.198, 55.2795, 470, 3.1], [25.2191, 55.2818, 260, 2]]
});
