import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { vapur, sloop, thereAndBack } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Taksi' },
  taxi: { body: 'sedan', roofBox: '#f7d21e', ink: '#15171a', box: { width: 0.44, height: 0.14 }, stripe: null, paints: [0xf4b814, 0xf4b814, 0xf4b814, 0xf4b814, 0x2fa8b0], player: 0xf4b814, badge: null, numbers: ['TAKSİ', 'TAKSİ'] },
  boroTaxis: false,
  pickups: false,
  police: { checks: [0x1b4fa8, 0xf4f6f8] },
  plates: {
    region: '',
    bus: { plate: 0xf4f4f0, ink: 0x15171a },
    rows: ['34 TKS 482', '34 HRN 91', '34 BGD 607', '06 AKC 214', '34 VLP 335'].map((label) => ({ bg: '#f4f4f0', bar: '#1f4fa8', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#f4b814', ink: '#15171a', emblem: '34', title: 'TAKSİ', lines: ['HALİÇ TAKSİ', '34 TBE 61'] },
    plate: { bg: '#f4f4f0', band: '#1f4fa8', ink: '#15171a', top: '', number: '34 TBE 61', bottom: '' }
  },
  bus: {
    decks: 1,
    bikeRack: false,
    plain: [{ body: 0xe9b81c, stripe: 0xb3262a, ribbon: 0x2f4f8f }, { body: 0xc8282c, stripe: 0xf1efe8, ribbon: 0xf1efe8 }, { body: 0x2f8f8a, stripe: 0xf1efe8, ribbon: 0xf1efe8 }],
    routes: [
      ['26A', 'EMİNÖNÜ', ...LED], ['28', 'BEŞİKTAŞ', ...LED], ['70KY', 'KARAKÖY', ...LED], ['54HT', 'TAKSİM', ...LED],
      ['99A', 'EYÜPSULTAN', ...LED], ['35', 'KOCAMUSTAFAPAŞA', ...LED], ['47', 'YEŞİLPINAR', ...LED], ['DT1', 'ORTAKÖY', ...LED]
    ]
  }
};

const shops = [
  ['LOKUM & BAKLAVA', 'BAKLAVA'], ['SİMİT SARAYI', 'SİMİT'], ['KEBAP SALONU', 'KEBAP'], ['HALI & KİLİM', 'HALI'], ['BAHARAT', 'BAHARAT'], ['ÇAY OCAĞI', 'ÇAY'],
  ['TÜRK KAHVESİ', 'KAHVE'], ['KUYUMCU', 'ALTIN'], ['ECZANE', 'ECZANE'], ['BALIK EKMEK', 'BALIK'], ['MEYHANE', 'MEYHANE'], ['SAHAF KİTAP', 'KİTAP'],
  ['BERBER', 'BERBER'], ['FIRIN', 'EKMEK'], ['SERAMİK', 'ÇİNİ'], ['MANAV', 'MANAV']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'skyline', name: 'The old city from Galata', fov: 40, from: [41.0247, 28.9752, 72], to: [41.0110, 28.9760, 62], sway: 12 }),
  scenic(project, { id: 'square', name: 'Hagia Sophia', fov: 50, from: [41.00690, 28.97930, 12], to: [41.00851, 28.98000, 26], sway: 6 }),
  scenic(project, { id: 'blue', name: 'Blue Mosque', fov: 48, from: [41.00740, 28.97830, 26], to: [41.00541, 28.97665, 26], sway: 8 }),
  scenic(project, { id: 'horn', name: 'Golden Horn', fov: 48, from: [41.0185, 28.9790, 30], to: [41.0168, 28.9650, 52], sway: 14 }),
  scenic(project, { id: 'maiden', name: 'Maiden’s Tower', fov: 36, from: [41.0228, 29.0000, 7], to: [41.02112, 29.00412, 12], sway: 8 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [41.0165, 28.9770], radius: 1150, height: 360, look: 50 })
];

const boats = [
  { model: vapur, speed: 5.5, count: 2, path: thereAndBack([[41.0183, 28.9770], [41.0205, 28.9860], [41.0235, 28.9980], [41.0262, 29.0085]], 40) },
  { model: vapur, speed: 5.5, count: 2, phase: 0.2, path: thereAndBack([[41.0225, 28.9800], [41.0170, 28.9930], [41.0080, 29.0020], [40.9960, 29.0100]], 40) },
  { model: vapur, speed: 5.5, count: 1, phase: 0.1, path: thereAndBack([[41.0205, 28.9840], [41.0290, 28.9960], [41.0360, 29.0060], [41.0420, 29.0200]], 40) },
  { model: sloop, speed: 2.2, count: 5, path: [[41.0215, 28.9665], [41.0235, 28.9635], [41.0222, 28.9620], [41.0202, 28.9650]] }
];

// The T1 line, where it shares its streets with the cars
const tracks = { car: 'tram', gauge: 1.435, slot: false, lines: [
  ['Galata Köprüsü', [41.0230, 28.9700], [41.0170, 28.9760]], ['Kemeraltı Caddesi', [41.0220, 28.9740], [41.0290, 28.9830]], ['Meclis-i Mebusan Caddesi', [41.0260, 28.9790], [41.0385, 28.9960]],
  ['Alemdar Caddesi', [41.0085, 28.9760], [41.0125, 28.9800]], ['Hüdavendigar Caddesi', [41.0125, 28.9740], [41.0170, 28.9790]]
].map(([street, from, to]) => ({ street, from, to })) };

const crowds = [
  [41.0172, 28.9725, 230, 3], [41.0075, 28.9785, 230, 2.6], [41.0200, 28.9732, 230, 2.4], [41.0330, 28.9775, 260, 3.4], [41.0370, 28.9850, 200, 3], [41.0107, 28.9690, 230, 3], [41.0258, 28.9742, 130, 2.6], [41.0155, 28.9705, 170, 3]
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, tracks, crowds, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
