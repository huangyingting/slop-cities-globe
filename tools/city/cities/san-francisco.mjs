// San Francisco: downtown and the hills around it, from the Embarcadero and Fisherman's Wharf to Alamo Square and SoMa,
// from OpenStreetMap
export default {
  id: 'san-francisco',
  name: 'San Francisco',
  short: 'SF',
  origin: { lat: 37.7936, lon: -122.4110, label: 'Nob Hill' },
  bearing: 0,
  detail: [37.7715, -122.4400, 37.8095, -122.3880],
  margin: 0.003,
  sidewalk: 3.6,
  strip: 5,
  driveSide: 'right',
  elevation: { source: 'terrarium', zoom: 15, credit: 'US Geological Survey 3DEP, via Mapzen terrain tiles' },
  districts: [
    { name: 'Financial District', at: [37.7935, -122.4000], r: 560, style: 'glass-towers' },
    { name: 'Embarcadero', at: [37.7955, -122.3950], r: 380, style: 'offices' },
    { name: 'South Beach', at: [37.7870, -122.3925], r: 520, style: 'glass-towers' },
    { name: 'SoMa', at: [37.7790, -122.4030], r: 760, style: 'warehouses' },
    { name: 'Union Square', at: [37.7880, -122.4075], r: 380, style: 'offices' },
    { name: 'Chinatown', at: [37.7945, -122.4065], r: 320, style: 'brick' },
    { name: 'North Beach', at: [37.8005, -122.4100], r: 440, style: 'victorian' },
    { name: 'Telegraph Hill', at: [37.8025, -122.4055], r: 320, style: 'victorian' },
    { name: 'Nob Hill', at: [37.7930, -122.4150], r: 440, style: 'midrise' },
    { name: 'Russian Hill', at: [37.8010, -122.4190], r: 520, style: 'victorian' },
    { name: 'Fisherman’s Wharf', at: [37.8075, -122.4160], r: 420, style: 'lowrise' },
    { name: 'Tenderloin', at: [37.7840, -122.4145], r: 420, style: 'brick' },
    { name: 'Civic Center', at: [37.7795, -122.4185], r: 420, style: 'offices' },
    { name: 'Pacific Heights', at: [37.7925, -122.4350], r: 700, style: 'victorian' },
    { name: 'Western Addition', at: [37.7810, -122.4320], r: 760, style: 'victorian' },
    { name: 'Cow Hollow', at: [37.7980, -122.4350], r: 560, style: 'victorian' }
  ],
  places: [
    { id: 'lombard', name: 'Lombard Street', sub: 'Russian Hill', at: [37.8021, -122.4187], view: [37.8022, -122.4172] },
    { id: 'coit', name: 'Coit Tower', sub: 'Telegraph Hill', at: [37.80238, -122.40582], view: [37.8015, -122.4090] },
    { id: 'pyramid', name: 'Transamerica Pyramid', sub: 'Financial District', at: [37.79517, -122.40279], view: [37.7977, -122.4066] },
    { id: 'ferry', name: 'Ferry Building', sub: 'Embarcadero', at: [37.79554, -122.39345], view: [37.7940, -122.3965] },
    { id: 'chinatown', name: 'Chinatown', sub: 'Grant Avenue', at: [37.7945, -122.4066] },
    { id: 'california', name: 'California Street', sub: 'Nob Hill', at: [37.7918, -122.4095], view: [37.7922, -122.4065] },
    { id: 'union', name: 'Union Square', sub: 'Downtown', at: [37.7880, -122.4075] },
    { id: 'wharf', name: 'Fisherman’s Wharf', sub: 'Jefferson Street', at: [37.8080, -122.4155] },
    { id: 'hyde', name: 'Hyde Street', sub: 'Russian Hill', at: [37.8035, -122.4190], view: [37.8010, -122.4186] },
    { id: 'alamo', name: 'Painted Ladies', sub: 'Alamo Square', at: [37.7762, -122.4328], view: [37.7766, -122.4349] },
    { id: 'cityhall', name: 'City Hall', sub: 'Civic Center', at: [37.77927, -122.41924], view: [37.7793, -122.4165] }
  ],
  trees: {
    shape: 'locust',
    shapes: { Platanus: 'plane', Ficus: 'evergreen', Eucalyptus: 'evergreen', Cupressus: 'conifer', Hesperocyparis: 'conifer', Pinus: 'conifer', Sequoia: 'conifer', Washingtonia: 'palm', Phoenix: 'palm', palm: 'palm', needleleaved: 'conifer', Ulmus: 'elm', Acer: 'plane' }
  },
  // Landmarks modelled by hand (cities/san-francisco/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'pyramid', at: [37.79517, -122.40279], r: 26 },
    { id: 'coit', at: [37.80238, -122.40582], r: 10 },
    { id: 'ferry', at: [37.79554, -122.39345], r: 14 },
    { id: 'salesforce', at: [37.78977, -122.39690], r: 27 },
    { id: 'cityhall', at: [37.77927, -122.41924], r: 62 },
    { id: 'ladies', at: [37.77628, -122.43283], r: 26 }
  ],
  labels: [
    { name: 'SAN FRANCISCO BAY', at: [37.8070, -122.3950], kind: 1 }
  ]
};
