export default {
  id: 'toronto', name: 'Toronto', short: 'YYZ',
  origin: { lat: 43.65, lon: -79.383, label: 'Bay Street' },
  detail: [43.626, -79.412, 43.673, -79.352],
  margin: 0.003, sidewalk: 3.8, strip: 4, driveSide: 'right', heights: true,
  elevation: { source: 'terrarium', zoom: 15, sea: 76, credit: 'Mapzen terrain tiles' },
  trees: { shape: 'plane', shapes: { Pinus: 'conifer', Quercus: 'evergreen' } },
  districts: [
    { name: 'Financial District', at: [43.648, -79.381], r: 720, style: 'glass-towers' },
    { name: 'Entertainment District', at: [43.646, -79.391], r: 650, style: 'brick' },
    { name: 'Harbourfront', at: [43.64, -79.38], r: 850, style: 'glass-towers' },
    { name: 'Old Town', at: [43.651, -79.371], r: 680, style: 'brick' },
    { name: 'Yorkville', at: [43.67, -79.389], r: 680, style: 'glass-towers' }
  ],
  places: [
    { id: 'cn', name: 'CN Tower', at: [43.642565, -79.38712], view: [43.642508, -79.383389] },
    { id: 'dome', name: 'Rogers Centre', at: [43.641647, -79.389235] },
    { id: 'cityhall', name: 'City Hall', at: [43.653492, -79.383962], view: [43.6518, -79.3838] },
    { id: 'union', name: 'Union Station', at: [43.6453, -79.3806] },
    { id: 'market', name: 'St. Lawrence Market', at: [43.6487, -79.3715] },
    { id: 'harbour', name: 'Harbourfront Centre', at: [43.6388, -79.3817] }
  ],
  landmarks: [
    { id: 'cn', at: [43.642565, -79.38712], r: 28 },
    { id: 'dome', at: [43.641647, -79.389235], r: 101 },
    { id: 'cityhall', at: [43.653492, -79.383962], r: 56 }
  ],
  labels: [{ name: 'LAKE ONTARIO', at: [43.632, -79.381], kind: 1 }]
};
