import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { bateauMouche } from '../open-city/boats.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';
import { TIME_PRESETS } from './js/lighting.js';
import { palettes, street, outline } from './js/looks.js';

const LED = ['#1c1c1c', '#ffb01c'];
const BLUE_LIGHT = [0x0f3c9a, 0x286eff];
const vehicles = {
  labels: { car: 'Taxi parisien' },
  // Any dark saloon, with a light that is green when it is free
  taxi: { body: 'saloon', roofBox: '#a8f5b4', ink: '#12351d', box: { width: 0.44, height: 0.15, depth: 0.17 }, paints: [0x111418, 0x23282e, 0x111418, 0xb9bfc4, 0x1b2740], player: 0x111418, badge: null, numbers: ['TAXI', 'TAXI'] },
  boroTaxis: false,
  pickups: false,
  police: { stripe: 0x1f3f9c, pin: 0xc8242c, lights: [BLUE_LIGHT, BLUE_LIGHT] },
  plates: {
    region: '',
    bus: { plate: 0xf2f2ee, ink: 0x15171a },
    rows: ['GK-482-TX', 'FB-917-LM', 'HD-305-QR', 'EA-661-ZN', 'GR-248-PC'].map((label) => ({ bg: '#f4f4f0', fg: '#15171a', label }))
  },
  playerTaxi: {
    door: { bg: '#111418', ink: '#eceade', emblem: '', title: 'TAXI PARISIEN', lines: ['N° 7948', 'PARIS · AÉROPORTS'] },
    plate: { bg: '#f4f4f0', ink: '#15171a', top: '', number: 'GK-482-TX', bottom: '' }
  },
  bus: {
    bikeRack: false,
    plain: [{ body: 0xeef1ec, stripe: 0x43b39a, ribbon: 0x43b39a }],
    routes: [
      ['42', 'HÔPITAL POMPIDOU', ...LED], ['63', 'GARE DE LYON', ...LED], ['69', 'CHAMP DE MARS', ...LED], ['72', 'PONT DE SAINT-CLOUD', ...LED],
      ['80', 'MAIRIE DU 18e', ...LED], ['87', 'INVALIDES', ...LED], ['92', 'PORTE DE CHAMPERRET', ...LED], ['95', 'MONTPARNASSE', ...LED]
    ]
  }
};

const shops = [
  ['BOULANGERIE', 'PAIN'], ['CAFÉ DE LA PLACE', 'CAFÉ'], ['BRASSERIE', 'BIÈRES'], ['FROMAGERIE', 'FROMAGE'], ['LIBRAIRIE', 'LIVRES'], ['PHARMACIE', 'PHARMA'],
  ['PÂTISSERIE', 'GÂTEAUX'], ['CAVE À VINS', 'VINS'], ['FLEURISTE', 'FLEURS'], ['TABAC PRESSE', 'TABAC'], ['BISTROT', 'BISTROT'], ['CHOCOLATIER', 'CACAO'],
  ['PARFUMERIE', 'PARFUM'], ['CRÊPERIE', 'CRÊPES'], ['ANTIQUITÉS', 'ANTIQUE'], ['BOUCHERIE', 'VIANDES']
];

const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'eiffel', name: 'Eiffel Tower', fov: 56, from: [48.8620, 2.2885, 26], to: [48.8584, 2.2945, 130], sway: 10 }),
  scenic(project, { id: 'seine', name: 'The Seine', fov: 50, from: [48.8640, 2.3165, 9], to: [48.8620, 2.2960, 70], sway: 6 }),
  scenic(project, { id: 'notredame', name: 'Notre-Dame', fov: 48, from: [48.85355, 2.34764, 26], to: [48.85296, 2.34990, 36], sway: 3 }),
  scenic(project, { id: 'champs', name: 'Champs-Élysées', fov: 44, from: [48.8662, 2.3190, 34], to: [48.8736, 2.2954, 26], sway: 4 }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 50, around: [48.8625, 2.3130], radius: 1300, height: 380, look: 40 })
];

// Between the Pont de l'Alma and the Pont des Invalides, which are too low for it
const boats = [
  { model: bateauMouche, speed: 3, count: 1, path: [[48.8636, 2.3034], [48.86368, 2.3055], [48.86372, 2.3075], [48.86368, 2.3084], [48.8635, 2.3081], [48.86345, 2.3055], [48.86348, 2.3036]] }
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, vehicles, shops, cameras, boats, lighting: TIME_PRESETS, looks: { palettes, street, outline }, buildLandmarks
});
