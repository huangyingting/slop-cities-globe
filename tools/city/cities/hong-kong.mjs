// Hong Kong: both sides of Victoria Harbour, from Sheung Wan to Causeway Bay and from Tsim Sha Tsui to Mong Kok, from
// OpenStreetMap
export default {
  id: 'hong-kong',
  name: 'Hong Kong',
  short: 'HK',
  origin: { lat: 22.2970, lon: 114.1722, label: 'Nathan Road' },
  bearing: 0,
  detail: [22.2735, 114.1430, 22.3230, 114.1900],
  margin: 0.004,
  sidewalk: 3.6,
  strip: 4,
  driveSide: 'left',
  // (the model includes flyovers and slopes' trees: the lower heights around each point are the ground's)
  surveyed: true,
  elevation: { source: 'hk-dtm', sea: 4, percentile: 0.3, reach: 20, smooth: 2, credit: 'Lands Department, the Government of the Hong Kong SAR' },
  districts: [
    { name: 'Central', at: [22.2815, 114.1580], r: 520, style: 'glass-towers' },
    { name: 'Admiralty', at: [22.2790, 114.1650], r: 420, style: 'glass-towers' },
    { name: 'Sheung Wan', at: [22.2865, 114.1500], r: 480, style: 'tenements' },
    { name: 'Mid-Levels', at: [22.2790, 114.1510], r: 420, style: 'housing' },
    { name: 'Wan Chai', at: [22.2770, 114.1735], r: 480, style: 'tenements' },
    { name: 'Wan Chai North', at: [22.2815, 114.1745], r: 340, style: 'offices' },
    { name: 'Causeway Bay', at: [22.2800, 114.1840], r: 520, style: 'tenements' },
    { name: 'Tsim Sha Tsui', at: [22.2975, 114.1720], r: 520, style: 'tenements' },
    { name: 'Tsim Sha Tsui East', at: [22.2985, 114.1785], r: 420, style: 'offices' },
    { name: 'West Kowloon', at: [22.3035, 114.1615], r: 520, style: 'glass-towers' },
    { name: 'Hung Hom', at: [22.3060, 114.1870], r: 520, style: 'housing' },
    { name: 'Jordan', at: [22.3050, 114.1705], r: 380, style: 'tenements' },
    { name: 'Yau Ma Tei', at: [22.3125, 114.1705], r: 480, style: 'tenements' },
    { name: 'Mong Kok', at: [22.3195, 114.1700], r: 560, style: 'tenements' },
    { name: 'Ho Man Tin', at: [22.3140, 114.1800], r: 520, style: 'housing' }
  ],
  places: [
    { id: 'nathan', name: 'Nathan Road', sub: 'Tsim Sha Tsui', at: [22.2985, 114.1722] },
    { id: 'clocktower', name: 'Clock Tower & Star Ferry', sub: 'Tsim Sha Tsui', at: [22.2936, 114.1695], view: [22.2950, 114.1700] },
    { id: 'icc', name: 'International Commerce Centre', sub: 'West Kowloon', at: [22.3034, 114.1602], view: [22.3045, 114.1665] },
    { id: 'temple', name: 'Temple Street', sub: 'Yau Ma Tei', at: [22.3065, 114.1700] },
    { id: 'mongkok', name: 'Mong Kok', sub: 'Argyle Street', at: [22.3190, 114.1705] },
    { id: 'boc', name: 'Bank of China Tower', sub: 'Central', at: [22.2793, 114.1615], view: [22.2800, 114.1650] },
    { id: 'hsbc', name: 'Statue Square', sub: 'Central', at: [22.2808, 114.1598] },
    { id: 'ifc', name: 'International Finance Centre', sub: 'Central', at: [22.285296, 114.159276], view: [22.2836, 114.1560] },
    { id: 'sheungwan', name: 'Western Market', sub: 'Sheung Wan', at: [22.2872, 114.1503] },
    { id: 'wanchai', name: 'Hennessy Road', sub: 'Wan Chai', at: [22.2777, 114.1735] },
    { id: 'causeway', name: 'Causeway Bay', sub: 'Yee Wo Street', at: [22.2800, 114.1850] }
  ],
  trees: { shape: 'evergreen', shapes: { palm: 'palm', Ficus: 'raintree' } },
  // Landmarks modelled by hand (cities/hong-kong/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'boc', at: [22.2793, 114.1615], r: 34 },
    { id: 'ifc', at: [22.285296, 114.159276], r: 31, hide: [25589595] },
    { id: 'icc', at: [22.3034, 114.1602], r: 48 },
    { id: 'clocktower', at: [22.2936, 114.1695], r: 9 }
  ],
  labels: [
    { name: 'VICTORIA HARBOUR', at: [22.2890, 114.1665], kind: 1 },
    { name: 'HONG KONG ISLAND', at: [22.2752, 114.1690], kind: 0 },
    { name: 'KOWLOON', at: [22.3095, 114.1745], kind: 0 }
  ]
};
