export default {
  id: 'auckland', name: 'Auckland', short: 'AKL',
  origin: { lat: -36.8485, lon: 174.7633, label: 'Queen Street' },
  detail: [-36.871, 174.733, -36.818, 174.793],
  margin: 0.004, sidewalk: 3.8, strip: 4, driveSide: 'left',
  elevation: { source: 'terrarium', zoom: 15, credit: 'Mapzen terrain tiles' },
  heights: true,
  trees: { shape: 'evergreen', shapes: { Pinus: 'conifer', Platanus: 'plane', Arecaceae: 'palm' } },
  districts: [
    { name: 'City Centre', at: [-36.847, 174.765], r: 760, style: 'glass-towers' },
    { name: 'Wynyard Quarter', at: [-36.841, 174.755], r: 480, style: 'midrise' },
    { name: 'Ponsonby', at: [-36.854, 174.745], r: 1000, style: 'houses' },
    { name: 'Parnell', at: [-36.855, 174.781], r: 1000, style: 'houses' },
    { name: 'Freemans Bay', at: [-36.847, 174.749], r: 540, style: 'housing' }
  ],
  places: [
    { id: 'sky', name: 'Sky Tower', sub: 'Federal Street', at: [-36.84846, 174.76218], view: [-36.846717, 174.762241] },
    { id: 'ferry', name: 'Ferry Building', sub: 'Quay Street', at: [-36.842996, 174.766885], view: [-36.844, 174.7658] },
    { id: 'viaduct', name: 'Viaduct Harbour', sub: 'Waterfront', at: [-36.843, 174.762] },
    { id: 'bridge', name: 'Harbour Bridge', sub: 'Westhaven', at: [-36.835, 174.744] },
    { id: 'ponsonby', name: 'Ponsonby Road', sub: 'Ponsonby', at: [-36.853, 174.7456] },
    { id: 'museum', name: 'Auckland Museum', sub: 'Auckland Domain', at: [-36.86075, 174.77781] }
  ],
  landmarks: [
    { id: 'sky', at: [-36.84846, 174.76218], r: 15 },
    { id: 'ferry', at: [-36.842996, 174.766885], r: 24 },
    { id: 'museum', at: [-36.86075, 174.77781], r: 76 }
  ],
  labels: [{ name: 'WAITEMATA HARBOUR', at: [-36.831, 174.768], kind: 1 }]
};
