import { Fn, color, float, floor, fract, hash, mix, sin, smoothstep, step, uniform, vec3 } from 'three/tsl';

// The seasons, on the trees: the broad-leaved ones of temperate cities come out in a fresh green, turn yellow, orange
// and red, and stand bare in winter. Tropical trees, palms and conifers keep their leaves.

const EVERGREEN_FROM = 3; // the first species in trees.js that keeps its leaves

// How far it has come, 0 to 1
export const uFresh = uniform(0);
export const uTurned = uniform(0);
export const uFallen = uniform(0);
const uBlossom = uniform(0); // the share of trees that bloom

export const SEASONS = {
  spring: { fresh: 1, turned: 0, fallen: 0 },
  summer: { fresh: 0, turned: 0, fallen: 0 },
  autumn: { fresh: 0, turned: 1, fallen: 0.22 },
  winter: { fresh: 0, turned: 1, fallen: 1 }
};

const TROPICS = 24; // degrees of latitude
export const hasSeasons = (lat) => Math.abs(lat) > TROPICS;

/** The season on a date at a latitude */
export function seasonOn(date, lat) {
  if (!hasSeasons(lat)) return 'summer';
  const month = (date.getMonth() + (lat < 0 ? 6 : 0)) % 12;
  return month < 2 || month === 11 ? 'winter' : month < 5 ? 'spring' : month < 9 ? 'summer' : 'autumn';
}

/** `blossom`: the share of the city's trees that are cherries */
export function setSeason(id, { lat, blossom = 0 }) {
  const { fresh, turned, fallen } = SEASONS[hasSeasons(lat) ? id : 'summer'] ?? SEASONS.summer;
  uFresh.value = fresh;
  uTurned.value = turned;
  uFallen.value = fallen;
  uBlossom.value = fresh * blossom;
}

/** Whether a tree follows the seasons, as 0 or 1, from its `aTreeData` */
export const isSeasonal = (data) => float(1).sub(step(EVERGREEN_FROM - 0.5, floor(data.w)));

/** The colour of a tree's leaves, from its `aTreeData` */
export const seasonTint = Fn(([data]) => {
  const own = fract(fract(data.w).mul(61.7)), when = fract(fract(data.w).mul(23.3));
  const seasonal = isSeasonal(data);
  const autumn = mix(mix(color(0xb98a1c), color(0xb55a14), smoothstep(0.35, 0.6, own)), color(0x8c2a16), smoothstep(0.72, 0.9, own));
  const turned = smoothstep(when.mul(0.45), when.mul(0.45).add(0.55), uTurned).mul(seasonal);
  const green = mix(data.xyz, data.xyz.mul(vec3(1.45, 1.4, 0.95)), uFresh.mul(seasonal));
  const blooming = step(own, uBlossom).mul(seasonal);
  return mix(mix(green, autumn, turned), color(0xeeb4c6), blooming);
});

/** Whether a card of leaves is still on its tree, 0 or 1: `card` is its own random number */
export const stillOn = (data, card) => step(uFallen.mul(isSeasonal(data)).mul(1.02), fract(card.add(fract(data.w).mul(7.3))));

/** The same for a spot of a picture of a tree, where twigs that show through are drawn with its leaves */
export const speckle = (x, y) => hash(floor(x).add(floor(y).mul(131)).add(sin(floor(x)).mul(17)));
