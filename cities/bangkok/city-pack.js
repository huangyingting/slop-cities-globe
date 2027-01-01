import { cityCentre } from '../open-city/asia.js';
import { carriage, trainMaterial } from '../open-city/railways.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const trains = {
  length: 21, cars: 4, speed: 14, count: 6, gap: 16, gauge: 1.435, material: trainMaterial,
  model() {
    const blue = 0x173b76, red = 0xe5403b, glass = 0x1e2e39;
    const parts = [
      [2.9, 0.7, 20.4, 0, 0.65, 0, blue], [3.1, 2.8, 20.6, 0, 2.36, 0, 0xefefef],
      [3.12, 0.32, 20.63, 0, 1.2, 0, red], [2.9, 1.45, 0.12, 0, 2.54, 10.3, glass, 1],
      [2.55, 0.37, 15, 0, 3.9, 0, 0xa7a9ad]
    ];
    for (const s of [-1, 1]) {
      for (const z of [-7.5, -2.5, 2.5, 7.5]) {
        parts.push([0.07, 2.3, 1.6, s * 1.55, 2.12, z, blue], [0.09, 1.1, 1.3, s * 1.56, 2.53, z, glass, 1]);
      }
      for (const z of [-5, 0, 5]) parts.push([0.05, 1.1, 3.1, s * 1.55, 2.53, z, glass, 1]);
    }
    return carriage(parts);
  }
};

export const CITY_PACK = cityCentre({
  geodata: GEO, buildLandmarks, trains,
  taxi: {
    title: 'แท็กซี่', emblem: 'TAXI', paint: 0xe83a83, stripe: 0xfaf3e4, paints: [0xe83a83, 0x20ab67, 0xf9cd29, 0x388dd0, 0xf08432],
    plates: ['ทส 3481', 'ทห 5276', 'ทม 2864', 'ทส 8904', 'ทล 6223'], bg: '#ffcf26',
    buses: [[0xfc7d30, 0xe4d7bf, 0xc83625], [0x278cc1, 0xe3ede9, 0x184498]],
    routes: [['2', 'สำโรง'], ['15', 'สนามหลวง'], ['25', 'ปากน้ำ'], ['40', 'สายใต้'], ['48', 'วัดโพธิ์'], ['511', 'สายใต้ใหม่']]
  },
  shops: ['กาแฟ', 'ข้าวแกง', 'ร้านยา', 'ดอกไม้', 'อาหารไทย', 'ส้มตำ', 'ผัดไทย', 'ข้าวมันไก่', 'ก๋วยเตี๋ยว', 'ชาไทย', 'ตลาด', 'ผลไม้', 'เบเกอรี่', 'ร้านหนังสือ', 'นวดไทย', 'มินิมาร์ท'],
  street: ['#136a56', ['palm', 'raintree', 'evergreen', 'raintree'], 0.68],
  palettes: { airConditioners: 0.6, pitchedShare: 0.29 },
  sun: { golden: [12, 268], midday: [74, 178], twilight: [-5, 276], midnight: [-69, 355] },
  atmosphere: { midday: { fogDensity: 0.00017 }, twilight: { interiorGlow: 1.5 } },
  outline: {
    density: 0.78, green: 0.38, coasts: [[[13.56, 100.34], [13.94, 100.34], [13.94, 100.75], [13.56, 100.75]]],
    rivers: [{ width: 300, path: [[13.82, 100.52], [13.755, 100.485], [13.723, 100.512], [13.695, 100.493], [13.678, 100.53]] }],
    clusters: [[13.717, 100.515, 1290, 176, 0.6], [13.731, 100.586, 1290, 96, 0.54]]
  },
  views: [
    { id: 'maha', name: 'Mahanakhon', fov: 50, from: [13.726427, 100.526417, 300], to: [13.723355, 100.528224, 161] },
    { id: 'baiyoke', name: 'Pratunam', fov: 52, from: [13.751, 100.542, 176], to: [13.754552, 100.540399, 155] },
    { id: 'asok', name: 'Asok Skytrain', fov: 54, from: [13.73633, 100.56136, 19], to: [13.737037, 100.560379, 9] },
    { id: 'erawan', name: 'Erawan Shrine', fov: 50, from: [13.7444, 100.54036, 4.5], to: [13.74429, 100.54039, 3.9], sway: 0.6 }
  ],
  drone: { radius: 470, height: 288 }, flight: [13.726, 100.532, 246]
});
