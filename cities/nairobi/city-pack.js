import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from '../open-city/pack.js';
import { dayOf } from '../open-city/lighting.js';
import { fleet, streets, finishes, suburbs } from '../open-city/pacific.js';
import { marketStall, coffeeCart } from '../open-city/furniture.js';
import { scenic, orbit } from '../open-city/scenic.js';
import { GEO } from './js/geodata.js';
import { buildLandmarks } from './js/landmarks.js';

const vehicles = fleet({
  title: 'NAIROBI TAXI', emblem: 'NBO', paint: 0xf5f4e9, stripe: 0xffc51b,
  plates: ['KDG 307T', 'KCA 815D', 'KDK 372Z', 'KDM 586A', 'KBS 226X'],
  buses: [[0x2474a1, 0xffcf32, 0xecf3ed], [0x258453, 0xf4c125, 0xece3bd], [0x993537, 0xffca3f, 0x14181d]],
  routes: [['46', 'Kawangware'], ['23', 'Westlands'], ['33', 'Embakasi'], ['111', 'Ngong'], ['11', 'Pangani'], ['24', 'Karen'], ['36', 'Dandora'], ['9', 'Eastleigh']]
});
vehicles.plates.rear = 0xf6cb29;
const shops = ['Duka', 'Chai', 'Mandazi', 'Kinyozi', 'Nyama Choma', 'Market', 'Bookshop', 'Bureau', 'Matunda', 'Wakala', 'Coffee', 'Tailor', 'Dawa', 'Bakery', 'Salon', 'Hardware'].map((name) => [name, name]);
const lighting = dayOf(
  { golden: [12, 282], midday: [72, 7], twilight: [-5, 284], midnight: [-71, 179] }, [[12, 97], [66, 173]],
  { golden: { fogColor: 0xe1b997 }, midday: { skyTop: 0x2365b0, fogDensity: 0.00012 }, twilight: { skyHorizon: 0xd77d60 } }
);
const looks = {
  palettes: { ...finishes, brickShare: 0.43, pitchedShare: 0.65, airConditioners: 0.12, block: [0xb97553, 0xe3cca6, 0xa48c79, 0xd1c7ac] },
  street: streets('#176345', ['raintree', 'evergreen', 'plane', 'raintree', 'palm'], 0.74, [
    { geometry: marketStall, share: 0.045, half: 1.1, height: 2.4, styles: { midrise: 0.12, 'glass-towers': 0.01 } },
    { geometry: coffeeCart, share: 0.015, half: 0.9, height: 2.8, styles: { offices: 0.035 } }
  ]),
  outline: {
    ...suburbs, green: 0.59, density: 0.5,
    coasts: [[[-1.51, 36.58], [-1.04, 36.58], [-1.04, 37.07], [-1.51, 37.07]]],
    house: { height: [4, 12], width: [10, 20], depth: [8, 15] },
    clusters: [[-1.266, 36.798, 790, 91, 0.44], [-1.29, 36.775, 1050, 62, 0.44]]
  }
};
const cameras = (project) => [
  ...FOLLOW_CAMERAS,
  scenic(project, { id: 'square', name: 'City Square', fov: 45, from: [-1.29005, 36.82195, 128], to: [-1.288727, 36.82305, 53] }),
  scenic(project, { id: 'hill', name: 'Upper Hill', fov: 50, from: [-1.2973, 36.815, 239], to: [-1.300017, 36.813216, 179] }),
  scenic(project, { id: 'park', name: 'Across Uhuru Park', fov: 44, from: [-1.2902, 36.8156, 128], to: [-1.287, 36.821, 91] }),
  orbit(project, { id: 'drone', name: 'Auto drone', fov: 48, around: [-1.288727, 36.82305], radius: 560, height: 310, look: 85 })
];

export const CITY_PACK = createOpenCity({
  geodata: GEO, buildLandmarks, vehicles, shops, cameras, lighting, looks,
  flight: { from: [-1.292, 36.819], toward: [-1.288727, 36.82305], altitude: 216 },
  crowds: [[-1.2823, 36.8191, 320, 3.2], [-1.2919, 36.8286, 360, 3], [-1.2887, 36.8231, 350, 2.3]]
});
