import { dayOf } from '../../open-city/lighting.js';

// The sun over Amsterdam (52.4° N) in May, with the soft wet light of its painters
export const TIME_PRESETS = dayOf(
  { golden: [10, 288], midday: [54, 180], twilight: [-5, 306], midnight: [-18, 0] }, [[9, 125], [28, 170]],
  {
    golden: { fogDensity: 0.0002, mieCoefficient: 0.028, cloudCoverage: 0.5 },
    midday: { fogDensity: 0.00016, mieCoefficient: 0.02, cloudCoverage: 0.52, cloudDensity: 0.46 },
    twilight: { fogDensity: 0.0003, cloudCoverage: 0.46 },
    midnight: { fogDensity: 0.00024 }
  }
);
