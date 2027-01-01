import { cityCentre, shopLights } from '../open-city/asia.js';
import { harbourFerry, thereAndBack } from '../open-city/boats.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const shops = [
  ['餅家', 'PASTELARIA'], ['茶餐廳', 'CAFE'], ['藥房', 'FARMACIA'], ['金行', 'OURIVESARIA'],
  ['葡國菜', 'RESTAURANTE'], ['手信', 'LEMBRANCAS'], ['蛋撻', 'NATAS'], ['麵包店', 'PADARIA'],
  ['旅店', 'HOTEL'], ['花店', 'FLORES'], ['書店', 'LIVRARIA'], ['冰室', 'GELADOS'],
  ['咖啡', 'CAFE'], ['超市', 'MERCADO'], ['海鮮', 'MARISCO'], ['茶樓', 'CASA DE CHA']
];

export const CITY_PACK = cityCentre({
  geodata: GEO, buildLandmarks, shops,
  taxi: {
    title: '澳門的士', emblem: '澳', paint: 0x17191c, roof: 0xf3e8c7, stripe: null, doorInk: '#fff1cc',
    plates: ['M-32-18', 'MR-71-08', 'MT-66-90', 'MP-38-62', 'MA-20-15'], bg: '#141617', ink: '#fff',
    buses: [[0xffdb38, 0x16619b, 0xde3f2b], [0xf9f3db, 0xe03321, 0xfba833]],
    routes: [['3', '關閘'], ['10', '媽閣'], ['25', '路環市區'], ['26A', '黑沙海灘'], ['33', '筷子基'], ['AP1', '機場']]
  },
  street: ['#173d82', ['raintree', 'palm', 'evergreen', 'raintree'], 0.65],
  palettes: {
    flat: [0xeac886, 0xe8cdbe, 0xc4dcda, 0xe4dcaa, 0xabb8ab], airConditioners: 0.53,
    neon: shopLights(shops, ['shophouses', 'offices'], '"Noto Sans TC", "PingFang TC", sans-serif')
  },
  sun: { golden: [11, 268], midday: [68, 179], twilight: [-5, 276], midnight: [-60, 357] },
  atmosphere: { golden: { fogDensity: 0.00014 }, twilight: { interiorGlow: 1.65 } },
  outline: {
    density: 0.73, green: 0.48,
    coasts: [
      [[22.04, 113.34], [22.35, 113.34], [22.35, 113.61], [22.23, 113.582], [22.205, 113.56], [22.182, 113.555], [22.179, 113.537], [22.20, 113.535], [22.195, 113.525], [22.12, 113.535], [22.08, 113.495]],
      [[22.17, 113.55], [22.166, 113.577], [22.145, 113.588], [22.111, 113.585], [22.107, 113.555], [22.145, 113.542]]
    ],
    clusters: [[22.221, 113.546, 1240, 115, 0.62], [22.178, 113.513, 1530, 173, 0.52]]
  },
  boats: [{ model: harbourFerry, speed: 7, count: 2, path: thereAndBack([[22.19, 113.572], [22.181, 113.575], [22.171, 113.58]], 46) }],
  views: [
    { id: 'lisboa', name: 'Grand Lisboa', fov: 51, from: [22.193102, 113.541105, 174], to: [22.190997, 113.543371, 122] },
    { id: 'parisian', name: 'Cotai Strip', fov: 50, from: [22.1454, 113.56372, 92], to: [22.143582, 113.562831, 74] },
    { id: 'tower', name: 'Macau Tower', fov: 49, from: [22.1763, 113.534, 172], to: [22.179809, 113.536797, 146] },
    { id: 'paul', name: 'Ruins of St. Paul’s', fov: 47, from: [22.19708, 113.54083, 13], to: [22.197457, 113.54086, 12] }
  ],
  drone: { radius: 448, height: 252 }, flight: [22.185, 113.538, 257]
});
