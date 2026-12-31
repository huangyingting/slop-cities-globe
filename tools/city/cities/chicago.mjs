// Chicago: the Loop under its elevated railway, the river, the Magnificent Mile, Navy Pier and Grant Park, from OpenStreetMap
export default {
  id: 'chicago',
  name: 'Chicago',
  short: 'CHI',
  origin: { lat: 41.8820, lon: -87.6278, label: 'State and Madison' },
  bearing: 0,
  detail: [41.8540, -87.6640, 41.9170, -87.6000],
  margin: 0.003,
  sidewalk: 4,
  strip: 4,
  driveSide: 'right',
  railways: ['subway'],
  heights: true,
  districts: [
    { name: 'The Loop', at: [41.8820, -87.6290], r: 720, style: 'chicagoschool' },
    { name: 'Wacker Drive', at: [41.8815, -87.6362], r: 420, style: 'glass-towers' },
    { name: 'River North', at: [41.8915, -87.6330], r: 560, style: 'brick' },
    { name: 'Magnificent Mile', at: [41.8945, -87.6243], r: 420, style: 'glass-towers' },
    { name: 'Streeterville', at: [41.8925, -87.6175], r: 480, style: 'glass-towers' },
    { name: 'New Eastside', at: [41.8862, -87.6195], r: 420, style: 'glass-towers' },
    { name: 'Printers Row', at: [41.8735, -87.6290], r: 420, style: 'chicagoschool' },
    { name: 'South Loop', at: [41.8680, -87.6280], r: 430, style: 'housing' },
    { name: 'Fulton Market', at: [41.8855, -87.6460], r: 420, style: 'brick' },
    { name: 'West Loop', at: [41.8790, -87.6440], r: 430, style: 'offices' },
    { name: 'Gold Coast', at: [41.9000, -87.6280], r: 430, style: 'midrise' }
  ],
  places: [
    { id: 'state', name: 'State Street', sub: 'The Loop', at: [41.8820, -87.6278] },
    { id: 'bean', name: 'Cloud Gate', sub: 'Millennium Park', at: [41.88266, -87.62330], view: [41.8827, -87.6245] },
    { id: 'willis', name: 'Willis Tower', sub: 'The Loop', at: [41.87888, -87.63591], view: [41.8800, -87.6340] },
    { id: 'marina', name: 'Marina City', sub: 'River North', at: [41.88795, -87.62875], view: [41.8866, -87.6278] },
    { id: 'wrigley', name: 'Wrigley Building', sub: 'Michigan Avenue Bridge', at: [41.88955, -87.62475], view: [41.8875, -87.6245] },
    { id: 'hancock', name: 'John Hancock Center', sub: 'Magnificent Mile', at: [41.89880, -87.62290], view: [41.8968, -87.6241] },
    { id: 'pier', name: 'Navy Pier', sub: 'Streeterville', at: [41.89160, -87.60750], view: [41.8917, -87.6125] },
    { id: 'wabash', name: 'Under the L', sub: 'Wabash Avenue', at: [41.8800, -87.6261] },
    { id: 'fountain', name: 'Buckingham Fountain', sub: 'Grant Park', at: [41.87579, -87.61894], view: [41.8757, -87.6203] },
    { id: 'theatre', name: 'Chicago Theatre', sub: 'State Street', at: [41.88540, -87.62755], view: [41.8848, -87.6279] },
    { id: 'printers', name: 'Printers Row', sub: 'Dearborn Street', at: [41.8735, -87.6292] }
  ],
  trees: { shape: 'locust', shapes: { Gleditsia: 'locust', Ulmus: 'elm', Platanus: 'plane', Acer: 'plane', Quercus: 'plane', Tilia: 'elm', needleleaved: 'conifer' } },
  landmarks: [
    { id: 'willis', at: [41.87873, -87.63596], r: 56 },
    { id: 'hancock', at: [41.89880, -87.62290], r: 44 },
    { id: 'marina', at: [41.88808, -87.62882], r: 48 },
    { id: 'wrigley', at: [41.88966, -87.62480], r: 40 },
    { id: 'wheel', at: [41.89170, -87.60747], r: 20 },
    { id: 'bean', at: [41.88266, -87.62330], r: 16 },
    { id: 'theatre', at: [41.88541, -87.62730], r: 26 }
  ],
  labels: [
    { name: 'LAKE MICHIGAN', at: [41.8820, -87.6090], kind: 1 },
    { name: 'CHICAGO RIVER', at: [41.8884, -87.6200], kind: 1 },
    { name: 'GRANT PARK', at: [41.8740, -87.6200], kind: 0 }
  ]
};
