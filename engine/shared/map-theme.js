// The look of every city's map & minimap: paper, like the interface around it

/** The interface's typeface, whose name is only known at runtime (lib/fonts.ts) */
export const mapFont = () => {
  const face = getComputedStyle(document.documentElement).getPropertyValue('--font-text-face').trim();
  return `${face ? `${face}, ` : ''}system-ui, sans-serif`;
};

export const MAP_THEME = {
  water: '#a8d4f0',
  land: '#e6eaed',
  landEdge: '#d3dade',
  islands: '#d6e6cd',
  islandsEdge: '#bcd3b0',
  piers: '#d4dade',
  streets: '#ffffff',
  shore: '#8fb9d4',
  park: '#bfe0b2',
  parkEdge: '#a5cf97',
  block: '#dde2e6',
  blockEdge: '#cbd2d8',
  lawn: '#acd69d',
  drive: '#d9e8cf',
  transverse: '#cadfc0',
  pond: '#9bcbea',
  pondEdge: '#7fb6da',
  sand: '#f0e2b8',
  buildings: ['#cfd5da', '#c3cad0', '#b5bdc5'],
  buildingEdge: '#aeb7bf',
  landmarkFill: 'rgba(255, 200, 30, 0.35)',
  landmarkEdge: '#d29e00',
  mainRoads: '#ffffff',
  highway: '#ffc81e',
  bridge: '#f0b400',
  route: '#ff5a1f',
  search: '#1b6fcf',
  halo: 'rgba(255, 255, 255, 0.92)'
};
export const MAP_INK = { strong: '#12161c', road: '#4a5561', highway: '#7a5800', area: 'rgba(60, 74, 88, 0.6)', sea: 'rgba(27, 95, 150, 0.7)', traffic: 'rgba(18, 22, 28, 0.42)' };
