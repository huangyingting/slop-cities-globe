import { skyDirection } from '../../engine/render/lighting.js';

// The times of a clear day, for cities whose world's -z axis is true north

const DAY = {
  golden: {
    lightColor: 0xffc083, lightIntensity: 5.2, hemiSky: 0xa5bcdf, hemiGround: 0xb08c6c, hemiIntensity: 1.75,
    skyTop: 0x2c5a92, skyHorizon: 0xeed2b2, fogColor: 0xdac5ae, fogDensity: 0.00017, interiorGlow: 0.46, roadWetness: 0.28, envIntensity: 0.55,
    mieCoefficient: 0.026, cloudCoverage: 0.38, cloudDensity: 0.4, skyExposure: 0.22, nightFactor: 0, glowZenith: 0x3e507c, glowHorizon: 0x6e6874
  },
  midday: {
    lightColor: 0xfff4e4, lightIntensity: 6.4, hemiSky: 0xb0d2f6, hemiGround: 0xaa957c, hemiIntensity: 2.15,
    skyTop: 0x2463ab, skyHorizon: 0xcadff2, fogColor: 0xc8dbec, fogDensity: 0.00013, interiorGlow: 0.25, roadWetness: 0.1, envIntensity: 0.72,
    mieCoefficient: 0.018, cloudCoverage: 0.36, cloudDensity: 0.38, skyExposure: 0.098, nightFactor: 0, glowZenith: 0x0a1422, glowHorizon: 0x39434c
  },
  twilight: {
    lightColor: 0x8cb0e8, lightIntensity: 0, hemiSky: 0x4b6ba8, hemiGround: 0x685048, hemiIntensity: 1.29,
    skyTop: 0x102349, skyHorizon: 0xb96e6c, fogColor: 0x353c59, fogDensity: 0.00026, interiorGlow: 1.25, roadWetness: 0.55, envIntensity: 0.5,
    mieCoefficient: 0.02, cloudCoverage: 0.4, cloudDensity: 0.42, skyExposure: 6, nightFactor: 0, glowZenith: 0x22386e, glowHorizon: 0x2f3b5f
  },
  midnight: {
    lightColor: 0x8cb0e8, lightIntensity: 0.52, hemiSky: 0x3b3b45, hemiGround: 0x373034, hemiIntensity: 0.75,
    skyTop: 0x10131b, skyHorizon: 0x392f2a, fogColor: 0x1a1817, fogDensity: 0.00018, interiorGlow: 1.55, roadWetness: 0.63, envIntensity: 0.31,
    mieCoefficient: 0.024, cloudCoverage: 0.25, cloudDensity: 0.26, skyExposure: 0.022, nightFactor: 1, glowZenith: 0x15181e, glowHorizon: 0x4f463e
  }
};

/**
 * Where the sun and moon stand: { golden, midday, twilight, midnight } as [elevation, azimuth] in degrees; `moon`: [evening,
 * midnight]. `own`: what differs, by time of day.
 */
export function dayOf(sun, moon, own = {}) {
  return Object.fromEntries(Object.entries(DAY).map(([id, preset]) => [id, {
    id, sunDir: skyDirection(...sun[id], 0),
    ...(id === 'twilight' && { moonDir: skyDirection(...moon[0], 0) }), ...(id === 'midnight' && { moonDir: skyDirection(...moon[1], 0) }),
    ...preset, ...own[id]
  }]));
}
