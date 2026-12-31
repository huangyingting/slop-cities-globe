import { renderGroup, uniform } from 'three/tsl';

// What the weather does to more than the light: how hard it blows and rains, 0 to 1. The trees, the puddles and the people
// read it.

export const uWind = uniform(0).setGroup(renderGroup);
export const uRain = uniform(0).setGroup(renderGroup);
export const air = { wind: 0, rain: 0, snowfall: 0 };

export function setAir({ wind, rain, snowfall }) {
  Object.assign(air, { wind, rain, snowfall });
  uWind.value = wind;
  uRain.value = rain;
}
