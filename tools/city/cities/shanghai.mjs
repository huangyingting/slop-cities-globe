// Shanghai: the Bund and the old city, Nanjing Road to People's Square, and Lujiazui across the Huangpu, from OpenStreetMap
export default {
  id: 'shanghai',
  name: 'Shanghai',
  short: 'SHA',
  origin: { lat: 31.2390, lon: 121.4857, label: 'The Bund' },
  bearing: 0,
  detail: [31.2010, 121.4420, 31.2620, 121.5230],
  margin: 0.003,
  sidewalk: 3.6,
  strip: 4,
  driveSide: 'right',
  heights: true,
  fillGaps: true,
  districts: [
    { name: 'The Bund', at: [31.2400, 121.4852], r: 440, style: 'bund' },
    { name: 'South Bund', at: [31.2345, 121.4865], r: 440, style: 'bund' },
    { name: 'Lujiazui', at: [31.23910, 121.49810], r: 760, style: 'glass-towers' },
    { name: 'Century Avenue', at: [31.23110, 121.50760], r: 620, style: 'glass-towers' },
    { name: 'Nanjing Road', at: [31.23860, 121.47310], r: 430, style: 'bund' },
    { name: 'Huangpu', at: [31.23460, 121.47710], r: 360, style: 'bund' },
    { name: "People's Square", at: [31.23260, 121.46760], r: 430, style: 'offices' },
    { name: 'Old City', at: [31.22660, 121.48610], r: 620, style: 'lilong' },
    { name: 'Yuyuan', at: [31.23060, 121.48760], r: 260, style: 'lilong' },
    { name: 'Xintiandi', at: [31.22330, 121.47010], r: 420, style: 'lilong' },
    { name: 'Huaihai Road', at: [31.22610, 121.46360], r: 360, style: 'offices' },
    { name: 'Suzhou Creek', at: [31.24710, 121.47260], r: 460, style: 'lilong' },
    { name: 'Hongkou', at: [31.24990, 121.48360], r: 420, style: 'bund' },
    { name: 'Dongchang Road', at: [31.22960, 121.50110], r: 430, style: 'housing' },
    { name: 'Dongjiadu', at: [31.22160, 121.49410], r: 420, style: 'housing' },
    { name: 'Jingan', at: [31.23760, 121.46160], r: 420, style: 'offices' }
  ],
  places: [
    { id: 'bund', name: 'The Bund', sub: 'Zhongshan East 1st Road', at: [31.23900, 121.48575] },
    { id: 'pearl', name: 'Oriental Pearl Tower', sub: 'Lujiazui', at: [31.24194, 121.49517], view: [31.2404, 121.4962] },
    { id: 'towers', name: 'Shanghai Tower', sub: 'Lujiazui', at: [31.23562, 121.50127], view: [31.2385, 121.4990] },
    { id: 'nanjing', name: 'Nanjing Road', sub: 'Huangpu', at: [31.2375, 121.4760] },
    { id: 'square', name: "People's Square", sub: 'Huangpu', at: [31.23161, 121.46955] },
    { id: 'yuyuan', name: 'Yu Garden', sub: 'Old City', at: [31.22866, 121.48742], view: [31.2275, 121.4875] },
    { id: 'waibaidu', name: 'Garden Bridge', sub: 'Suzhou Creek', at: [31.24531, 121.48574], view: [31.2437, 121.4857] },
    { id: 'xintiandi', name: 'Xintiandi', sub: 'French Concession', at: [31.22278, 121.46853] },
    { id: 'huaihai', name: 'Huaihai Road', sub: 'French Concession', at: [31.2222, 121.4655] },
    { id: 'oldcity', name: 'Old City', sub: 'Fuxing East Road', at: [31.2230, 121.4850] },
    { id: 'suzhou', name: 'Suzhou Creek', sub: 'Sihang Warehouse', at: [31.24303, 121.47183] }
  ],
  trees: { shape: 'plane', shapes: { Platanus: 'plane', Cinnamomum: 'evergreen', Ginkgo: 'locust', Magnolia: 'evergreen', needleleaved: 'conifer', broadleaved: 'plane' } },
  // Landmarks modelled by hand (cities/shanghai/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'pearl', at: [31.24194, 121.49517], r: 52 },
    { id: 'tower', at: [31.23562, 121.50127], r: 56 },
    { id: 'swfc', at: [31.23658, 121.50304], r: 34 },
    { id: 'jinmao', at: [31.23725, 121.50142], r: 36 },
    { id: 'customs', at: [31.23862, 121.48544], r: 18 },
    { id: 'hsbc', at: [31.23812, 121.48540], r: 26 },
    { id: 'heroes', at: [31.24428, 121.48696], r: 14 },
    { id: 'teahouse', at: [31.22866, 121.48742], r: 10 }
  ],
  labels: [
    { name: 'HUANGPU RIVER', at: [31.23810, 121.48910], kind: 1 },
    { name: 'SUZHOU CREEK', at: [31.24610, 121.47560], kind: 1 },
    { name: "PEOPLE'S PARK", at: [31.23510, 121.46460], kind: 0 }
  ]
};
