import * as THREE from 'three/webgpu';
import { Fn, attribute, color, float, hash, instanceIndex, luminance, mix, normalLocal, smoothstep, step, texture, uv, vec2 } from 'three/tsl';
import { cityUniforms } from '../../engine/city/tsl-materials.js';
import { mulberry32 } from '../../engine/shared/random.js';

// Lightboxes and neon reaching out over the street from the walls above the shops, tall ones and wide ones, over one
// another: Hong Kong's, or a city's own (`palettes.neon`: { tall, wide, high (how far up the walls, m), reach (how far out, m), font, styles (the
// neighbourhoods they hang in) })

const TALL = [
  ['大押', '#d8261f', '#ffe14a'], ['茶餐廳', '#0d6b3f', '#ffffff'], ['海鮮酒家', '#8e1015', '#ffd84f'], ['藥房', '#f4f4ee', '#d8261f'],
  ['金行', '#b01318', '#ffd84f'], ['冰室', '#1457a8', '#ffffff'], ['酒店', '#15171c', '#ff5fb0'], ['麻雀館', '#15171c', '#57ff9a'],
  ['燒臘飯店', '#f2b81e', '#b01318'], ['書局', '#f4f4ee', '#1457a8'], ['髮廊', '#15171c', '#59d6ff'], ['中醫跌打', '#0d6b3f', '#ffe14a']
];
const WIDE = [
  ['金龍大酒樓', 'GOLDEN DRAGON', '#8e1015', '#ffd84f'], ['港灣麵家', 'HARBOUR NOODLES', '#1457a8', '#ffffff'], ['百老匯電器', 'ELECTRICAL', '#f2b81e', '#15171c'],
  ['明珠珠寶', 'PEARL JEWELLERY', '#f4f4ee', '#b01318'], ['九龍餅店', 'KOWLOON BAKERY', '#d8261f', '#ffffff'], ['海景桑拿', 'SAUNA', '#15171c', '#ff5fb0']
];
const FONT = '"PingFang HK", "Noto Sans HK", "Noto Sans TC", "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif';
const CELL = 256, COLUMNS = 6;

// Twelve tall signs, two rows of six, and below them six wide ones, turned on their side
function createAtlas({ tall = TALL, wide = WIDE, font = FONT }) {
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * CELL;
  canvas.height = 6 * CELL;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const panel = (x, y, w, h, back, ink) => {
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
    ctx.fillStyle = ink;
  };
  const H = CELL * 2;
  tall.forEach(([text, back, ink], i) => {
    const x = (i % COLUMNS) * CELL, y = Math.floor(i / COLUMNS) * H;
    panel(x, y, CELL, H, back, ink);
    // Thai combining marks must stay attached to their consonants; keep the whole word together.
    if (/[\u0e00-\u0e7f]/.test(text)) {
      ctx.save();
      ctx.translate(x + CELL / 2, y + H / 2);
      ctx.rotate(Math.PI / 2);
      ctx.font = `900 105px ${font}`;
      ctx.fillText(text, 0, 0, H - 56);
      ctx.restore();
      return;
    }
    const letters = [...text], room = (H - 60) / letters.length, size = Math.min(170, room * 0.94);
    ctx.font = `900 ${size}px ${font}`;
    letters.forEach((c, k) => ctx.fillText(c, x + CELL / 2, y + 34 + room * (k + 0.5), CELL - 50));
  });
  wide.forEach(([text, latin, back, ink], i) => {
    ctx.save();
    ctx.translate(i * CELL + CELL / 2, 2 * H + H / 2);
    ctx.rotate(Math.PI / 2);
    panel(-H / 2, -CELL / 2, H, CELL, back, ink);
    ctx.font = `900 92px ${font}`;
    ctx.fillText(text, 0, latin ? -26 : 0, H - 60);
    ctx.font = '800 44px sans-serif';
    ctx.fillText(latin, 0, 64, H - 70);
    ctx.restore();
  });
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 8;
  return atlas;
}

