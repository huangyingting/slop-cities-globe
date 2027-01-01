import { cityCentre } from '../open-city/asia.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

export const CITY_PACK = cityCentre({
  geodata: GEO, buildLandmarks,
  taxi: {
    title: '西宁出租', emblem: '宁', paint: 0x309e76, stripe: 0xf2eee2, paints: [0x309e76, 0x2786ba, 0x309e76],
    plates: ['青AT6128', '青AT3532', '青AT5271', '青AT7136', '青AT5078'], bg: '#20478c', ink: '#fff',
    buses: [[0xe8edeb, 0x00849c, 0x64b055], [0xf1eee6, 0x3776b0, 0x165892]],
    routes: [['9', '火车站'], ['31', '人民公园'], ['41', '海湖新区'], ['22', '新宁广场'], ['58', '西站'], ['106', '中心广场']]
  },
  shops: ['手抓羊肉', '青海酸奶', '酿皮', '甜醅', '拉面', '炕锅', '牦牛肉', '青稞饼', '小卖部', '书店', '茶馆', '咖啡', '超市', '药房', '面片', '馍馍'],
  street: ['#246598', ['plane', 'conifer', 'locust', 'conifer'], 0.8],
  palettes: { airConditioners: 0.06, flat: [0xd6c9ba, 0xbca18a, 0xc0b6ac, 0xe3ddcf] },
  sun: { golden: [13, 281], midday: [59, 180], twilight: [-5, 288], midnight: [-44, 359] },
  atmosphere: { midday: { fogDensity: 0.000086, skyTop: 0x104586 }, golden: { fogDensity: 0.00011 } },
  outline: {
    density: 0.36, green: 0.24, coasts: [[[36.45, 101.5], [36.82, 101.5], [36.82, 101.97], [36.45, 101.97]]],
    clusters: [[36.622, 101.804, 990, 89, 0.51], [36.649, 101.692, 950, 72, 0.48]]
  },
  views: [
    { id: 'theatre', name: 'Qinghai Grand Theatre', fov: 47, from: [36.64528, 101.71512, 63], to: [36.645881, 101.717026, 14] },
    { id: 'museum', name: 'Provincial Museum', fov: 48, from: [36.62965, 101.75494, 45], to: [36.630325, 101.75399, 12], sway: 2 },
    { id: 'haihu', name: 'Haihu Square', fov: 50, from: [36.643, 101.716, 208], to: [36.646979, 101.711723, 28] }
  ],
  drone: { radius: 425, height: 194 }, flight: [36.641, 101.719, 235]
});
