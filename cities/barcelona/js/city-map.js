import { CityMapSystem as MapSystem } from '../../../engine/city/city-map.js';
import { GEO } from './bcn-geodata.js';
import {
  ROADS,
  BLOCKS,
  CITY_LANDMARKS,
  LANDMARK_SITES,
  ISLAND_BOUNDS,
  getIslandBoundsAtZ,
  COASTLINE,
  METRO_LAND,
  lonLatToWorld,
  getLocationLabel,
  isTypingInField
} from './city-config.js';

// Barcelona's geography for the map. It faces the Eixample's grid north (up Passeig de Gràcia toward Collserola),
// about 45 degrees west of true north.

// Landmarks modelled by landmarks.js on their real OpenStreetMap lots (outlined in amber)
const MODELLED_LANDMARKS = [
  'Basílica de la Sagrada Família', 'Casa Batlló', 'Casa Milà', 'Torre Glòries', 'Arc de Triomf', 'Monument a Colom',
  'W Barcelona', 'Hotel Arts', 'Torre Mapfre', 'Catedral de la Santa Creu i Santa Eulàlia', 'Basílica de Santa Maria del Mar'
];

// District (0), sea & port (1) & neighbourhood (2) names at their real places
const AREA_LABELS = [
  ["L'EIXAMPLE", 2.1650, 41.3925, 0], ['CIUTAT VELLA', 2.1745, 41.3825, 0], ['SANT MARTÍ', 2.1990, 41.4030, 0], ['GRÀCIA', 2.1560, 41.4040, 0],
  ['SANTS-MONTJUÏC', 2.1450, 41.3700, 0], ['LES CORTS', 2.1270, 41.3860, 0], ['SARRIÀ-SANT GERVASI', 2.1300, 41.4020, 0],
  ['HORTA-GUINARDÓ', 2.1650, 41.4200, 0], ["L'HOSPITALET", 2.1150, 41.3650, 0],
  ['MAR MEDITERRÀNIA', 2.2050, 41.3750, 1], ['PORT VELL', 2.1830, 41.3730, 1], ['PORT DE BARCELONA', 2.1650, 41.3500, 1],
  ['EL RAVAL', 2.1680, 41.3800, 2], ['BARRI GÒTIC', 2.1760, 41.3830, 2], ['EL BORN', 2.1820, 41.3850, 2], ['LA BARCELONETA', 2.1900, 41.3790, 2],
  ['POBLENOU', 2.2000, 41.3990, 2], ['VILA OLÍMPICA', 2.1960, 41.3900, 2], ['SANT ANTONI', 2.1610, 41.3790, 2], ['POBLE-SEC', 2.1600, 41.3720, 2],
  ['MONTJUÏC', 2.1600, 41.3640, 2], ['LA SAGRADA FAMÍLIA', 2.1760, 41.4030, 2], ['FORT PIENC', 2.1840, 41.3950, 2],
  ["DRETA DE L'EIXAMPLE", 2.1690, 41.3940, 2], ["ESQUERRA DE L'EIXAMPLE", 2.1550, 41.3870, 2], ['SANTS', 2.1370, 41.3770, 2],
  ['VILA DE GRÀCIA', 2.1570, 41.4010, 2], ['EL CLOT', 2.1890, 41.4090, 2], ['DIAGONAL MAR', 2.2140, 41.4080, 2], ['COLLSEROLA', 2.1100, 41.4200, 2]
].map(([text, lon, lat, kind]) => {
  const p = lonLatToWorld(lon, lat);
  return [text, Math.round(p.x), Math.round(p.z), kind];
});

// Shorter map names for a few real street names
const LABEL_ALIAS = { 'Gran Via de les Corts Catalanes': 'Gran Via', 'Avinguda Diagonal': 'Diagonal' };

const sagrada = CITY_LANDMARKS.find((l) => l.id === 'sagrada');

const geography = {
  roads: ROADS,
  blocks: BLOCKS,
  landmarks: CITY_LANDMARKS,
  bounds: ISLAND_BOUNDS,
  getBoundsAtZ: getIslandBoundsAtZ,
  city: [COASTLINE],
  surroundings: METRO_LAND.length > 2 ? [METRO_LAND] : [],
  parks: GEO.parks,
  beaches: GEO.beaches,
  water: GEO.water,
  landmarkLots: MODELLED_LANDMARKS.map((name) => LANDMARK_SITES[name]?.ring).filter(Boolean),
  areaLabels: AREA_LABELS,
  roadAliases: LABEL_ALIAS,
  firstWaypoint: { x: sagrada.x, z: sagrada.z, name: 'Sagrada Família' },
  getLocationLabel,
  isTypingInField
};

class CityMapSystem extends MapSystem {
  constructor(options) {
    super({ ...options, geography });
  }
}

export { CityMapSystem };