function signMaterial(own) {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.4, metalness: 0.1 });
  const atlas = createAtlas(own);
  const cell = attribute('signCell', 'vec3'); // column, row, 1 where it lies on its side
  const printed = Fn(() => {
    const u = uv();
    // Wide signs are drawn turned a quarter clockwise
    const at = mix(u, vec2(u.y, u.x.oneMinus()), cell.z);
    return texture(atlas, vec2(at.x.add(cell.x).div(COLUMNS), at.y.add(float(2).sub(cell.y)).div(3))).bias(cityUniforms.uMipBias).rgb;
  });
  const face = step(0.5, normalLocal.x.abs());
  const picture = printed().toVar();
  material.colorNode = mix(color(0x2a2d31), picture, face);
  // Lit at night, the letters brightest; one in twelve is broken
  const on = smoothstep(0.55, 1.15, cityUniforms.uInteriorGlow).mul(step(0.08, hash(instanceIndex)));
  material.emissiveNode = picture.mul(face).mul(on).mul(luminance(picture).mul(1.5).add(0.75));
  return material;
}

/** `walls`: { x, z, ux, uz (along it), nx, nz (out of it), length, height, lift (the ground's height), seed } above shops; `clear(x, z)`: whether a sign may hang there */
export function buildNeonSigns(group, walls, clear, own = {}) {
  const { high = 9, reach = 1.4 } = own;
  const signs = [], rods = [];
  const matrix = new THREE.Matrix4();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  for (const w of walls) {
    const rand = mulberry32(w.seed);
    const count = Math.min(5, Math.floor(w.length / 5.5));
    for (let k = 0; k < count; k++) {
      if (rand() < 0.42) continue;
      const wide = rand() < 0.36, long = wide ? 2.6 + rand() * 2.6 : 2.2 + rand() * 3.4;
      const width = wide ? long : long / 2, height = wide ? long / 2 : long;
      const low = 4.6 + rand() * Math.max(0, Math.min(w.height - height - 5.5, high));
      if (low + height > w.height - 0.5) continue;
      const out = 0.35 + rand() * reach + width / 2;
      const s = (k + 0.3 + rand() * 0.4) * (w.length / count) - w.length / 2;
      const x = w.x + w.ux * s + w.nx * out, z = w.z + w.uz * s + w.nz * out;
      if (!clear(x + (w.nx * width) / 2, z + (w.nz * width) / 2)) continue;
      // Its faces look along the street, its width reaches out over it
      X.set(w.ux, 0, w.uz).multiplyScalar(0.22);
      Z.set(w.nx, 0, w.nz).multiplyScalar(width);
      signs.push({
        matrix: matrix.makeBasis(X, Y.set(0, height, 0), Z).setPosition(x, w.lift + low + height / 2, z).clone(),
        cell: wide ? [Math.floor(rand() * 6), 2, 1] : [Math.floor(rand() * 6), Math.floor(rand() * 2), 0]
      });
      for (const y of [low + height * 0.12, low + height * 0.88]) {
        X.set(w.ux, 0, w.uz).multiplyScalar(0.07);
        Z.set(w.nx, 0, w.nz).multiplyScalar(out);
        rods.push(matrix.makeBasis(X, Y.set(0, 0.07, 0), Z).setPosition(w.x + w.ux * s + (w.nx * out) / 2, w.lift + y, w.z + w.uz * s + (w.nz * out) / 2).clone());
      }
    }
  }
  if (!signs.length) return;
  const instances = (geometry, material, matrices, cull, name) => {
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.userData.cullDistance = cull;
    group.add(mesh);
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.setAttribute('signCell', new THREE.InstancedBufferAttribute(new Float32Array(signs.flatMap((s) => s.cell)), 3));
  instances(box, signMaterial(own), signs.map((s) => s.matrix), 620, 'NeonSigns');
  instances(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ color: 0x3a3d40, roughness: 0.6, metalness: 0.5 }), rods, 160, 'SignRods');
}
