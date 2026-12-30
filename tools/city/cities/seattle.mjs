// Seattle: downtown, from Queen Anne, Fremont and Lake Union to the stadiums, Capitol Hill and the Central District, from
// OpenStreetMap
export default {
  id: 'seattle',
  name: 'Seattle',
  short: 'SEA',
  origin: { lat: 47.6085, lon: -122.3355, label: 'Downtown' },
  bearing: 0, // the downtown grids turn three ways; the frame stays north up
  detail: [47.590, -122.370, 47.645, -122.306],
  margin: 0.004,
  sidewalk: 4.6,
  strip: 5,
  driveSide: 'right',
  elevation: { source: 'terrarium', zoom: 15, credit: 'US Geological Survey 3DEP, via Mapzen terrain tiles' },
  districts: [
    { name: 'Downtown', at: [47.6075, -122.3350], r: 620, style: 'glass-towers' },
    { name: 'Denny Triangle', at: [47.6155, -122.3375], r: 480, style: 'glass-towers' },
    { name: 'South Lake Union', at: [47.6225, -122.3370], r: 600, style: 'offices' },
    { name: 'Belltown', at: [47.6145, -122.3470], r: 480, style: 'housing' },
    { name: 'Pike Place', at: [47.6095, -122.3415], r: 200, style: 'brick' },
    { name: 'Pioneer Square', at: [47.6010, -122.3330], r: 380, style: 'brick' },
    { name: 'International District', at: [47.5980, -122.3240], r: 420, style: 'brick' },
    { name: 'First Hill', at: [47.6090, -122.3240], r: 520, style: 'midrise' },
    { name: 'Capitol Hill', at: [47.6200, -122.3210], r: 800, style: 'houses' },
    { name: 'Lower Queen Anne', at: [47.6245, -122.3570], r: 480, style: 'midrise' },
    { name: 'Queen Anne', at: [47.6300, -122.3560], r: 420, style: 'houses' },
    { name: 'Stadium District', at: [47.5930, -122.3330], r: 520, style: 'warehouses' }
  ],
  places: [
    { id: 'needle', name: 'Space Needle', sub: 'Seattle Center', at: [47.6205, -122.3493], view: [47.62092, -122.35362] },
    { id: 'market', name: 'Pike Place Market', sub: 'Downtown', at: [47.60895, -122.34055], view: [47.60798, -122.33923] },
    { id: 'columbia', name: 'Columbia Center', sub: 'Downtown', at: [47.6046, -122.3306], view: [47.60116, -122.33027] },
    { id: 'pioneer', name: 'Pioneer Square', sub: 'Pioneer Square', at: [47.6021, -122.3339] },
    { id: 'wheel', name: 'Great Wheel', sub: 'Waterfront', at: [47.6062, -122.3425], view: [47.6071, -122.34098] },
    { id: 'spheres', name: 'The Spheres', sub: 'Denny Triangle', at: [47.6157, -122.3393], view: [47.61646, -122.33794] },
    { id: 'lakeunion', name: 'Lake Union Park', sub: 'South Lake Union', at: [47.6265, -122.3365] },
    { id: 'capitolhill', name: 'Capitol Hill', sub: 'Pike/Pine', at: [47.6140, -122.3200] },
    { id: 'lumen', name: 'Lumen Field', sub: 'Stadium District', at: [47.5952, -122.3316], view: [47.59813, -122.33159] },
    { id: 'chinatown', name: 'International District', sub: 'Hing Hay Park', at: [47.5985, -122.3243] }
  ],
  // Mapped trees, by genus (or leaf type) to a crown's shape (engine/shared/trees.js)
  trees: {
    shape: 'elm',
    shapes: {
      Platanus: 'plane', Acer: 'plane', Liquidambar: 'plane', Quercus: 'plane', Gleditsia: 'locust', Fraxinus: 'locust', Prunus: 'locust',
      Ginkgo: 'locust', Ulmus: 'elm', Zelkova: 'elm', Tilia: 'elm', Pseudotsuga: 'conifer', Thuja: 'conifer', Tsuga: 'conifer', Pinus: 'conifer',
      Picea: 'conifer', Cedrus: 'conifer', Sequoia: 'conifer', Sequoiadendron: 'conifer', needleleaved: 'conifer'
    }
  },
  // Landmarks modelled by hand (cities/seattle/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'needle', at: [47.62051, -122.3493], r: 24 },
    { id: 'market', at: [47.60895, -122.3408], r: 26 },
    { id: 'columbia', at: [47.6046, -122.3306], r: 38 },
    { id: 'smith', at: [47.6019, -122.3318], r: 20 },
    { id: 'spheres', at: [47.61575, -122.33935], r: 34 },
    { id: 'lumen', at: [47.5952, -122.3316], r: 120 }
  ],
  labels: [
    { name: 'ELLIOTT BAY', at: [47.6060, -122.3530], kind: 1 },
    { name: 'LAKE UNION', at: [47.6300, -122.3365], kind: 1 }
  ]
};
