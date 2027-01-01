// Sydney: the city centre from Haymarket to The Rocks and Circular Quay, Kings Cross and Woolloomooloo, and Kirribilli
// and Milsons Point across the harbour, from OpenStreetMap
export default {
  id: 'sydney',
  name: 'Sydney',
  short: 'SYD',
  origin: { lat: -33.8675, lon: 151.2085, label: 'Martin Place' },
  bearing: 0,
  detail: [-33.8895, 151.1885, -33.8390, 151.2350],
  margin: 0.003,
  sidewalk: 3.6,
  strip: 4,
  driveSide: 'left',
  elevation: { source: 'ga-lidar', sea: 2, credit: 'Geoscience Australia, 5 m Digital Elevation Model from LiDAR (CC BY 4.0); surroundings: Mapzen terrain tiles' },
  districts: [
    { name: 'Circular Quay', at: [-33.8625, 151.2100], r: 380, style: 'glass-towers' },
    { name: 'The Rocks', at: [-33.8590, 151.2075], r: 360, style: 'sandstone' },
    { name: 'Millers Point', at: [-33.8585, 151.2030], r: 340, style: 'filigree' },
    { name: 'Barangaroo', at: [-33.8630, 151.2015], r: 360, style: 'glass-towers' },
    { name: 'Martin Place', at: [-33.8675, 151.2095], r: 480, style: 'glass-towers' },
    { name: 'Darling Harbour', at: [-33.8730, 151.1995], r: 480, style: 'offices' },
    { name: 'Town Hall', at: [-33.8735, 151.2070], r: 420, style: 'offices' },
    { name: 'Haymarket', at: [-33.8795, 151.2050], r: 460, style: 'brick' },
    { name: 'Darlinghurst', at: [-33.8785, 151.2165], r: 520, style: 'filigree' },
    { name: 'Woolloomooloo', at: [-33.8710, 151.2195], r: 460, style: 'filigree' },
    { name: 'Kings Cross', at: [-33.8740, 151.2235], r: 420, style: 'brick' },
    { name: 'Potts Point', at: [-33.8695, 151.2255], r: 460, style: 'midrise' },
    { name: 'Milsons Point', at: [-33.8465, 151.2115], r: 420, style: 'housing' },
    { name: 'Kirribilli', at: [-33.8480, 151.2170], r: 520, style: 'filigree' },
    { name: 'Pyrmont', at: [-33.8700, 151.1940], r: 460, style: 'housing' },
    { name: 'Ultimo', at: [-33.8790, 151.1985], r: 460, style: 'brick' },
    { name: 'Surry Hills', at: [-33.8850, 151.2120], r: 620, style: 'filigree' },
    { name: 'Paddington', at: [-33.8840, 151.2270], r: 620, style: 'filigree' },
    { name: 'North Sydney', at: [-33.8405, 151.2080], r: 420, style: 'glass-towers' }
  ],
  places: [
    { id: 'quay', name: 'Circular Quay', sub: 'City', at: [-33.8613, 151.2108], view: [-33.8641, 151.2101] },
    { id: 'opera', name: 'Sydney Opera House', sub: 'Bennelong Point', at: [-33.85680, 151.21530], view: [-33.8596, 151.2131] },
    { id: 'bridge', name: 'Harbour Bridge', sub: 'The Rocks', at: [-33.8523, 151.2108], view: [-33.8562, 151.2089] },
    { id: 'rocks', name: 'The Rocks', sub: 'George Street', at: [-33.8592, 151.2085] },
    { id: 'martin', name: 'Martin Place', sub: 'City', at: [-33.8678, 151.2093] },
    { id: 'tower', name: 'Sydney Tower', sub: 'Pitt Street', at: [-33.87045, 151.20893], view: [-33.8716, 151.2100] },
    { id: 'townhall', name: 'Town Hall', sub: 'George Street', at: [-33.8732, 151.2062] },
    { id: 'hydepark', name: 'Hyde Park', sub: 'City', at: [-33.8725, 151.2112] },
    { id: 'cross', name: 'Kings Cross', sub: 'Darlinghurst Road', at: [-33.8745, 151.2230] },
    { id: 'finger', name: 'Woolloomooloo', sub: 'Finger Wharf', at: [-33.8690, 151.2210] },
    { id: 'kirribilli', name: 'Kirribilli', sub: 'North Shore', at: [-33.8480, 151.2165] }
  ],
  trees: { shape: 'evergreen', shapes: { Ficus: 'raintree', Platanus: 'plane', Jacaranda: 'locust', Eucalyptus: 'evergreen', Araucaria: 'conifer', needleleaved: 'conifer', palm: 'palm', Phoenix: 'palm', Livistona: 'palm' } },
  // The Harbour Bridge is modelled, with its traffic (cities/sydney/js/landmarks.js): too high over the water for the map's streets
  withoutStreets: /Harbour Bridge|Bradfield Highway|Cahill Expressway|Warringah Freeway/,
  landmarks: [
    { id: 'opera', at: [-33.85680, 151.21530], r: 105 },
    { id: 'tower', at: [-33.87045, 151.20893], r: 14 },
    { id: 'bridge', at: [-33.85228, 151.21070], r: 60, hide: [156584778, 156584782, 156584787, 156584791, 156584795, 156584800, 156584805, 156584811, 156584815] },
    { id: 'pylonsouth', at: [-33.85454, 151.20928], r: 42 },
    { id: 'pylonnorth', at: [-33.85001, 151.21211], r: 42 }
  ],
  labels: [
    { name: 'SYDNEY HARBOUR', at: [-33.8550, 151.2210], kind: 1 },
    { name: 'DARLING HARBOUR', at: [-33.8660, 151.1985], kind: 1 },
    { name: 'ROYAL BOTANIC GARDEN', at: [-33.8635, 151.2165], kind: 0 }
  ]
};
