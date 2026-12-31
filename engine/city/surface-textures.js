import * as THREE from 'three/webgpu';
import { texture } from 'three/tsl';

// An experiment: the grain of brick, stone, asphalt and concrete from textures modelled in Blender (tools/textures) instead of
// computed in the shaders. Only with `?textures` in the address. Everything else about a surface stays computed: its colours,
// its windows and joints, cracks, dirt, water and snow.

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const NAMES = ['brick', 'stone', 'asphalt', 'concrete'];
export const wantsTextures = typeof location !== 'undefined' && new URLSearchParams(location.search).has('textures');

/** Metres that a texture is across: bricks have a joint more in the height */
export const TILE = { brick: [1.624, 1.6248], stone: 2.48, asphalt: 1.5, concrete: 1.524 };

let loaded = null;
/** { brick, stone, asphalt, concrete }, or null. Of each `( uv, dx, dy )` gives { detail, mask, normal, rough, shade }. */
export const surfaces = () => loaded;

export async function loadSurfaces(renderer) {
  if (!wantsTextures || loaded) return;
  const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js'); // (nobody else needs it)
  const loader = new KTX2Loader().setTranscoderPath(`${BASE}/basis/`).detectSupport(renderer);
  try {
    const list = await Promise.all(NAMES.flatMap((name) => ['a', 'b'].map((part) => loader.loadAsync(`${BASE}/textures/${name}-${part}.ktx2`))));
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
  } finally {
    loader.dispose();
  }
}
