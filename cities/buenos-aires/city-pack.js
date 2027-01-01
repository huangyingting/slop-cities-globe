import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { cafeTables, kiosk } from '../open-city/furniture.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: 'RADIO TAXI', emblem: 'BA', paint: 0x181819, stripe: null,
  plates: ['AF 521 NC', 'AE 612 PR', 'AC 741 ME', 'AD 302 VC', 'AB 672 JL'],
  buses: [[0x219477, 0xf5f3dd, 0xd93227], [0xe52f38, 0xf4f4e4, 0x284e8f], [0x2764ab, 0xf1d144, 0xeeeeee]],
  routes: [['60', 'Constitución'], ['152', 'La Boca'], ['29', 'Olivos'], ['10', 'Palermo'], ['64', 'Belgrano'], ['12', 'Plaza Italia'], ['22', 'Retiro'], ['24', 'Cementerio']]
});
vehicles.taxi.roof = 0xffcd15;
vehicles.playerTaxi.door.bg = '#ffcd15';
const shops = ['Café', 'Parrilla', 'Kiosco', 'Helados', 'Librería', 'Farmacia', 'Empanadas', 'Teatro', 'Pizzería', 'Panadería', 'Flores', 'Bodegón', 'Almacén', 'Tango', 'Bar', 'Discos'].map((name) => [name, name]);
const lighting = dayOf(
  { golden: [12, 278], midday: [56, 4], twilight: [-5, 265], midnight: [-49, 182] }, [[11, 94], [50, 18]],
  { golden: { fogColor: 0xdfbaa0 }, midday: { fogDensity: 0.00014 }, twilight: { skyHorizon: 0xd58689, interiorGlow: 1.42 } }
);
const looks = {
  palettes: { ...finishes, brickShare: 0.53, airConditioners: 0.29, pitchedShare: 0.25, flat: [0xe3d6c1, 0xc8b99e, 0xe3c4ae, 0xdcd8cf] },
  street: streets('#184b74', ['plane', 'locust', 'plane', 'evergreen', 'raintree'], 0.72, [
    { geometry: cafeTables, share: 0.045, half: 1.4, height: 0.9, styles: { brick: 0.09, midrise: 0.075 } },
    { geometry: kiosk, share: 0.016, half: 1.3, height: 3 }
  ]),
  outline: {
    ...suburbs, density: 0.86, green: 0.28,
    coasts: [[[-34.8, -58.65], [-34.41, -58.65], [-34.48, -58.47], [-34.572, -58.375], [-34.608, -58.345], [-34.67, -58.32], [-34.8, -58.18]]],
    clusters: [[-34.58, -58.414, 1080, 98, 0.56], [-34.59, -58.411, 920, 75, 0.55], [-34.624, -58.367, 810, 124, 0.42]]
  }
};
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'obelisco', name: 'Avenida 9 de Julio', fov: 49, from: [-34.60535, -58.38173, 86], to: [-34.603709, -58.38163, 33] }),
  scenic(project, { id: 'plaza', name: 'Plaza de Mayo', fov: 48, from: [-34.6083, -58.37195, 30], to: [-34.60817, -58.370269, 12] }),
  scenic(project, { id: 'congress', name: 'Plaza del Congreso', fov: 46, from: [-34.6095, -58.3897, 63], to: [-34.609771, -58.392558, 40] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 47, around: [-34.603709, -58.38163], radius: 415, height: 228, look: 24 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks,
  flight: { from: [-34.599, -58.381], toward: [-34.603709, -58.38163], altitude: 184 },
  crowds: [[-34.6037, -58.3816, 310, 3.2], [-34.6082, -58.372, 230, 3], [-34.5914, -58.3744, 310, 2.8]]
});
