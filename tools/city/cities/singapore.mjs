// Singapore: the Central Area — the CBD & Marina Bay, Chinatown & Tanjong Pagar, the Civic District, Bugis & Kampong
// Glam, Little India, Orchard, River Valley, Tiong Bahru — from OpenStreetMap
export default {
  id: 'singapore',
  name: 'Singapore',
  short: 'SG',
  origin: { lat: 1.28405, lon: 103.85143, label: 'Raffles Place' },
  bearing: 'auto', // no city-wide grid: the frame turns to the streets' dominant direction
  detail: [1.262, 103.822, 1.318, 103.878], // south, west, north, east
  margin: 0.005, // degrees fetched beyond the detail box so its edge blocks are whole
  sidewalk: 5, // property line in from the curb (m)
  strip: 6, // waterfront strip kept clear of blocks (m in from the shore)
  driveSide: 'left',
  // Building styles by neighbourhood: a block takes the style of the nearest centre within its radius (m). Styles:
  // glass-towers, offices, shophouses, housing, midrise, lowrise (cities/open-city/buildings.js); elsewhere a mix
  districts: [
    { name: 'Raffles Place', at: [1.2840, 103.8514], r: 450, style: 'glass-towers' },
    { name: 'Marina Bay Financial Centre', at: [1.2793, 103.8540], r: 450, style: 'glass-towers' },
    { name: 'Shenton Way', at: [1.2770, 103.8480], r: 450, style: 'offices' },
    { name: 'Chinatown', at: [1.2836, 103.8443], r: 380, style: 'shophouses' },
    { name: 'Tanjong Pagar', at: [1.2780, 103.8430], r: 300, style: 'shophouses' },
    { name: 'Boat Quay', at: [1.2868, 103.8494], r: 130, style: 'shophouses' },
    { name: 'Clarke Quay', at: [1.2895, 103.8460], r: 200, style: 'lowrise' },
    { name: 'Civic District', at: [1.2925, 103.8515], r: 400, style: 'midrise' },
    { name: 'Bugis', at: [1.3000, 103.8556], r: 380, style: 'offices' },
    { name: 'Kampong Glam', at: [1.3023, 103.8590], r: 280, style: 'shophouses' },
    { name: 'Little India', at: [1.3066, 103.8518], r: 500, style: 'shophouses' },
    { name: 'Orchard', at: [1.3040, 103.8318], r: 650, style: 'offices' },
    { name: 'River Valley', at: [1.2935, 103.8370], r: 650, style: 'housing' },
    { name: 'Robertson Quay', at: [1.2905, 103.8400], r: 300, style: 'housing' },
    { name: 'Tiong Bahru', at: [1.2850, 103.8300], r: 450, style: 'midrise' },
    { name: 'Outram', at: [1.2790, 103.8380], r: 350, style: 'housing' },
    { name: 'Lavender', at: [1.3080, 103.8630], r: 500, style: 'housing' }
  ],
  // Teleport destinations & landmarks (arrivals snap to the nearest street)
  places: [
    { id: 'gardens', name: 'Gardens by the Bay', sub: 'Marina South', at: [1.2820, 103.8638], view: [1.28051, 103.86705] },
    { id: 'mbs', name: 'Marina Bay Sands', sub: 'Bayfront', at: [1.2834, 103.8607], view: [1.28071, 103.85824] },
    { id: 'merlion', name: 'Merlion Park', sub: 'Marina Bay', at: [1.2868, 103.8545], view: [1.2862, 103.8533] },
    { id: 'raffles', name: 'Raffles Place', sub: 'Downtown Core', at: [1.2840, 103.8514] },
    { id: 'flyer', name: 'Singapore Flyer', sub: 'Marina Centre', at: [1.2894, 103.8631], view: [1.29159, 103.863] },
    { id: 'esplanade', name: 'Esplanade', sub: 'Marina Bay', at: [1.2897, 103.8555], view: [1.29136, 103.8559] },
    { id: 'clarkequay', name: 'Clarke Quay', sub: 'Singapore River', at: [1.2884, 103.8465] },
    { id: 'chinatown', name: 'Chinatown', sub: 'Outram', at: [1.2836, 103.8443] },
    { id: 'orchard', name: 'Orchard Road', sub: 'Orchard', at: [1.3040, 103.8318] },
    { id: 'littleindia', name: 'Little India', sub: 'Rochor', at: [1.3066, 103.8518] },
    { id: 'kampongglam', name: 'Kampong Glam', sub: 'Rochor', at: [1.3023, 103.8590] }
  ],
  // Trees: NParks' inventory (Trees.sg © National Parks Board) as collected by cheeaun/sgtreesdata, each tree at its
  // place with its estimated height; its family picks the crown's shape (engine/shared/trees.js), the rest are `shape`
  trees: {
    source: 'sgtreesdata',
    url: 'https://raw.githubusercontent.com/cheeaun/sgtreesdata/master/data/trees.csv',
    families: 'https://raw.githubusercontent.com/cheeaun/sgtreesdata/master/data/families-species.json',
    credit: 'Trees.sg © National Parks Board, via cheeaun/sgtreesdata',
    shape: 'evergreen',
    shapes: { 'Fabaceae (Leguminosae)': 'raintree', Lythraceae: 'weeping', Bignoniaceae: 'weeping', 'Arecaceae (Palmae)': 'palm' }
  },
  // Landmarks modelled by hand (cities/singapore/js/landmarks.js) instead of standing as their OpenStreetMap outlines: the
  // buildings and parts they replace (way ids) are left out of GEO.buildings
  landmarks: [
    // the three hotel towers and the SkyPark (the podium, lobbies & Shoppes stand as mapped)
    { id: 'mbs', name: 'Marina Bay Sands', hide: [116800998, 116801004, 172307472, 172307471] },
    // the wheel, mapped as 29 slices of building:part and a footprint on the ground (the terminal stands as mapped)
    { id: 'flyer', name: 'Singapore Flyer', hide: [230082125, 492119925, 492119928, 492119930, 492119932, 492119933, 492119935, 492119937,
      492119939, 492119940, 492119942, 492119944, 492119946, 492119948, 492119949, 492119951, 492119953, 492119954, 492119956,
      492119958, 492119959, 492119961, 492119963, 492119964, 492119966, 492119968, 492119969, 492119971, 492119973, 492119974] },
    // the Supertrees of Supertree Grove & the Silver Garden, each mapped as a stack of rings (its pad, trunk & canopy)
    { id: 'supertrees', name: 'Supertrees', hide: [
      172288947, 681695775, 681695776, 681695777, 681695778, 172288948, 681695792, 681695793, 681695794,
      172288950, 572839871, 572839872, 572839873, 572839874, 572839875, 172288952, 681693634, 681693635,
      681693636, 681693637, 172288953, 681695799, 681695800, 681695801, 681695802, 172288955, 681695795,
      681695796, 681695797, 681695798, 172288956, 681695779, 681695780, 681695782, 172288958, 681695804,
      681695806, 681695808, 681695810, 172288975, 681695783, 681695784, 681695785, 681695786, 572839866,
      572839867, 572839868, 572839869, 572839870, 572839876, 572839877, 572839878, 572839879, 572839880,
      572839881, 591619300, 591619301, 591619302, 681695787, 681695788, 681695789, 681695790] },
    // the Esplanade's two shells (the podium, annexe & outdoor theatre stand as mapped)
    { id: 'esplanade', name: 'Esplanade', hide: [256163011, 256163012] }
  ],
  // Map labels: 0 regions, 1 waters, 2 neighbourhoods (the districts above are labelled too)
  labels: [
    { name: 'MARINA BAY', at: [1.2860, 103.8575], kind: 1 },
    { name: 'SINGAPORE RIVER', at: [1.2878, 103.8475], kind: 1 },
    { name: 'KALLANG BASIN', at: [1.3030, 103.8710], kind: 1 },
    { name: 'SINGAPORE STRAIT', at: [1.2640, 103.8640], kind: 1 },
    { name: 'MARINA SOUTH', at: [1.2740, 103.8620], kind: 2 },
    { name: 'MARINA EAST', at: [1.2880, 103.8720], kind: 2 }
  ]
};
