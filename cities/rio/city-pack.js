import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { yacht, sloop } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const vehicles = {
  labels: { car: 'Táxi' },
  // Yellow with a blue stripe along the side
  taxi: { body: 'sedan', roofBox: '#f4f6f4', ink: '#15171a', box: { width: 0.36, height: 0.13 }, stripe: 0x1f3f8f, paints: [0xf5c516], player: 0xf5c516, badge: null, numbers: ['TÁXI', 'TÁXI'] },
  boroTaxis: false,
  police: { stripe: 0x1f4f9c, pin: 0x1f4f9c, lights: [[0x8e0d14, 0xff1820], [0x8e0d14, 0xff1820]] },
  plates: {
    region: '',
    bus: { plate: 0xf4f4f0, ink: 0xb3262a },
    rows: ['RJK 4B72', 'LTX 9E05', 'KQZ 1H38', 'RIO 2A16', 'LUB 7C94'].map((label) => ({ bg: '#f4f4f0', bar: '#1f4fa8', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#f5c516', ink: '#1f3f8f', emblem: '☀', title: 'TÁXI CARIOCA', lines: ['RIO DE JANEIRO', 'KXB 5D21'] },
    plate: { bg: '#f4f4f0', band: '#1f4fa8', ink: '#b3262a', top: 'BRASIL', number: 'KXB 5D21', bottom: '' }
  },
  bus: {
    decks: 1,
    bikeRack: false,
    plain: [{ body: 0xf0efe8, stripe: 0x1f7fc0, ribbon: 0xf2b81c }, { body: 0xf2b81c, stripe: 0x1f4f9c, ribbon: 0x2f8f4a }, { body: 0xf0efe8, stripe: 0x2f8f4a, ribbon: 0x2f8f4a }],
    routes: [
      ['583', 'COPACABANA', ...LED], ['107', 'URCA / CENTRAL', ...LED], ['474', 'JARDIM DE ALAH', ...LED], ['512', 'URCA / LEBLON', ...LED],
      ['426', 'USINA', ...LED], ['161', 'LAPA / IPANEMA', ...LED], ['309', 'ALVORADA', ...LED], ['415', 'LEBLON', ...LED]
    ]
  }
};

const shops = [
  ['SUCOS & VITAMINAS', 'SUCOS'], ['PADARIA', 'PÃES'], ['BOTEQUIM', 'CHOPP'], ['AÇAÍ', 'AÇAÍ'], ['CHURRASCARIA', 'GRILL'], ['FARMÁCIA', 'FARMÁCIA'],
  ['SURFE & PRAIA', 'SURFE'], ['BIQUÍNIS', 'MODA'], ['LIVRARIA', 'LIVROS'], ['PASTELARIA', 'PASTÉIS'], ['BANCA DE JORNAL', 'JORNAIS'], ['SAMBA & CHORO', 'DISCOS'],
  ['CAFÉ', 'CAFÉ'], ['HORTIFRUTI', 'FRUTAS'], ['BARBEARIA', 'BARBEIRO'], ['SORVETES', 'GELATO']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'copacabana', name: 'Copacabana', fov: 50, from: [-22.9668, -43.1745, 40], to: [-22.9760, -43.1865, 30], sway: 10 }),
  scenic(project, { id: 'sugarloaf', name: 'Sugarloaf from Botafogo', fov: 34, from: [-22.9452, -43.1822, 9], to: [-22.9489, -43.1566, 170], sway: 10 }),
  scenic(project, { id: 'christ', name: 'Christ the Redeemer', fov: 35, from: [-22.95183, -43.20959, 146], to: [-22.95192, -43.21049, 19], sway: 3 }),
  scenic(project, { id: 'cable', name: 'The cable car', fov: 46, from: [-22.9565, -43.1655, 60], to: [-22.9520, -43.1640, 120], sway: 8 }),
  scenic(project, { id: 'ipanema', name: 'Ipanema at the Arpoador', fov: 46, from: [-22.9896, -43.1925, 12], to: [-22.9870, -43.2110, 40], sway: 6 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 52, around: [-22.9660, -43.1830], radius: 1500, height: 560, look: 90 })
];

const boats = [
  { model: yacht, speed: 1.6, count: 7, path: [[-22.9455, -43.1770], [-22.9440, -43.1730], [-22.9470, -43.1710], [-22.9480, -43.1750]] },
  { model: yacht, speed: 2.6, count: 6, path: [[-22.9720, -43.1770], [-22.9690, -43.1680], [-22.9760, -43.1600], [-22.9870, -43.1700], [-22.9850, -43.1810]] },
  { model: sloop, speed: 2.2, count: 3, path: [[-22.9470, -43.1680], [-22.9440, -43.1690], [-22.9430, -43.1650], [-22.9460, -43.1660]] }
];

const crowds = [
  [-22.9685, -43.1800, 260, 3], [-22.9740, -43.1865, 260, 2.6], [-22.9650, -43.1740, 230, 2.6], [-22.9875, -43.1925, 230, 2.6], [-22.9868, -43.2040, 300, 2.6], [-22.9550, -43.1668, 150, 2.4], [-22.9480, -43.1935, 200, 2], [-22.9690, -43.1850, 330, 1.8]
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, crowds, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
