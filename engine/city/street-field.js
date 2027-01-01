import { CanvasTexture, Vector2 } from 'three/webgpu';
import { cameraPosition, length, positionWorld, smoothstep, texture, uniform } from 'three/tsl';

// Metres, aligned to whole texels. Keep the fade inside the tile even just before a recenter.
const SIZE = 96, STEP = 16, SCALE = 5;

// Red: tyre paths. Blue: gutters. Green: ambient contact at walls and street furniture.
export function createStreetField() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE * SCALE;
  const ctx = canvas.getContext('2d', { alpha: false });
  const tile = new CanvasTexture(canvas);
  tile.flipY = false;
  const centre = uniform(new Vector2());
  const at = positionWorld.xz.sub(centre).div(SIZE).add(0.5);
  let lastX, lastZ;
  return {
    sample: texture(tile, at).rgb.mul(smoothstep(39, 23, length(positionWorld.sub(cameraPosition)))).toVar(),
    update(eye, network, controllers) {
      const x = Math.round(eye.x / STEP) * STEP, z = Math.round(eye.z / STEP) * STEP;
      if (x === lastX && z === lastZ) return;
      lastX = x;
      lastZ = z;
      centre.value.set(x, z);
      ctx.setTransform(SCALE, 0, 0, SCALE, (SIZE / 2 - x) * SCALE, (SIZE / 2 - z) * SCALE);
      ctx.clearRect(x - SIZE / 2, z - SIZE / 2, SIZE, SIZE);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = ctx.lineCap = 'round';
      const tracks = new Path2D(), gutters = new Path2D(), contacts = new Path2D(), roots = new Path2D();
      for (const e of network.paintEdges || network.edges) {
        const reach = SIZE / 2 + e.half + e.len / 2;
        if (Math.abs(e.sx + e.dx * e.len / 2 - x) > reach || Math.abs(e.sz + e.dz * e.len / 2 - z) > reach) continue;
        const stripe = (path, offset) => {
          const a = e.sx + e.rx * offset, b = e.sz + e.rz * offset;
          path.moveTo(a, b);
          path.lineTo(a + e.dx * e.len, b + e.dz * e.len);
        };
        for (const lane of e.lanes) {
          stripe(tracks, lane - 0.78);
          stripe(tracks, lane + 0.78);
        }
        stripe(gutters, e.half - 0.28);
        stripe(gutters, 0.28 - e.half);
      }
      for (const c of controllers.nearColliders(x, z, SIZE / 2 + 1)) {
        if (c.minY > 0.35 || c.maxY < 0.25) continue;
        if (c.polygon) {
          for (const ring of [c.polygon.outer, ...c.polygon.holes]) {
            if (!ring.length) continue;
            contacts.moveTo(ring[0].x, ring[0].z);
            for (let i = 1; i < ring.length; i++) contacts.lineTo(ring[i].x, ring[i].z);
            contacts.closePath();
          }
        } else if (c.obb) {
          const { cx, cz, cs, sn, hx, hz } = c.obb;
          const box = new Path2D();
          box.rect(-hx, -hz, 2 * hx, 2 * hz);
          contacts.addPath(box, { a: cs, b: -sn, c: sn, d: cs, e: cx, f: cz });
        } else if (c.tree) {
          const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
          roots.moveTo(c.maxX, cz);
          roots.arc(cx, cz, c.maxX - cx, 0, Math.PI * 2);
        } else {
          contacts.rect(c.minX, c.minZ, c.maxX - c.minX, c.maxZ - c.minZ);
        }
      }
      const stroke = (path, width, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke(path);
      };
      stroke(tracks, 0.68, '#480000');
      stroke(tracks, 0.32, '#b70000');
      stroke(gutters, 0.85, '#0000a0');
      stroke(gutters, 0.42, '#00005f');
      stroke(contacts, 2.4, '#000e00');
      stroke(contacts, 1.2, '#002300');
      stroke(contacts, 0.62, '#004400');
      stroke(contacts, 0.26, '#008a00');
      stroke(roots, 2.8, '#001600');
      stroke(roots, 1.5, '#003400');
      stroke(roots, 0.6, '#009000');
      tile.needsUpdate = true;
    },
    dispose() {
      tile.dispose();
    }
  };
}
