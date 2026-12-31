import { skyDirection as skyDirectionFrom } from '../../../engine/render/lighting.js';

// The sun over Singapore (1.3° N) near the March equinox: straight up at noon and straight down into the west at dusk,
// through the haze of the tropics. The world's -z axis points 31.8° east of true north (tools/city/build.mjs).
const GRID_BEARING = 31.8;
const skyDirection = (elevation, bearing) => skyDirectionFrom(elevation, bearing, GRID_BEARING);

export const TIME_PRESETS = {
  golden: {
    id: 'golden',
    sunDir: skyDirection(17, 270), // 18:00
    lightColor: 0xffc489, lightIntensity: 5.3,
    hemiSky: 0xb4c6dc, hemiGround: 0xb0926a, hemiIntensity: 1.5,
    skyTop: 0x2f6297, skyHorizon: 0xf0d6b4,
    fogColor: 0xe0c8ad, fogDensity: 0.00021,
    interiorGlow: 0.44, roadWetness: 0.18, envIntensity: 0.58,
    mieCoefficient: 0.028, cloudCoverage: 0.46, cloudDensity: 0.42, skyExposure: 0.19, nightFactor: 0,
    glowZenith: 0x33466c, glowHorizon: 0x5e5a62
  },
  midday: {
    id: 'midday',
    sunDir: skyDirection(80, 95), // 12:25
    lightColor: 0xfff6ea, lightIntensity: 6.7,
    hemiSky: 0xb6d8f4, hemiGround: 0x9d9a78, hemiIntensity: 2.236,
    skyTop: 0x2a6bb0, skyHorizon: 0xcfe4f2,
    fogColor: 0xcbdfee, fogDensity: 0.00017,
    interiorGlow: 0.24, roadWetness: 0.04, envIntensity: 0.744,
    mieCoefficient: 0.021, cloudCoverage: 0.44, cloudDensity: 0.44, skyExposure: 0.098, nightFactor: 0,
    glowZenith: 0x0a1422, glowHorizon: 0x39434c
  },
  twilight: {
    id: 'twilight',
    sunDir: skyDirection(-5, 270), // 19:30
    moonDir: skyDirection(9, 92),
    lightColor: 0x8cb0e8, lightIntensity: 0,
    hemiSky: 0x4f6fa8, hemiGround: 0x6a5648, hemiIntensity: 1.3,
    skyTop: 0x12264e, skyHorizon: 0xc4746a,
    fogColor: 0x3a3f58, fogDensity: 0.0003,
    interiorGlow: 1.25, roadWetness: 0.42, envIntensity: 0.5,
    mieCoefficient: 0.021, cloudCoverage: 0.46, cloudDensity: 0.44, skyExposure: 6, nightFactor: 0,
    glowZenith: 0x243b70, glowHorizon: 0x35405f
  },
  midnight: {
    id: 'midnight',
    sunDir: skyDirection(-40, 285),
    moonDir: skyDirection(48, 110),
    lightColor: 0x8cb0e8, lightIntensity: 0.6,
    hemiSky: 0x3d3d48, hemiGround: 0x3a3032, hemiIntensity: 0.85,
    skyTop: 0x10141d, skyHorizon: 0x40352c,
    fogColor: 0x1c1a18, fogDensity: 0.0002,
    interiorGlow: 1.55, roadWetness: 0.5, envIntensity: 0.34,
    mieCoefficient: 0.026, cloudCoverage: 0.3, cloudDensity: 0.3, skyExposure: 0.022, nightFactor: 1,
    glowZenith: 0x181b22, glowHorizon: 0x5a4d42
  }
};
