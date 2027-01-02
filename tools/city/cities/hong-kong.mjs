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
    { id: 'clocktower', at: [22.2936, 114.1695], r: 9 },
    { id: 'mosque', at: [22.29873, 114.17172], r: 28, hide: [149352980, 184759923, 184759925, 1190004932, 1190004933, 1190004934, 1190004935, 1190004936, 1214381506, 1214381507, 1201734146, 1214023421, 1214023422, 1214023423, 1214592047, 1215826049, 1215819534] }
  ],
  // Calibrated street-front facades along Nathan Road (Tsim Sha Tsui: Salisbury Road to Jordan Road), keyed by OSM element id.
  // Sources: architectural records & public reference photography of each named building along Nathan Road TST.
  facades: [
    // South end (Salisbury Rd to Peking Rd): Peninsula, Sheraton, Kowloon Hotel, Prestige Tower, Alpha House, Imperial Hotel
    { ids: ['w120833435', 'w710488207'], colour: '#e6dec8', finish: 'stone', year: 1928, shop: false }, // The Peninsula Hong Kong (1928 neoclassical main block)
    { ids: ['w152073879'], colour: '#e4dcc6', finish: 'stone', year: 1994, shop: false }, // The Peninsula Tower
    { ids: ['w124697432'], colour: '#dfd4be', finish: 'stone', year: 1974, shop: true }, // Sheraton Hong Kong Hotel & Towers
    { ids: ['w184759391', 'w1170462812'], colour: '#5c4d3e', finish: 'glass', shop: true }, // The Kowloon Hotel (bronze reflective curtain wall)
    { ids: ['w693488261'], colour: '#4d687d', finish: 'glass', shop: true }, // Prestige Tower
    { ids: ['w693488260'], colour: '#dbd0bc', finish: 'tile', shop: true }, // Alpha House
    { ids: ['w254652609', 'w254652852'], colour: '#dcd7cb', finish: 'tile', shop: true }, // Imperial Hotel
    // Golden Mile core (Peking Rd to Haiphong Rd): Chungking Mansions, Holiday Inn, iSQUARE, Mirador, Harilela, TST Mansion
    { ids: ['w39315991'], colour: '#c8c4ba', finish: 'tile', shop: true }, // Chungking Mansions podium
    { ids: ['w223292956', 'w223292961', 'w223292965', 'w223292968', 'w223292970'], colour: '#d3cfc5', finish: 'tile', year: 1961 }, // Chungking Mansions Blocks A-E
    { ids: ['w254652838', 'w239949284'], colour: '#c8b69b', finish: 'stone', year: 1975, shop: true }, // Holiday Inn Golden Mile
    { ids: ['r15829461', 'w777727202', 'w777727203', 'w777727204'], colour: '#4a7392', finish: 'glass', shop: true }, // iSQUARE
    { ids: ['r15622416', 'r3411932', 'r15622415'], colour: '#e3d7b9', finish: 'tile', year: 1959, shop: true }, // Mirador Mansion
    { ids: ['w403223209'], colour: '#ced6d1', finish: 'tile', shop: true }, // Harilela Mansion
    { ids: ['w693480856', 'w1170462818'], colour: '#ddd0ba', finish: 'tile', shop: true }, // Tsim Sha Tsui Mansion
    { ids: ['w1170462817'], colour: '#c9d2ce', finish: 'tile', shop: true }, // Manson House
    // Kowloon Mosque & Park Lane corridor (Haiphong Rd to Kimberley Rd): Majestic, HSBC TST, Comfort, Burlington, Milton, Park Lane, The ONE, The Mira & Mira Place
    { ids: ['w254652882'], colour: '#c8d2c6', finish: 'tile', shop: true }, // Majestic House
    { ids: ['w693073871', 'w693073872'], colour: '#82939e', finish: 'glass', shop: true }, // HSBC Building Tsim Sha Tsui
    { ids: ['w693073873'], colour: '#dfd4bf', finish: 'tile', shop: true }, // Comfort Building
    { ids: ['w693073874'], colour: '#d5b9ac', finish: 'tile', shop: true }, // Burlington Arcade / House
    { ids: ['w693073875'], colour: '#bcc8d0', finish: 'tile', shop: true }, // Milton Mansion
    { ids: ['w205701348', 'w205701383', 'w205701353'], colour: '#f2f0e9', finish: 'arcade', height: 9.2, shop: true }, // Park Lane Shopper's Boulevard (white 2-storey colonnaded arcade)
    { ids: ['r21003835', 'w693077265', 'w1530819049', 'w693077266'], colour: '#243544', finish: 'glass', shop: true }, // The ONE
    { ids: ['w693077264', 'w335583391'], colour: '#463d33', finish: 'glass', shop: true }, // The Mira Hong Kong & Mira Place 2
    { ids: ['w51256967', 'w1593905321', 'w184943296'], colour: '#72899b', finish: 'glass', shop: true }, // Mira Place 1 & Tower A
    // Heritage & North TST to Jordan Rd: Former Kowloon British School (AMO), St. Andrew's Church, Pacific Mansion, Chuang's London Plaza, Prudential
    { ids: ['w692802859'], colour: '#9a4332', finish: 'brick', year: 1902, roof: 'hipped', roofColour: '#6a4638', shop: false }, // Former Kowloon British School (AMO)
    { ids: ['w692802846'], colour: '#984738', finish: 'brick', year: 1906, roof: 'gabled', roofColour: '#544a44', shop: false }, // St. Andrew's Church
    { ids: ['w692802842', 'w692802851'], colour: '#e4ded1', finish: 'stone', shop: false }, // St. Andrew's Life & Christian Centres
    { ids: ['w492823978'], colour: '#cfd8d2', finish: 'tile', shop: true }, // Pacific Mansion
    { ids: ['w684424430'], colour: '#e2d6bc', finish: 'tile', shop: true }, // Good Results Building
    { ids: ['w685207071'], colour: '#c8ccd2', finish: 'tile', shop: true }, // A. Kun Lock Building
    { ids: ['w692603093'], colour: '#27494b', finish: 'glass', shop: true }, // Chuang's London Plaza
    { ids: ['w692806440', 'w692806433'], colour: '#557082', finish: 'glass', shop: true }, // HSH Kowloon Centre
    { ids: ['w692806437'], colour: '#d5cfc3', finish: 'stone', shop: true }, // Far East Consortium Building
    { ids: ['w692810727', 'w1273577855'], colour: '#ded4be', finish: 'stone', shop: true } // Prudential Centre & Hotel
  ],
  labels: [
    { name: 'VICTORIA HARBOUR', at: [22.2890, 114.1665], kind: 1 },
    { name: 'HONG KONG ISLAND', at: [22.2752, 114.1690], kind: 0 },
    { name: 'KOWLOON', at: [22.3095, 114.1745], kind: 0 }
  ]
};
