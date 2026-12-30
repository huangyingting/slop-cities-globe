// London: Westminster, the West End and the South Bank to the City and Tower Bridge, from OpenStreetMap
export default {
  id: 'london',
  name: 'London',
  short: 'LDN',
  origin: { lat: 51.5080, lon: -0.1100, label: 'South Bank' },
  bearing: 0,
  detail: [51.4980, -0.1440, 51.5190, -0.0700],
  margin: 0.003,
  sidewalk: 4,
  strip: 5,
  driveSide: 'left',
  districts: [
    { name: 'Westminster', at: [51.5005, -0.1300], r: 600, style: 'stone' },
    { name: 'St James’s', at: [51.5070, -0.1370], r: 460, style: 'stone' },
    { name: 'Mayfair', at: [51.5110, -0.1440], r: 520, style: 'terraces' },
    { name: 'Soho', at: [51.5135, -0.1340], r: 420, style: 'terraces' },
    { name: 'Covent Garden', at: [51.5120, -0.1230], r: 420, style: 'terraces' },
    { name: 'Bloomsbury', at: [51.5185, -0.1260], r: 460, style: 'terraces' },
    { name: 'Holborn', at: [51.5165, -0.1130], r: 460, style: 'stone' },
    { name: 'South Bank', at: [51.5050, -0.1130], r: 520, style: 'offices' },
    { name: 'Bankside', at: [51.5060, -0.0980], r: 460, style: 'brick' },
    { name: 'Southwark', at: [51.5010, -0.0970], r: 560, style: 'brick' },
    { name: 'London Bridge', at: [51.5040, -0.0850], r: 420, style: 'offices' },
    { name: 'St Paul’s', at: [51.5140, -0.0990], r: 420, style: 'stone' },
    { name: 'City of London', at: [51.5135, -0.0840], r: 520, style: 'glass-towers' },
    { name: 'Tower Hill', at: [51.5100, -0.0750], r: 340, style: 'offices' },
    { name: 'Whitechapel', at: [51.5165, -0.0715], r: 420, style: 'brick' }
  ],
  places: [
    { id: 'bigben', name: 'Big Ben', sub: 'Westminster', at: [51.50072, -0.12462], view: [51.5010, -0.1215] },
    { id: 'eye', name: 'London Eye', sub: 'South Bank', at: [51.50332, -0.11955], view: [51.5034, -0.1165] },
    { id: 'trafalgar', name: 'Trafalgar Square', sub: 'Charing Cross', at: [51.5080, -0.1281] },
    { id: 'piccadilly', name: 'Piccadilly Circus', sub: 'West End', at: [51.5101, -0.1340] },
    { id: 'palace', name: 'The Mall', sub: 'St James’s', at: [51.5045, -0.1350] },
    { id: 'covent', name: 'Covent Garden', sub: 'West End', at: [51.5117, -0.1240] },
    { id: 'stpauls', name: 'St Paul’s Cathedral', sub: 'City of London', at: [51.51383, -0.09835], view: [51.5139, -0.1035] },
    { id: 'gherkin', name: 'The Gherkin', sub: 'City of London', at: [51.51447, -0.08030], view: [51.5128, -0.0812] },
    { id: 'shard', name: 'The Shard', sub: 'London Bridge', at: [51.50450, -0.08650], view: [51.5025, -0.0900] },
    { id: 'towerbridge', name: 'Tower Bridge', sub: 'Tower Hill', at: [51.50548, -0.07536], view: [51.5020, -0.0778] },
    { id: 'southbank', name: 'Waterloo', sub: 'South Bank', at: [51.5040, -0.1120] }
  ],
  trees: { shape: 'plane', shapes: { Platanus: 'plane', Tilia: 'elm', Acer: 'plane', Prunus: 'locust', Betula: 'locust', Quercus: 'plane', Fraxinus: 'locust' } },
  // Landmarks modelled by hand (cities/london/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'bigben', at: [51.50072, -0.12462], r: 10 },
    { id: 'eye', at: [51.50332, -0.11955], r: 40 },
    { id: 'shard', at: [51.50450, -0.08650], r: 34 },
    { id: 'gherkin', at: [51.51447, -0.08030], r: 32 },
    { id: 'stpauls', at: [51.51383, -0.09835], r: 56 },
    { id: 'towerbridge', at: [51.50548, -0.07536], r: 62 }
  ],
  labels: [
    { name: 'RIVER THAMES', at: [51.5075, -0.1175], kind: 1 },
    { name: 'RIVER THAMES', at: [51.5085, -0.0900], kind: 1 },
    { name: 'WEST END', at: [51.5145, -0.1290], kind: 0 }
  ]
};
