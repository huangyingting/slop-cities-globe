import * as THREE from 'three/webgpu';
import { float, fract, hash, instanceIndex, length, max, sin, step, time, uniform, vec2, vec3 } from 'three/tsl';
import { hasSeasons, seasonOn } from '../shared/season.js';

// The weather's kinds, what falls from the sky, and the real weather of a city as it is now.

export const WEATHER = {
  clear: { rain: 0, wetness: 0, clouds: 0, fog: 0, snow: 0, snowfall: 0 },
  cloudy: { rain: 0, wetness: 0, clouds: 0.75, fog: 0, snow: 0, snowfall: 0 },
  rain: { rain: 0.65, wetness: 0.8, clouds: 1, fog: 0, snow: 0, snowfall: 0 },
  fog: { rain: 0, wetness: 0.25, clouds: 0.35, fog: 0.8, snow: 0, snowfall: 0 },
  snow: { rain: 0, wetness: 0, clouds: 0.85, fog: 0.06, snow: 1, snowfall: 0.8 }
};

const LIVE_URL = 'https://api.open-meteo.com/v1/forecast';
const LIVE_VALUES = 'temperature_2m,precipitation,snowfall,snow_depth,cloud_cover,visibility,weather_code';

/** The height of the sun (degrees) at a place, to about half a degree */
export function sunElevation(date, lat, lon) {
  const rad = Math.PI / 180, days = date / 86400000 - 10957.5; // since noon on 1 January 2000
  const anomaly = (357.529 + 0.98560028 * days) * rad;
  const longitude = (280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * rad;
  const tilt = 23.439 * rad;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const hour = (280.46061837 + 360.98564736629 * days + lon) * rad - ascension;
  return Math.asin(Math.sin(lat * rad) * Math.sin(declination) + Math.cos(lat * rad) * Math.cos(declination) * Math.cos(hour)) / rad;
}

const timeAt = (elevation) => (elevation > 14 ? 'midday' : elevation > 0 ? 'golden' : elevation > -9 ? 'twilight' : 'midnight');

/**
 * What it is like in a city right now: { weather, time, season, temperature }, the weather from Open-Meteo's open data
 * (CC BY 4.0). Throws without a connection.
 */
export async function liveConditions({ lat, lon }) {
  const response = await fetch(`${LIVE_URL}?latitude=${lat}&longitude=${lon}&current=${LIVE_VALUES}`);
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  const { current } = await response.json();
  const { weather_code: code, precipitation, snowfall, temperature_2m: temperature } = current;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const snowing = snowfall > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86;
  const raining = !snowing && code >= 51 && code <= 99;
  const rain = raining ? clamp(0.25 + precipitation * 0.6) : 0; // (mm in a quarter of an hour)
  const foggy = code === 45 || code === 48;
  const now = new Date();
  return {
    temperature: Math.round(temperature),
    time: timeAt(sunElevation(now, lat, lon)),
    season: hasSeasons(lat) ? seasonOn(now, lat) : 'summer',
    weather: {
      rain, wetness: raining ? clamp(0.5 + rain) : foggy ? 0.3 : 0,
      clouds: Math.max(raining || snowing ? 0.85 : 0, clamp((current.cloud_cover - 25) / 85)),
      fog: foggy ? 0.8 : clamp(0.6 - current.visibility / 6000),
      snow: clamp(Math.max((current.snow_depth ?? 0) * 12, snowing ? 0.45 : 0)),
      snowfall: snowing ? clamp(0.4 + snowfall) : 0
    }
  };
}

// Rain: streaks in a box around the camera, in one draw call. The light, clouds and wet streets that go with it are the
// lighting's (LightingSystem.setWeather).

const COUNT = 2600;
const BOX_XZ = 46; // m
const BOX_Y = 30;

export class Rain {
  constructor(scene) {
    this.scene = scene;
    this.amount = 0;
    this.drops = new Float32Array(COUNT * 4); // x, y, z in the box & speed
    for (let i = 0; i < COUNT; i++) {
      this.drops.set([Math.random() * BOX_XZ, Math.random() * BOX_Y, Math.random() * BOX_XZ, 15 + Math.random() * 7], i * 4);
    }
    const geometry = new THREE.BufferGeometry();
    this.positions = new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3);
    this.positions.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.positions);
    this.material = new THREE.LineBasicNodeMaterial({ color: 0xb8c4d2, transparent: true, opacity: 0.2, depthWrite: false });
    this.lines = new THREE.LineSegments(geometry, this.material);
    this.lines.name = 'Rain';
    this.lines.frustumCulled = false;
    this.lines.visible = false;
    scene.add(this.lines);
  }

  update(dt, camera, amount) {
    this.lines.visible = amount > 0.02;
    if (!this.lines.visible) return;
    const { x: cx, y: cy, z: cz } = camera.position;
    const active = Math.floor(COUNT * amount);
    this.material.opacity = 0.1 + amount * 0.16;
    this.lines.geometry.setDrawRange(0, active * 2);
    const { drops } = this;
    const out = this.positions.array;
    const wind = 2.2 * amount;
    // The box wraps around the camera, so that drops fall through the world and not along with the view
    const wrap = (value, centre, size) => centre - size / 2 + ((((value - centre + size / 2) % size) + size) % size);
    for (let i = 0; i < active; i++) {
      const d = i * 4, o = i * 6;
      const speed = drops[d + 3];
      drops[d] += wind * dt;
      drops[d + 1] -= speed * dt;
      const x = wrap(drops[d], cx, BOX_XZ), y = wrap(drops[d + 1], cy, BOX_Y), z = wrap(drops[d + 2], cz, BOX_XZ);
      out[o] = x;
      out[o + 1] = y;
      out[o + 2] = z;
      out[o + 3] = x - wind * 0.03;
      out[o + 4] = y + speed * 0.03;
      out[o + 5] = z;
    }
    this.positions.needsUpdate = true;
  }
}

// Snow: flakes in such a box, moved by the GPU
const FLAKES = 5000;
const FLAKE_BOX = vec3(56, 30, 56);

export class Snow {
  constructor(scene) {
    this.eye = uniform(new THREE.Vector3());
    this.amount = uniform(0);
    const material = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const [a, b, c, d] = [0, 17.3, 41.7, 73.1].map((seed) => hash(float(instanceIndex).add(seed)));
    const fall = time.mul(d.mul(0.5).add(1));
    const drift = vec3(time.mul(0.7), fall.negate(), time.mul(0.35));
    const local = fract(vec3(a, b, c).mul(FLAKE_BOX).add(drift).sub(this.eye).div(FLAKE_BOX)).sub(0.5).mul(FLAKE_BOX).toVar();
    const away = max(length(local.xz), 0.001);
    const wobble = vec3(sin(time.mul(1.3).add(a.mul(40))), 0, sin(time.mul(1.1).add(b.mul(40)))).mul(0.35);
    // (none within 3 m of the eye)
    const clear = max(away, 3).div(away);
    material.positionNode = this.eye.add(vec3(local.x.mul(clear), local.y, local.z.mul(clear))).add(wobble);
    material.scaleNode = vec2(d.mul(0.03).add(0.03));
    material.colorNode = vec3(0.86, 0.89, 0.94);
    material.opacityNode = step(c.add(a).mul(0.5), this.amount).mul(0.85);
    this.mesh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 6), material);
    this.mesh.count = FLAKES;
    this.mesh.name = 'Snow';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 999;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  update(camera, amount) {
    this.mesh.visible = amount > 0.02;
    this.amount.value = amount;
    this.eye.value.copy(camera.position);
  }
}
