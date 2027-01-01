import { cityCentre } from '../open-city/asia.js';
import { riverCruise, thereAndBack } from '../open-city/boats.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

export const CITY_PACK = cityCentre({
  geodata: GEO, buildLandmarks,
  taxi: {
    title: '江城出租', emblem: '汉', paint: 0x57b7bb, stripe: 0xecebea, paints: [0x57b7bb, 0x388fbc, 0x8fc048],
    plates: ['鄂AT2867', '鄂AT9213', '鄂AT6380', '鄂AT5812', '鄂AT3102'], bg: '#205095', ink: '#fff',
    buses: [[0xf3f4e9, 0x2888af, 0x375778], [0xe8eff0, 0x2ba16c, 0x7fc955]],
    routes: [['1', '双墩'], ['24', '阳新路'], ['402', '武汉植物园'], ['10', '武昌火车站'], ['521', '中华路'], ['608', '汉口火车站']]
  },
  shops: ['热干面', '三鲜豆皮', '藕汤', '面窝', '糊汤粉', '精武鸭脖', '烧麦', '茶社', '早点', '书店', '鲜花', '超市', '便利店', '咖啡', '小龙虾', '包子铺'],
  street: ['#246caa', ['plane', 'plane', 'locust', 'evergreen'], 0.84],
  palettes: { brickShare: 0.34 },
  sun: { golden: [12, 275], midday: [63, 181], twilight: [-5, 282], midnight: [-51, 355] },
  atmosphere: { midday: { fogDensity: 0.00016 }, golden: { fogDensity: 0.00019 } },
  outline: {
    density: 0.6, green: 0.49, coasts: [[[30.38, 114.08], [30.8, 114.08], [30.8, 114.5], [30.38, 114.5]]],
    rivers: [{ width: 1230, path: [[30.5, 114.22], [30.548, 114.28], [30.578, 114.3], [30.6, 114.33], [30.65, 114.37]] }],
    clusters: [[30.615, 114.303, 1350, 115, 0.56], [30.565, 114.35, 1200, 86, 0.48]]
  },
  boats: [{ model: riverCruise, speed: 5, count: 4, path: thereAndBack([[30.556, 114.287], [30.565, 114.292], [30.575, 114.298], [30.585, 114.309]], 50) }],
  views: [
    { id: 'crane', name: 'Yellow Crane Tower', fov: 48, from: [30.54631, 114.29783, 52], to: [30.547078, 114.297047, 23] },
    { id: 'customs', name: 'Jianghan Customs', fov: 48, from: [30.57795, 114.29284, 38], to: [30.578578, 114.292001, 22] },
    { id: 'river', name: 'Yangtze crossing', fov: 53, from: [30.546, 114.283, 320], to: [30.553, 114.284, 20] }
  ],
  drone: { radius: 175, height: 113 }, flight: [30.549, 114.289, 186]
});
