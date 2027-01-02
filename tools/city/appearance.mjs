// What OpenStreetMap says a building looks like: { colour, finish, roof, roofColour, year }
import { num } from './osm.mjs';

export const ROOFS = ['flat', 'gabled', 'hipped', 'pyramidal', 'dome', 'skillion'];
const ROOF_NAMES = {
  'half-hipped': 'hipped', side_hipped: 'hipped', equal_hipped: 'pyramidal', 'hipped-and-gabled': 'hipped', 'round hipped': 'hipped',
  mansard: 'hipped', gambrel: 'gabled', saltbox: 'gabled', quadruple_saltbox: 'gabled', cone: 'pyramidal', round: 'gabled'
};
// Finishes: 0 unknown, 1 stone, 2 brick, 3 render or paint, 4 glass, 5 metal, 6 ceramic tile, 7 colonnaded arcade
export const FINISHES = {
  stone: 1, sandstone: 1, marble: 1, limestone: 1, granite: 1, brick: 2, plaster: 3, concrete: 3, cement_block: 3, wood: 3,
  timber_framing: 3, pebbledash: 3, render: 3, glass: 4, mirror: 4, metal: 5, steel: 5,
  tile: 6, tiles: 6, ceramic: 6, ceramic_tiles: 6, mosaic: 6, arcade: 7
};
const NAMED = {
  white: '#f2f0ea', silver: '#c0c4c8', grey: '#8c8c8a', gray: '#8c8c8a', lightgrey: '#c4c4c0', lightgray: '#c4c4c0', darkgrey: '#5e6062',
  darkgray: '#5e6062', black: '#26282a', brown: '#7a5540', tan: '#c8ad86', beige: '#dfd2b8', cream: '#efe6cf', red: '#a2463a',
  maroon: '#6e2c2a', orange: '#c9793f', yellow: '#dcc073', green: '#5f7f63', teal: '#4d8583', blue: '#4f7196', pink: '#d8a9a4',
  gold: '#b8964a', purple: '#75618a'
};

function colour(value) {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (NAMED[v]) return NAMED[v];
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  return /^#[0-9a-f]{3}$/.test(v) ? `#${[...v.slice(1)].map((c) => c + c).join('')}` : null;
}

export function appearance(t) {
  const shape = t['roof:shape'];
  const year = num((t.start_date || '').slice(0, 4));
  return {
    colour: colour(t['building:colour'] || t['building:color']),
    finish: FINISHES[t['building:material']] || 0,
    roof: ROOFS.includes(shape) ? shape : ROOF_NAMES[shape] || null,
    roofColour: colour(t['roof:colour'] || t['roof:color']),
    year: year > 1700 && year < 2030 ? year : 0
  };
}
