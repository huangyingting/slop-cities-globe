import { float, max, min, mix, normalWorldGeometry, positionWorld, renderGroup, sin, smoothstep, uniform, vec3 } from 'three/tsl';

// Snow lying on whatever faces up, in patches while there is little of it. `material.userData.snow` is how much of it
// stays on a material: 1 unless given, none on what is transparent or unlit.

/** How much of it lies, 0 to 1 */
export const uSnow = uniform(0).setGroup(renderGroup);
export const SNOW_COLOR = vec3(0.76, 0.79, 0.84);

/** How much of a surface is under it, or null for one that never is */
export function snowCover(material) {
  const share = material.userData.snow ?? 1;
  if (!share || material.transparent || !material.isMeshStandardNodeMaterial) return null;
  const { x, z } = positionWorld;
  const wide = sin(x.mul(0.61).add(sin(z.mul(0.37)).mul(2.1))).mul(sin(z.mul(0.53).add(sin(x.mul(0.29)).mul(1.7))));
  const fine = sin(x.mul(3.1).add(sin(z.mul(2.3)).mul(1.9))).mul(sin(z.mul(2.7).add(sin(x.mul(1.9)).mul(2.3))));
  const patches = wide.mul(0.33).add(fine.mul(0.17)).add(0.5);
  const bare = float(1).sub(uSnow.mul(share * 1.35));
  return smoothstep(0.5, 0.8, normalWorldGeometry.y).mul(smoothstep(bare, bare.add(0.35), patches));
}

/** What is lit already, relit as if it were white where snow lies */
export function snowOver(lit, albedo, material) {
  const cover = snowCover(material);
  return cover ? mix(lit, min(lit.div(max(albedo, vec3(0.06))).mul(SNOW_COLOR), vec3(6)), cover) : lit;
}
