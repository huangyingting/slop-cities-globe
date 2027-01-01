export default {
  id: 'bangkok', name: 'Bangkok', short: 'BKK',
  origin: { lat: 13.74, lon: 100.548, label: 'Sukhumvit Road' },
  detail: [13.717, 100.52, 13.758, 100.573],
  margin: 0.002, sidewalk: 3.4, strip: 4, driveSide: 'left',
  railways: ['light_rail', 'subway', 'monorail'],
  trees: { shape: 'evergreen', shapes: { Ficus: 'raintree', Arecaceae: 'palm' } },
  districts: [
    { name: 'Siam', at: [13.746, 100.534], r: 700, style: 'glass-towers' },
    { name: 'Silom', at: [13.724, 100.53], r: 900, style: 'glass-towers' },
    { name: 'Asok', at: [13.737, 100.56], r: 800, style: 'offices' },
    { name: 'Pratunam', at: [13.753, 100.54], r: 520, style: 'shophouses' }
  ],
  places: [
    { id: 'maha', name: 'King Power Mahanakhon', at: [13.723355, 100.528224], view: [13.724, 100.531] },
    { id: 'baiyoke', name: 'Baiyoke Tower II', at: [13.754552, 100.540399] },
    { id: 'asok', name: 'Asok BTS Station', at: [13.737037, 100.560379] },
    { id: 'siam', name: 'Siam Square', at: [13.745, 100.534] },
    { id: 'lumpini', name: 'Lumphini Park', at: [13.73, 100.54] },
    { id: 'erawan', name: 'Erawan Shrine', at: [13.74429, 100.54039] }
  ],
  landmarks: [
    { id: 'asok', hide: [157656702] },
    { id: 'baiyoke', at: [13.754552, 100.540399], r: 27 },
    { id: 'erawan', at: [13.74429, 100.54039], r: 5 }
  ]
};
