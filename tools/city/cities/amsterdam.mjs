// Amsterdam: the ring of canals from the Central Station to the museums, from OpenStreetMap
export default {
  id: 'amsterdam',
  name: 'Amsterdam',
  short: 'AMS',
  origin: { lat: 52.3731, lon: 4.8926, label: 'Dam Square' },
  bearing: 0,
  detail: [52.3545, 4.8680, 52.3830, 4.9140],
  margin: 0.0025,
  sidewalk: 2.4,
  strip: 2,
  driveSide: 'right',
  lowBridges: true,
  railways: ['rail'],
  districts: [
    { name: 'Centrum', at: [52.3731, 4.8926], r: 420, style: 'canal' },
    { name: 'De Wallen', at: [52.3735, 4.8985], r: 420, style: 'canal' },
    { name: 'Jordaan', at: [52.3745, 4.8815], r: 560, style: 'canal' },
    { name: 'Grachtengordel', at: [52.3680, 4.8865], r: 620, style: 'canal' },
    { name: 'Rembrandtplein', at: [52.3660, 4.8965], r: 420, style: 'canal' },
    { name: 'Nieuwmarkt', at: [52.3715, 4.9010], r: 380, style: 'canal' },
    { name: 'Stationseiland', at: [52.3785, 4.8995], r: 420, style: 'offices' },
    { name: 'Plantage', at: [52.3670, 4.9080], r: 420, style: 'amsterdamschool' },
    { name: 'De Pijp', at: [52.3570, 4.8930], r: 560, style: 'amsterdamschool' },
    { name: 'Oud-West', at: [52.3655, 4.8710], r: 520, style: 'amsterdamschool' },
    { name: 'Weesperzijde', at: [52.3590, 4.9060], r: 560, style: 'amsterdamschool' },
    { name: 'Museumkwartier', at: [52.3590, 4.8810], r: 520, style: 'amsterdamschool' }
  ],
  places: [
    { id: 'dam', name: 'Dam Square', sub: 'Centrum', at: [52.3731, 4.8926], view: [52.3727, 4.8937] },
    { id: 'palace', name: 'Royal Palace', sub: 'Dam', at: [52.37315, 4.89140], view: [52.3729, 4.8932] },
    { id: 'centraal', name: 'Centraal Station', sub: 'Stationsplein', at: [52.37880, 4.90030], view: [52.3770, 4.8990] },
    { id: 'westerkerk', name: 'Westerkerk', sub: 'Prinsengracht', at: [52.37445, 4.88385], view: [52.3752, 4.8848] },
    { id: 'jordaan', name: 'Jordaan', sub: 'Bloemgracht', at: [52.3735, 4.8800] },
    { id: 'herengracht', name: 'Golden Bend', sub: 'Herengracht', at: [52.3661, 4.8905] },
    { id: 'rijks', name: 'Rijksmuseum', sub: 'Museumplein', at: [52.35998, 4.88520], view: [52.3617, 4.8862] },
    { id: 'leidse', name: 'Leidseplein', sub: 'Centrum', at: [52.3641, 4.8828] },
    { id: 'munt', name: 'Muntplein', sub: 'Centrum', at: [52.3669, 4.8932] },
    { id: 'magere', name: 'Skinny Bridge', sub: 'Amstel', at: [52.36362, 4.90245], view: [52.3645, 4.9010] },
    { id: 'nieuwmarkt', name: 'Nieuwmarkt', sub: 'De Waag', at: [52.3727, 4.9003] }
  ],
  trees: { shape: 'elm', shapes: { Ulmus: 'elm', Tilia: 'elm', Platanus: 'plane', Acer: 'plane', Quercus: 'plane', Robinia: 'locust', Prunus: 'locust', Pinus: 'conifer', needleleaved: 'conifer' } },
  landmarks: [
    { id: 'palace', at: [52.37315, 4.89140], r: 30 },
    { id: 'monument', at: [52.37281, 4.89372], r: 14 },
    { id: 'centraal', at: [52.37880, 4.90030], r: 40 },
    { id: 'westerkerk', at: [52.37445, 4.88385], r: 24 },
    { id: 'rijks', at: [52.35998, 4.88520], r: 60 }
  ],
  labels: [
    { name: 'IJ', at: [52.3815, 4.9010], kind: 1 },
    { name: 'AMSTEL', at: [52.3640, 4.9022], kind: 1 }
  ]
};
