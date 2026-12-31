import { skyDirection } from '../../../engine/render/lighting.js';

// The sun over Seattle (47.6° N) in early September, with the clear, cool air and long evenings of the northwest. The
// world's -z axis is true north.
export const TIME_PRESETS = {
  golden: {
    id: 'golden',
    sunDir: skyDirection(12, 267, 0), // 18:25, over the Olympics
    lightColor: 0xffc188, lightIntensity: 5.2,
    hemiSky: 0xa7bfdf, hemiGround: 0xa38c72, hemiIntensity: 1.45,
    skyTop: 0x2c5c93, skyHorizon: 0xf0d3b0,
    fogColor: 0xd9c4ad, fogDensity: 0.00013,
    interiorGlow: 0.45, roadWetness: 0.3, envIntensity: 0.56,
    mieCoefficient: 0.024, cloudCoverage: 0.42, cloudDensity: 0.4, skyExposure: 0.21, nightFactor: 0,
    glowZenith: 0x3a4d78, glowHorizon: 0x66626e
  },
  midday: {
    id: 'midday',
    sunDir: skyDirection(49, 182, 0), // 13:10
    lightColor: 0xfff3e2, lightIntensity: 6.3,
    hemiSky: 0xb2d2f2, hemiGround: 0x9d9682, hemiIntensity: 2.139,
    skyTop: 0x2566ad, skyHorizon: 0xcce0f0,
    fogColor: 0xc9dbea, fogDensity: 0.00011,
    interiorGlow: 0.25, roadWetness: 0.12, envIntensity: 0.719,
    mieCoefficient: 0.016, cloudCoverage: 0.4, cloudDensity: 0.42, skyExposure: 0.098, nightFactor: 0,
    glowZenith: 0x0a1422, glowHorizon: 0x39434c
  },
  twilight: {
    id: 'twilight',
    sunDir: skyDirection(-5, 286, 0),
    moonDir: skyDirection(8, 108, 0),
    lightColor: 0x8cb0e8, lightIntensity: 0,
    hemiSky: 0x4a6ba8, hemiGround: 0x625048, hemiIntensity: 1.28,
    skyTop: 0x102349, skyHorizon: 0xb96f6c,
    fogColor: 0x343c5a, fogDensity: 0.00022,
    interiorGlow: 1.25, roadWetness: 0.55, envIntensity: 0.5,
    mieCoefficient: 0.019, cloudCoverage: 0.42, cloudDensity: 0.42, skyExposure: 6, nightFactor: 0,
    glowZenith: 0x22386e, glowHorizon: 0x2f3b60
  },
  midnight: {
    id: 'midnight',
    sunDir: skyDirection(-30, 330, 0),
    moonDir: skyDirection(30, 165, 0),
    lightColor: 0x8cb0e8, lightIntensity: 0.55,
    hemiSky: 0x3a3b46, hemiGround: 0x363032, hemiIntensity: 0.78,
    skyTop: 0x0f131b, skyHorizon: 0x382f2a,
    fogColor: 0x191817, fogDensity: 0.00016,
    interiorGlow: 1.55, roadWetness: 0.65, envIntensity: 0.32,
    mieCoefficient: 0.022, cloudCoverage: 0.28, cloudDensity: 0.28, skyExposure: 0.022, nightFactor: 1,
    glowZenith: 0x15181f, glowHorizon: 0x4c443d
  }
};
