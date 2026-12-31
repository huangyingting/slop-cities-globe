import { skyDirection as skyDirectionFrom } from '../../../engine/render/lighting.js';

// The sun and moon sit where they really are over New York (40.7° N) on one day in late May / mid-July, when the
// low evening sun lines up with the cross streets ("Manhattanhenge"). The street grid, and with it the world's -z
// axis, points 29° east of true north.
const GRID_BEARING = 29.02;
const skyDirection = (elevation, bearing) => skyDirectionFrom(elevation, bearing, GRID_BEARING);

const TIME_PRESETS = {
  golden: {
    id: 'golden',
    sunDir: skyDirection(6, 299), // 19:50, straight down the cross streets
    lightColor: 0xffbb78, // the sun through 9 air masses
    lightIntensity: 5.0,
    hemiSky: 0x9abbe6,
    hemiGround: 0xc88a62, // Warm terracotta / limestone upward canyon bounce
    hemiIntensity: 1.48,
    skyTop: 0x2c568c,
    skyHorizon: 0xebd1b5,
    fogColor: 0xdcc5ae,
    fogDensity: 0.00024,
    interiorGlow: 0.48,
    roadWetness: 0.28,
    envIntensity: 0.54,
    mieCoefficient: 0.03, // the evening haze
    cloudCoverage: 0.36,
    cloudDensity: 0.38,
    skyExposure: 0.25,
    nightFactor: 0.0,
    glowZenith: 0x46588c, // the low sun's multiply scattered blue, without which the sky away from it turns teal
    glowHorizon: 0x7c7489
  },
  midday: {
    id: 'midday',
    sunDir: skyDirection(71, 180), // solar noon, 12:57
    lightColor: 0xfff5e8,
    lightIntensity: 6.6,
    hemiSky: 0xaad2ff,
    hemiGround: 0xb89678, // Warm sunlit masonry & pavement bounce
    hemiIntensity: 2.18,
    skyTop: 0x225ea8,
    skyHorizon: 0xc8dff5,
    fogColor: 0xc6dcf2,
    fogDensity: 0.00018,
    interiorGlow: 0.24,
    roadWetness: 0.08,
    envIntensity: 0.719,
    mieCoefficient: 0.02, // the clearest air of the day
    cloudCoverage: 0.32,
    cloudDensity: 0.35,
    skyExposure: 0.098,
    nightFactor: 0.0,
    glowZenith: 0x0a1422,
    glowHorizon: 0x39434c
  },
  twilight: {
    id: 'twilight',
    sunDir: skyDirection(-5, 305), // 20:55, civil twilight: no direct sunlight, only the sky
    moonDir: skyDirection(8, 125), // the full moon rising
    lightColor: 0x8cb0e8,
    lightIntensity: 0.0, // moonlight is lost in the twilight
    hemiSky: 0x4c6ca8,
    hemiGround: 0x6e5048,
    hemiIntensity: 1.3,
    skyTop: 0x102248,
    skyHorizon: 0xb86b6c,
    fogColor: 0x353c58,
    fogDensity: 0.00032,
    interiorGlow: 1.25,
    roadWetness: 0.55,
    envIntensity: 0.5,
    mieCoefficient: 0.02, // a narrower glow over the set sun
    cloudCoverage: 0.40,
    cloudDensity: 0.42,
    skyExposure: 6.0,
    nightFactor: 0.0,
    glowZenith: 0x22386e, // the twilight blue
    glowHorizon: 0x2e3a5e
  },
  midnight: {
    id: 'midnight',
    sunDir: skyDirection(-20, 335), // 23:00
    moonDir: skyDirection(22, 165), // a full moon, low in the south
    lightColor: 0x8cb0e8,
    lightIntensity: 0.5, // faint next to the street lights
    hemiSky: 0x3b3a44, // the light-polluted sky
    hemiGround: 0x382e36,
    hemiIntensity: 0.72,
    skyTop: 0x10131a,
    skyHorizon: 0x3a3029,
    fogColor: 0x1a1816,
    fogDensity: 0.0002, // the city's lights carry for kilometres
    interiorGlow: 1.55,
    roadWetness: 0.62,
    envIntensity: 0.30,
    mieCoefficient: 0.025,
    cloudCoverage: 0.22,
    cloudDensity: 0.25,
    skyExposure: 0.022,
    nightFactor: 1.0, // no sunlit sky at all, only the city's glow
    glowZenith: 0x15171d,
    glowHorizon: 0x524840
  }
};

export { TIME_PRESETS };
