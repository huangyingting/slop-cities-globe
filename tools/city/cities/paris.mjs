// Paris: the Seine from the Eiffel Tower to Notre-Dame, the Champs-Élysées, the Louvre and the Opéra, from OpenStreetMap
export default {
  id: 'paris',
  name: 'Paris',
  short: 'PAR',
  origin: { lat: 48.8656, lon: 2.3216, label: 'Concorde' },
  bearing: 0,
  surveyed: true,
  detail: [48.8500, 2.2880, 48.8755, 2.3530],
  margin: 0.003,
  sidewalk: 4.4,
  strip: 4,
  driveSide: 'right',
  districts: [
    { name: 'Champs-Élysées', at: [48.8705, 2.3060], r: 640, style: 'haussmann' },
    { name: 'Chaillot', at: [48.8660, 2.2930], r: 520, style: 'haussmann' },
    { name: 'Eiffel', at: [48.8570, 2.2980], r: 620, style: 'haussmann' },
    { name: 'Invalides', at: [48.8570, 2.3120], r: 620, style: 'haussmann' },
    { name: 'Saint-Germain', at: [48.8545, 2.3300], r: 620, style: 'haussmann' },
    { name: 'Quartier Latin', at: [48.8515, 2.3440], r: 520, style: 'oldtown' },
    { name: 'Madeleine', at: [48.8705, 2.3240], r: 460, style: 'haussmann' },
    { name: 'Opéra', at: [48.8720, 2.3330], r: 460, style: 'haussmann' },
    { name: 'Louvre', at: [48.8630, 2.3360], r: 460, style: 'haussmann' },
    { name: 'Les Halles', at: [48.8625, 2.3460], r: 420, style: 'oldtown' },
    { name: 'Le Marais', at: [48.8590, 2.3560], r: 460, style: 'oldtown' },
    { name: 'Île de la Cité', at: [48.8545, 2.3470], r: 300, style: 'haussmann' }
  ],
  places: [
    { id: 'eiffel', name: 'Eiffel Tower', sub: 'Champ de Mars', at: [48.85837, 2.29448], view: [48.8620, 2.2890] },
    { id: 'arc', name: 'Arc de Triomphe', sub: 'Champs-Élysées', at: [48.87379, 2.29503], view: [48.8718, 2.3010] },
    { id: 'champs', name: 'Champs-Élysées', sub: '8e', at: [48.8700, 2.3070] },
    { id: 'concorde', name: 'Place de la Concorde', sub: '8e', at: [48.8656, 2.3212] },
    { id: 'louvre', name: 'The Louvre', sub: '1er', at: [48.8611, 2.3358] },
    { id: 'opera', name: 'Palais Garnier', sub: '9e', at: [48.87197, 2.33160], view: [48.8700, 2.3323] },
    { id: 'invalides', name: 'Les Invalides', sub: '7e', at: [48.8550, 2.3125], view: [48.8590, 2.3130] },
    { id: 'notredame', name: 'Notre-Dame', sub: 'Île de la Cité', at: [48.85296, 2.34990], view: [48.8535, 2.3460] },
    { id: 'stgermain', name: 'Saint-Germain-des-Prés', sub: '6e', at: [48.8539, 2.3334] },
    { id: 'rivoli', name: 'Rue de Rivoli', sub: '1er', at: [48.8640, 2.3310] }
  ],
  trees: { shape: 'plane', shapes: { Platanus: 'plane', Tilia: 'elm', Aesculus: 'elm', Acer: 'plane', Sophora: 'locust', Styphnolobium: 'locust', Prunus: 'locust', Fraxinus: 'locust' } },
  // Landmarks modelled by hand (cities/paris/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'eiffel', at: [48.85837, 2.29448], r: 75 },
    { id: 'arc', at: [48.87379, 2.29503], r: 32 },
    { id: 'notredame', at: [48.85296, 2.34990], r: 58 },
    { id: 'notredame-west-front', at: [48.85322, 2.34919], r: 28 },
    { id: 'pyramid', at: [48.86101, 2.33582], r: 20 },
    { id: 'obelisk', at: [48.86548, 2.32113], r: 8 },
    { id: 'dome', at: [48.85502, 2.31251], r: 26 }
  ],
  labels: [
    { name: 'LA SEINE', at: [48.8640, 2.3080], kind: 1 },
    { name: 'LA SEINE', at: [48.8585, 2.3385], kind: 1 },
    { name: 'RIVE DROITE', at: [48.8680, 2.3390], kind: 0 },
    { name: 'RIVE GAUCHE', at: [48.8530, 2.3220], kind: 0 }
  ]
};
