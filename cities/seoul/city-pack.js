import { cityCentre, shopLights } from '../open-city/asia.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const shops = [
  ['분식', 'SNACKS'], ['커피', 'COFFEE'], ['김밥', 'GIMBAP'], ['서점', 'BOOKS'], ['약국', 'PHARMACY'], ['치킨', 'CHICKEN'],
  ['갈비', 'BBQ'], ['노래방', 'KARAOKE'], ['안경', 'OPTICS'], ['꽃집', 'FLOWERS'], ['편의점', 'MARKET'], ['미용실', 'SALON'],
  ['냉면', 'NOODLES'], ['카페', 'CAFE'], ['영화관', 'CINEMA'], ['빵집', 'BAKERY']
];

export const CITY_PACK = cityCentre({
  geodata: GEO, buildLandmarks, shops,
  taxi: {
    title: '서울택시', emblem: '서울', paint: 0xf18d3b, stripe: null, paints: [0xf18d3b, 0xf18d3b, 0xcbd0d3, 0x212426],
    plates: ['서울32바 5217', '서울31사 8176', '27가 7081', '34나 5131', '58다 8962'],
    buses: [[0x2067bc, 0xe1e7ee, 0x184a9b], [0x65b633, 0xf0f1f0, 0x247726], [0xda3e31, 0xf5e7ce, 0x891b21]],
    routes: [['146', '강남역'], ['360', '여의도'], ['341', '신논현역'], ['402', '서울역'], ['740', '삼성역'], ['333', '송파'], ['301', '혜화동'], ['3412', '잠실역']]
  },
  street: ['#166348', ['plane', 'locust', 'plane', 'conifer'], 0.72],
  palettes: { neon: shopLights(shops, ['neon', 'offices'], '"Noto Sans KR", "Malgun Gothic", sans-serif'), brickShare: 0.44 },
  sun: { golden: [11, 273], midday: [56, 179], twilight: [-5, 284], midnight: [-44, 356] },
  atmosphere: { midday: { fogDensity: 0.00013 }, twilight: { interiorGlow: 1.52 } },
  outline: {
    green: 0.43, density: 0.81, coasts: [[[37.3, 126.84], [37.71, 126.84], [37.71, 127.32], [37.3, 127.32]]],
    rivers: [{ width: 840, path: [[37.53, 126.94], [37.518, 127.005], [37.534, 127.046], [37.525, 127.075], [37.524, 127.106], [37.56, 127.14]] }],
    clusters: [[37.54, 127.02, 990, 115, 0.6], [37.493, 127.014, 1200, 95, 0.62]]
  },
  views: [
    { id: 'lotte', name: 'Jamsil skyline', fov: 52, from: [37.507, 127.098, 307], to: [37.512541, 127.10266, 240] },
    { id: 'trade', name: 'Teheran-ro', fov: 50, from: [37.5072, 127.0578, 172], to: [37.510307, 127.06099, 106] },
    { id: 'olympic', name: 'Olympic Stadium', fov: 49, from: [37.5131, 127.0709, 192], to: [37.515857, 127.07279, 30] }
  ],
  drone: { radius: 730, height: 390 }, flight: [37.518, 127.098, 314]
});
