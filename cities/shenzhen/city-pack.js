import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { sharedBikes, curbRailing } from '../open-city/furniture.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: '深圳出租', emblem: '深', paint: 0x74b9dc, stripe: 0xf7f8fc, bg: '#8bda93',
  plates: ['粤BD12608', '粤BD93261', '粤BF57182', '粤BD72053', '粤BF61283'],
  buses: [[0xeef5ff, 0x228ccb, 0x24ad91], [0x1b8bcd, 0xffffff, 0x9de2ff], [0xe4f2ee, 0x13a899, 0x2478ae]],
  routes: [['101', '动物园'], ['113', '蛇口'], ['204', '福田'], ['M347', '深圳湾'], ['M390', '市民中心'], ['M413', '福田站'], ['223', '南头'], ['M488', '后海']]
});
const shops = ['肠粉', '烧鹅', '茶餐厅', '潮汕牛肉', '早茶', '便利店', '咖啡', '数码城', '鲜花', '书城', '药房', '椰子鸡', '理发', '面包房', '水果', '奶茶'].map((name) => [name, name]);
const lighting = dayOf(
  { golden: [12, 264], midday: [65, 178], twilight: [-5, 273], midnight: [-62, 355] }, [[12, 92], [53, 159]],
  { golden: { fogDensity: 0.00019 }, midday: { fogDensity: 0.00015, mieCoefficient: 0.023 }, twilight: { interiorGlow: 1.5 } }
);
const looks = {
  palettes: { ...finishes, brickShare: 0.1, airConditioners: 0.33, pitchedShare: 0.12 },
  street: streets('#1561ac', ['evergreen', 'raintree', 'palm', 'evergreen', 'palm'], 0.84, [
    { geometry: sharedBikes, share: 0.08, half: 1.2, height: 1.1, styles: { offices: 0.14 } },
    { geometry: curbRailing, share: 0.09, half: 0.2, height: 1.05 }
  ]),
  outline: {
    ...suburbs, green: 0.47, density: 0.78,
    coasts: [
      [[22.63, 113.82], [22.48, 113.88], [22.47, 113.93], [22.516, 113.96], [22.523, 114], [22.5, 114.04], [22.53, 114.18], [22.65, 114.2]],
      [[22.49, 113.98], [22.497, 114.04], [22.527, 114.18], [22.36, 114.2], [22.38, 113.91]]
    ],
    hills: [[22.58, 113.99, 360, 2100], [22.59, 114.04, 480, 2400], [22.47, 114.04, 300, 1600]],
    clusters: [[22.54, 114.105, 2200, 200, 0.62], [22.55, 113.92, 1700, 120, 0.58]]
  }
};
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'futian', name: 'Futian skyline', fov: 54, from: [22.543, 114.0546, 328], to: [22.53664, 114.050355, 258] }),
  scenic(project, { id: 'houhai', name: 'Spring Bamboo', fov: 55, from: [22.514, 113.945, 175], to: [22.517785, 113.94161, 166] }),
  scenic(project, { id: 'civic', name: 'Civic Center', fov: 49, from: [22.54253, 114.05452, 98], to: [22.5463, 114.05452, 37] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 53, around: [22.53664, 114.050355], radius: 880, height: 460, look: 210 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks,
  flight: { from: [22.544, 114.052], toward: [22.53664, 114.050355], altitude: 365 },
  crowds: [[22.5366, 114.0504, 300, 2.5], [22.5463, 114.0545, 330, 2], [22.518, 113.942, 330, 2.6]]
});
