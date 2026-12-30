import { dayOf } from '../../open-city/lighting.js';

// The sun over Sydney (33.9° S) in March: at noon it stands in the north
export const TIME_PRESETS = dayOf(
  { golden: [13, 277], midday: [54, 5], twilight: [-5, 264], midnight: [-45, 180] }, [[12, 95], [50, 20]],
  {
    golden: { fogDensity: 0.00012, mieCoefficient: 0.02 },
    midday: { fogDensity: 0.0001, mieCoefficient: 0.014, skyTop: 0x1f63b4 },
    twilight: { fogDensity: 0.0002, skyHorizon: 0xc87468 },
    midnight: { glowHorizon: 0x4c4640 }
  }
);
