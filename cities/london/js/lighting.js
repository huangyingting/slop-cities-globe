import { dayOf } from '../../open-city/lighting.js';

// The sun over London (51.5° N) in May, with cloud never far away
export const TIME_PRESETS = dayOf(
  { golden: [11, 288], midday: [56, 180], twilight: [-5, 308], midnight: [-18, 350] }, [[8, 128], [24, 175]],
  {
    golden: { cloudCoverage: 0.48, cloudDensity: 0.46, roadWetness: 0.36 },
    midday: { cloudCoverage: 0.5, cloudDensity: 0.46, lightIntensity: 6, roadWetness: 0.18, skyHorizon: 0xcfdde8 },
    twilight: { cloudCoverage: 0.48, roadWetness: 0.62 },
    midnight: { roadWetness: 0.7, cloudCoverage: 0.32 }
  }
);
