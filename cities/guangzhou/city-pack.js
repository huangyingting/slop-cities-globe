import { cityCentre } from '../open-city/asia.js';
import { riverCruise, thereAndBack } from '../open-city/boats.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

export const CITY_PACK = cityCentre({
  geodata: GEO, buildLandmarks,
  taxi: {
    title: '羊城出租', emblem: '穗', paint: 0x42af92, stripe: 0xf3f3ed, paints: [0x42af92, 0xedbe27, 0x55aed4, 0xca3831],
    plates: ['粤AD63128', '粤AF51276', '粤AD62180', '粤AD53201', '粤AF28976'], bg: '#97da96',
    buses: [[0xf5f4ef, 0x318f64, 0x8aca39], [0xf0f1ef, 0xc53330, 0xeaae32], [0x429e78, 0xffffff, 0x296697]],
    routes: [['11', '天平架'], ['18', '琶洲'], ['45', '广州东站'], ['40', '广医一院'], ['90', '沥滘'], ['107', '中山八路'], ['194', '华景新城'], ['499', '珠江新城']]
  },
  shops: ['早茶', '云吞面', '凉茶', '艇仔粥', '肠粉', '烧腊', '糖水', '茶楼', '花店', '书店', '广式点心', '便利店', '鲜果', '双皮奶', '咖啡', '饼家'],
  street: ['#176ba3', ['raintree', 'evergreen', 'palm', 'raintree'], 0.83],
  sun: { golden: [12, 265], midday: [66, 178], twilight: [-5, 272], midnight: [-62, 352] },
  atmosphere: { midday: { fogDensity: 0.00015 }, twilight: { interiorGlow: 1.6, skyHorizon: 0xd38282 } },
  outline: {
    density: 0.78, green: 0.44, coasts: [[[22.94, 113.1], [23.32, 113.1], [23.32, 113.56], [22.94, 113.56]]],
    rivers: [{ width: 380, path: [[23.108, 113.235], [23.112, 113.265], [23.115, 113.297], [23.111, 113.319], [23.114, 113.36], [23.103, 113.42]] }],
    hills: [[23.184, 113.294, 345, 2250], [23.17, 113.35, 210, 1600]],
    clusters: [[23.131, 113.27, 970, 103, 0.51], [23.105, 113.377, 1200, 137, 0.58]]
  },
  boats: [{ model: riverCruise, speed: 4, count: 3, path: thereAndBack([[23.1094, 113.308], [23.1101, 113.311], [23.111, 113.314], [23.1117, 113.32], [23.112, 113.328]], 25) }],
  views: [
    { id: 'canton', name: 'Canton Tower', fov: 52, from: [23.1029, 113.316, 297], to: [23.109018, 113.319145, 256] },
    { id: 'axis', name: 'Huacheng Square', fov: 54, from: [23.113, 113.3192, 211], to: [23.1202, 113.3192, 180] },
    { id: 'opera', name: 'Opera House', fov: 50, from: [23.1163, 113.3187, 98], to: [23.117781, 113.317111, 21] },
    { id: 'museum', name: 'Guangdong Museum', fov: 50, from: [23.11656, 113.32032, 66], to: [23.117415, 113.321423, 21] },
    { id: 'pearl', name: 'Pearl River', fov: 47, from: [23.1101, 113.311, 32], to: [23.1113, 113.321, 135] }
  ],
  drone: { radius: 840, height: 406 }, flight: [23.112, 113.327, 341]
});
