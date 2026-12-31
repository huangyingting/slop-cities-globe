import * as THREE from 'three/webgpu';
import { texture, select, fract, vec2, vec3 } from 'three/tsl';

// The grain of brick, stone, asphalt, concrete, grass and clothes, from textures modelled in Blender (tools/textures) and shared
// by all cities. Everything else about a surface is computed: its colours, its windows and joints, cracks, dirt, water and snow.
// With `?notextures` in the address, or if they do not load, so is the grain.

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const NAMES = ['brick', 'stone', 'asphalt', 'concrete', 'grass'];
export const wantsTextures = typeof location !== 'undefined' && !new URLSearchParams(location.search).has('notextures');

/** Metres that a texture is across: bricks have a joint more in the height */
export const TILE = { brick: [1.624, 1.6248], stone: 2.48, asphalt: 1.5, concrete: 1.524, grass: 1 };

let loaded = null;
/** { brick, stone, asphalt, concrete, grass }, or null. Of each `( uv, dx, dy )` gives { detail, mask, normal, rough, shade }.
 * And cloth( part, turn, down, dx, dy ): the folds of a jumper (0), a sleeve (1) or a trouser leg (2) at `turn` (0..1 round it from
 * the front) and `down` (0..1), whose derivatives are `dx` & `dy`: the slopes round & down it, and the height (-1..1). */
export const surfaces = () => loaded;

export async function loadSurfaces(renderer) {
  if (!wantsTextures || loaded) return;
  const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js'); // (nobody else needs it)
  const loader = new KTX2Loader().setTranscoderPath(`${BASE}/basis/`).detectSupport(renderer);
  try {
    const files = [...NAMES.flatMap((name) => [`${name}-a`, `${name}-b`]), 'cloth-b'];
    const list = await Promise.all(files.map((file) => loader.loadAsync(`${BASE}/textures/${file}.ktx2`)));
    for (const t of list) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.colorSpace = THREE.NoColorSpace;
    }
    loaded = Object.fromEntries(NAMES.map((name, i) => [name, (uv, dx, dy) => {
      const a = texture(list[i * 2], uv).grad(dx, dy).toVar(), b = texture(list[i * 2 + 1], uv).grad(dx, dy).toVar();
      // The colour over its mean; the normal's slopes to the right & up in the picture, whose rows run down
      return { detail: a.rgb.mul(a.rgb).mul(4), mask: a.a, normal: b.xy.mul(2).sub(1), rough: b.z, shade: b.w };
    }]));
    loaded.cloth = (part, turn, down, dx, dy) => {
      // (cells of a half and two quarters of the picture's 512 pixels, with 8 to spare on either side)
      const wide = select(part.lessThan(0.5), 240 / 512, 112 / 512), left = select(part.lessThan(0.5), 0, part.add(1).mul(0.25)).add(8 / 512);
      const t = texture(list.at(-1), vec2(left.add(fract(turn).mul(wide)), down.clamp(0.01, 0.99))).grad(dx.mul(vec2(wide, 1)), dy.mul(vec2(wide, 1))).toVar();
      return t.xyz.mul(2).sub(1).mul(vec3(0.5, 0.5, 1));
    };
  } finally {
    loader.dispose();
  }
}
