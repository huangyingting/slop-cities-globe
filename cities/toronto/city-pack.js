import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { hotDogCart, cycleDock } from '../open-city/furniture.js';
import { harbourFerry, sloop, thereAndBack } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: 'CITY TAXI', emblem: 'TO', paint: 0xff922b, stripe: 0x176e48, ink: '#173874',
  plates: ['CXAB 317', 'CPMJ 488', 'BTRD 924', 'DRWE 230', 'DAYL 761'],
  buses: [[0xf4f5f5, 0xce2532, 0x23272c], [0xd72630, 0xfeffff, 0x242832], [0xeeeeee, 0xca2633, 0x303035]],
  routes: [['19', 'Bay'], ['97', 'Yonge'], ['75', 'Sherbourne'], ['94', 'Wellesley'], ['121', 'Esplanade'], ['13', 'Avenue Road'], ['65', 'Parliament'], ['72', 'Pape']]
});
vehicles.taxi.roof = 0x176e48;
const shops = ['Coffee', 'Books', 'Patties', 'Pharmacy', 'Market', 'Bagels', 'Sports', 'Bikes', 'Pizza', 'Bakery', 'Hardware', 'Barber', 'Poutine', 'Deli', 'Flowers', 'Records'].map((name) => [name, name]);
const lighting = dayOf(
  { golden: [11, 276], midday: [54, 178], twilight: [-5, 289], midnight: [-38, 354] }, [[12, 88], [41, 169]],
  { golden: { fogDensity: 0.00013 }, midday: { fogDensity: 0.00011, skyTop: 0x245b9c }, twilight: { skyHorizon: 0xc87583 } }
);
const looks = {
  palettes: { ...finishes, brickShare: 0.71, airConditioners: 0.07, pitchedShare: 0.73 },
  street: streets('#164987', ['plane', 'locust', 'plane', 'conifer'], 0.65, [
    { geometry: hotDogCart, share: 0.012, half: 0.9, height: 2.9, styles: { 'glass-towers': 0.036 } },
    { geometry: cycleDock(0x39904f), share: 0.045, half: 1, height: 1.1 }
  ]),
  outline: {
    ...suburbs, green: 0.38, density: 0.76,
    coasts: [
      [[43.83, -79.59], [43.58, -79.55], [43.639, -79.435], [43.635, -79.404], [43.64, -79.37], [43.632, -79.338], [43.67, -79.26], [43.8, -79.19]],
      [[43.631, -79.4], [43.622, -79.37], [43.628, -79.35], [43.614, -79.37], [43.622, -79.399]]
    ],
    clusters: [[43.69, -79.394, 760, 112, 0.53], [43.638, -79.41, 640, 94, 0.5]]
  }
};
const tracks = { car: 'streetcar', gauge: 1.495, slot: false, lines: [
  { street: 'King Street West', from: [43.642, -79.412], to: [43.651, -79.378] },
  { street: 'King Street East', from: [43.647, -79.379], to: [43.656, -79.352] },
  { street: 'Queen Street West', from: [43.645, -79.412], to: [43.654, -79.379] },
  { street: 'Queen Street East', from: [43.651, -79.38], to: [43.659, -79.352] },
  { street: 'College Street', from: [43.652, -79.412], to: [43.663, -79.383] }
] };
const boats = [
  { model: harbourFerry, speed: 5, count: 2, path: thereAndBack([[43.638, -79.376], [43.634, -79.375], [43.628, -79.372]], 35) },
  { model: sloop, speed: 3, count: 5, path: thereAndBack([[43.635, -79.388], [43.633, -79.381], [43.632, -79.378]], 50) }
];
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'cn', name: 'CN Tower', fov: 51, from: [43.6363, -79.3889, 279], to: [43.642565, -79.38712, 230] }),
  scenic(project, { id: 'lake', name: 'Lake Ontario', fov: 41, from: [43.631, -79.379, 103], to: [43.644, -79.384, 180] }),
  scenic(project, { id: 'hall', name: 'Nathan Phillips Square', fov: 49, from: [43.6519, -79.38458, 68], to: [43.653492, -79.383962, 48] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 51, around: [43.642565, -79.38712], radius: 885, height: 422, look: 170 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks, tracks, boats,
  flight: { from: [43.637, -79.381], toward: [43.642565, -79.38712], altitude: 312 },
  crowds: [[43.6453, -79.3806, 280, 3.3], [43.653, -79.384, 240, 2.5], [43.642, -79.388, 290, 2.4]]
});
