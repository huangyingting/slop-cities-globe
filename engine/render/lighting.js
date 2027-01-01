import * as THREE from 'three/webgpu';
import {
  Fn,
  float,
  vec3,
  vec4,
  uniform,
  mix,
  dot,
  inverseSqrt,
  output,
  diffuseColor,
  pmremTexture,
  positionWorld,
  cameraPosition,
  length,
  normalize,
  max,
  exp,
  abs,
  select,
  renderGroup,
  luminance,
  acos,
  degrees,
  smoothstep
} from 'three/tsl';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { LIMITS } from '../core/device.js';
import { snowOver, uSnow } from './snow.js';
import { CitySunLightNode, updateDistantShadows } from './city-light.js';

// Atmospheric sky, environment lighting, sunlight and time-of-day presets.

/** A direction in the sky: elevation above the horizon and compass bearing in degrees. `gridBearing`: that of the world's -z axis */
function skyDirection(elevation, bearing, gridBearing) {
  const el = elevation * Math.PI / 180;
  const az = (bearing - gridBearing) * Math.PI / 180;
  return new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
}

// Earth's atmosphere (SkyMesh's Earth preset); only the aerosol haze changes over the day
const RAYLEIGH = 3;
const MIE_DIRECTIONAL_G = 0.7;

// SkyMesh's sky fades to black about 2° below the horizon, well before twilight ends. A sun lower than this draws
// the sky as it looks just after sunset: the last glow in the west, brightened by the preset's skyExposure, over the
// twilight blue of the glow layer.
const SKY_SUN_MIN_Y = Math.sin(-1.5 * Math.PI / 180);

// The cascades reach upstream far enough for a 550 m tower's shadow down to this sun elevation (golden hour is 6°)
const SHADOW_MIN_SUN_Y = Math.sin(5 * Math.PI / 180);

// A preset in a form that blends into another: its colours (linear), directions and amounts
const COLOR_KEYS = ['lightColor', 'hemiSky', 'hemiGround', 'skyTop', 'skyHorizon', 'fogColor', 'glowZenith', 'glowHorizon'];
const AMOUNT_KEYS = ['hemiIntensity', 'fogDensity', 'interiorGlow', 'roadWetness', 'envIntensity',
  'mieCoefficient', 'cloudCoverage', 'cloudDensity', 'nightFactor'];

function lightingState() {
  const s = { lightDir: new THREE.Vector3(), sunDir: new THREE.Vector3(), moon: false, lightIntensity: 0, skyExposure: 1 };
  for (const k of COLOR_KEYS) s[k] = new THREE.Color();
  for (const k of AMOUNT_KEYS) s[k] = 0;
  return s;
}

function presetState(p, s) {
  s.lightDir.copy(p.moonDir || p.sunDir);
  s.sunDir.copy(p.sunDir);
  s.moon = !!p.moonDir;
  s.lightIntensity = p.lightIntensity;
  s.skyExposure = p.skyExposure;
  for (const k of COLOR_KEYS) s[k].setHex(p[k]);
  for (const k of AMOUNT_KEYS) s[k] = p[k];
  return s;
}

// From unit vector a towards b, along the sky
function slerpDirection(a, b, t, out) {
  const angle = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
  const s = Math.sin(angle);
  if (s < 1e-4) return out.copy(t < 0.5 ? a : b);
  return out.copy(a).multiplyScalar(Math.sin((1 - t) * angle) / s).addScaledVector(b, Math.sin(t * angle) / s);
}

// t of the way from a to b. The sky's exposure (0.02 at night to 6 in the twilight) blends on a log scale. The direct
// light is the sun by day and the moon at night: between the two it fades out and back in, rather than swinging round
// the sky with every shadow.
function blendStates(a, b, t, out) {
  for (const k of COLOR_KEYS) out[k].copy(a[k]).lerp(b[k], t);
  for (const k of AMOUNT_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  out.skyExposure = a.skyExposure * Math.pow(b.skyExposure / a.skyExposure, t);
  slerpDirection(a.sunDir, b.sunDir, t, out.sunDir);
  if (a.moon === b.moon) {
    slerpDirection(a.lightDir, b.lightDir, t, out.lightDir);
    out.lightIntensity = a.lightIntensity + (b.lightIntensity - a.lightIntensity) * t;
    out.moon = b.moon;
  } else {
    const from = t < 0.5 ? a : b;
    out.lightDir.copy(from.lightDir);
    out.lightIntensity = from.lightIntensity * Math.abs(1 - 2 * t);
    out.moon = from.moon;
  }
  return out;
}

// The haze thins out over this height (m); fog lies lower, with the tallest towers and bridges standing out of it
const HAZE_HEIGHT = 900;
const FOG_HEIGHT = 140;
const FOG_DENSITY = 0.011;
const DUSTY_LIGHT = new THREE.Color(0xe0a060);

class LightingSystem {
  /** `presets`: the city's times of day, by id. `cityUniforms`: what its materials read of the light */
  constructor(scene, renderer, { presets, cityUniforms }) {
    this.scene = scene;
    this.presets = presets;
    this.cityUniforms = cityUniforms;
    this.activePresetId = 'golden';
    // The weather over the time of day, 0 to 1 (setWeather)
    this.rain = 0;
    this.wetness = 0;
    this.clouds = 0;
    this.fog = 0;
    this.snow = 0; // lying
    this.dust = 0; // in the air
    this.rainbow = 0;
    this.flash = 0; // of lightning, now
    // What is shown, and a change of time of day under way (blending `from` into `to`)
    this.state = lightingState();
    this.from = lightingState();
    this.to = lightingState();
    this.transition = null;

    SunLight.registerNode(CitySunLightNode);

    this.scene.fog = new THREE.FogExp2(0xdcc5ae, 0.00024);
    // Leave scene.background = null because SkyMesh renders the 360° sky dome, and setting
    // a THREE.Color on scene.background sets forceClear=true in WebGPURenderer's Background.update,
    // which would otherwise clear Cascade 0 when rendering Cascade 1 in SunShadowNode!
    this.scene.background = null;

    // Physical Preetham SkyMesh + Beer-Powder Clouds (from three/addons/objects/SkyMesh.js). Its unit box must contain
    // the camera wherever it flies over the 1:1 harbour (Manhattan alone is 13.6 km long; it renders at the far plane
    // whatever its size)
    this.sky = new SkyMesh();
    this.sky.scale.setScalar(200000);
    this.sky.rayleigh.value = RAYLEIGH;
    this.sky.mieCoefficient.value = this.presets.golden.mieCoefficient;
    this.sky.mieDirectionalG.value = MIE_DIRECTIONAL_G;
    this.sky.cloudScale.value = 0.00018;
    this.sky.cloudSpeed.value = 0.000015;
    this.sky.cloudCoverage.value = 0.36;
    this.sky.cloudDensity.value = 0.38;
    this.sky.cloudElevation.value = 0.52;

    // Calibrate SkyMesh raw radiance (EE=1000 * 0.04) into standard exposure=1.0 HDR range
    this.uSkyExposure = uniform(0.148);
    this.uNightFactor = uniform(0.0);
    // The direct light the aerial haze scatters (see createAerialFogNode). The fog's uniforms are in every material: shared
    // (renderGroup) they are uploaded once a render, not into every object's own uniforms whenever they change
    this.uHazeSunDir = uniform(new THREE.Vector3(0, 1, 0)).setGroup(renderGroup);
    this.uHazeSunColor = uniform(new THREE.Color(0x000000)).setGroup(renderGroup);
    // The sky light SkyMesh leaves out, added under it: its single scattering misses the light scattered more than once,
    // the blue that fills the sky away from a low sun and the twilight sky, and Manhattan's night sky is light-polluted
    // (a dull warm glow along the horizon, darker overhead)
    this.uGlowZenith = uniform(new THREE.Color(0x000000));
    this.uGlowHorizon = uniform(new THREE.Color(0x000000));
    this.uFlash = uniform(0);
    this.uDust = uniform(0);
    this.uRainbow = uniform(0);
    this.uSunward = uniform(new THREE.Vector3(0, 1, 0));
    const rawSkyNode = this.sky.material.colorNode;
    this.sky.material.colorNode = Fn(() => {
      const raw = rawSkyNode;
      const dayCol = raw.rgb.mul(this.uSkyExposure);
      const view = normalize(positionWorld.sub(cameraPosition)).toVar();
      const down = float(1.0).sub(max(view.y, 0.0));
      const glow = mix(this.uGlowZenith, this.uGlowHorizon, down.mul(down).mul(down).mul(down));
      const finalSky = dayCol.mul(float(1.0).sub(this.uNightFactor)).add(glow).toVar();
      // Roll off the brightest sky before it also lights the haze and reflections.
      const excess = max(luminance(finalSky).sub(1.2), 0);
      finalSky.divAssign(excess.mul(0.12).add(1));
      // Dust takes the blue out of the light, most along the ground. The fog, which has the sky's colours, takes it from here
      const veil = this.uDust.mul(down.mul(down).mul(0.75).add(0.25));
      finalSky.assign(mix(finalSky, luminance(finalSky).mul(vec3(1.12, 0.8, 0.5)), veil));
      // A rainbow stands 42 degrees around the point opposite the sun, red outside, and a paler one the other way round at 51
      const bow = degrees(acos(dot(view, this.uSunward.negate()).clamp(-1, 1))).toVar();
      const band = (from, width) => {
        const t = bow.sub(from).div(width);
        const hump = (at) => smoothstep(0.42, 0.0, t.sub(at).abs());
        return vec3(hump(0.8), hump(0.52), hump(0.24));
      };
      const brightness = luminance(finalSky).mul(this.uRainbow).mul(smoothstep(-0.01, 0.06, view.y));
      finalSky.addAssign(band(40.2, 2.4).mul(0.5).add(band(54, -3.4).mul(0.14)).add(smoothstep(41, 36, bow).mul(0.05)).mul(brightness));
      finalSky.addAssign(vec3(0.5, 0.56, 0.72).mul(this.uFlash).mul(raw.b.mul(0.02).add(0.35).min(1.4)));
      return vec4(finalSky, float(1.0));
    })();

    this.scene.add(this.sky);

    // Reuse the environment scene and PMREM generator when the lighting preset changes.
    this.pmremGenerator = renderer ? new THREE.PMREMGenerator(renderer) : null;
    this.envScene = new THREE.Scene();
    this.envRenderTarget = null;

    // Two-cascade sunlight (the moon at night) points from its position toward the origin; no target object is needed.
    this.sunLight = new SunLight(this.presets.golden.lightColor, this.presets.golden.lightIntensity);
    this.sunLight.position.copy(this.presets.golden.sunDir);
    this.sunLight.castShadow = LIMITS.shadows;
    // Two cascades share a 4096x2048 atlas (2048px tiles), cutting shadow-map texel fill by 56% vs 3072px tiles.
    const tile = 2048;
    this.sunLight.shadow.mapSize.set(tile, tile);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 220;
    // Suppress shadow acne along the surface normal in world units
    // so short casters like cars, curbs, tree trunks, and pedestrians keep crisp contact shadows
    this.sunLight.shadow.normalBias = 0.05;
    // SunLightShadow raises its caster ceiling by camera.far (220 m), which slices tall skyscrapers (up to One WTC
    // at 541 m) when their shadows reach several blocks downstream. Shift each cascade camera upstream along its
    // local +Z (sun) axis so every Manhattan tower stays in front of the cascade near plane, for suns down to 5°
    // (a 550 m tower's shadow then reaches 6.3 km).
    const origUpdateMatrices = this.sunLight.shadow.updateMatrices;
    this.sunLight.shadow.updateMatrices = function (light, viewCamera) {
      if (viewCamera === undefined) return;
      origUpdateMatrices.call(this, light, viewCamera);
      const extra = Math.ceil(550 / Math.max(SHADOW_MIN_SUN_Y, this.getCamera(0).matrixWorld.elements[9]));
      for (let i = 0; i < this.getViewportCount(); i++) {
        const cam = this.getCamera(i);
        cam.translateZ(extra);
        cam.far += extra;
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld();
        this._updateMatrix(cam, this._matrices[i], this._frustums[i], this._viewports[i]);
      }
    };
    this.scene.add(this.sunLight);

    // Subtle Hemisphere Sky + Warm Terracotta/Limestone Ground Bounce Fill
    // (Kept intentionally lower than sunLight so urban canyon shadows remain deep and crisp)
    this.hemiLight = new THREE.HemisphereLight(0x9abbe6, 0xc88a62, 1.05);
    this.hemiLight.position.set(0, 300, 0);
    this.scene.add(this.hemiLight);

    this.applyPreset('golden');

    // Sky-matched aerial perspective (replaces the flat FogExp2 colour): distant surfaces fade into the baked sky
    // radiance just above the horizon in their view direction (sun glow included), through an exponential haze layer
    // so helicopter / observatory views stay clearer than the horizon.
    this.uFogDensity = uniform(this.presets.golden.fogDensity).setGroup(renderGroup);
    this.uFogHeight = uniform(HAZE_HEIGHT).setGroup(renderGroup);
    this.uFogBlur = uniform(0).setGroup(renderGroup);
    if (this.envRenderTarget) this.scene.fogNode = this.createAerialFogNode();
  }

  createAerialFogNode() {
    const toFrag = positionWorld.sub(cameraPosition);
    const dist = length(toFrag);
    const dir = toFrag.div(max(dist, 0.001));
    const horizonDir = normalize(vec3(dir.x, max(dir.y, 0.015), dir.z));
    const skyColor = pmremTexture(this.envRenderTarget.texture, horizonDir, this.uFogBlur).rgb; // (thick fog has no clouds in it)
    // Mean haze density exp(-y / H) along the ray between the fragment and the camera
    const H = this.uFogHeight;
    const ya = max(positionWorld.y, 0.0);
    const yb = max(cameraPosition.y, 0.0);
    const dy = yb.sub(ya);
    const ea = exp(ya.div(H).negate());
    const eb = exp(yb.div(H).negate());
    const meanDensity = select(abs(dy).greaterThan(1.0), ea.sub(eb).mul(H).div(dy), ea);
    const tau = this.uFogDensity.mul(dist).mul(meanDensity);
    const factor = float(1.0).sub(exp(tau.mul(tau).negate()));
    // Sunlight the haze along the view ray scatters toward the eye, with the sky's own forward-peaked Mie phase
    // (Henyey-Greenstein): the air glows down a street that faces a low sun, from a few hundred metres on
    const g = MIE_DIRECTIONAL_G;
    const k = float(1 + g * g).sub(dot(dir, this.uHazeSunDir).mul(2 * g));
    const phase = inverseSqrt(k.mul(k).mul(k)).mul((1 - g * g) / (4 * Math.PI));
    // Further out the sky-coloured fog takes over, which carries the sun's glow already
    const inscatter = this.uHazeSunColor.mul(phase.div(phase.mul(0.65).add(1)))
      .mul(float(1.0).sub(exp(tau.negate()))).mul(float(1.0).sub(factor));
    return Fn(({ material }) => vec4(mix(snowOver(output.rgb, diffuseColor.rgb, material), skyColor, factor).add(inscatter), output.a))();
  }

  bakeEnvironmentMap() {
    if (!this.pmremGenerator) return;
    // Bake physical SkyMesh (without solar disc) into scene.environment for realistic canyon IBL.
    // Reuses a single RenderTarget so texture identity never changes.
    this.sky.showSunDisc.value = 0;
    this.envScene.add(this.sky);
    this.envRenderTarget = this.pmremGenerator.fromScene(this.envScene, 0, 0.1, 100, {
      renderTarget: this.envRenderTarget
    });
    this.scene.environment = this.envRenderTarget.texture;
    this.sky.showSunDisc.value = 1;
    this.scene.add(this.sky);
  }

  // Switch to a time of day at once
  applyPreset(presetId, force = false) {
    const p = this.presets[presetId] || this.presets.golden;
    if (!force && this.activePresetId === p.id && !this.transition && this.envRenderTarget !== null) {
      return;
    }
    this.activePresetId = p.id;
    this.transition = null;
    this.applyState(presetState(p, this.state));
  }

  // Change to a time of day over `seconds`, from whatever is shown (even partway through another change)
  transitionTo(presetId, seconds = 2) {
    const p = this.presets[presetId] || this.presets.golden;
    if (this.activePresetId === p.id) return;
    if (!(seconds > 0) || !this.envRenderTarget) {
      this.applyPreset(p.id);
      return;
    }
    this.activePresetId = p.id;
    blendStates(this.state, this.state, 0, this.from); // (a copy of what is shown)
    presetState(p, this.to);
    this.transition = { start: performance.now(), seconds, baked: -Infinity };
  }

  setWeather({ rain = this.rain, wetness = this.wetness, clouds = this.clouds, fog = this.fog, snow = this.snow, dust = this.dust, rainbow = this.rainbow }) {
    const overcast = Math.max(rain, clouds) !== this.cover || dust !== this.dust;
    Object.assign(this, { rain, wetness, clouds, fog, snow, dust, rainbow });
    if (!this.transition) this.applyState(this.state, overcast);
  }

  applyState(s, bake = true) {
    const { rain, fog, snow, dust } = this;
    const cover = this.cover = Math.max(rain, this.clouds);
    // The directional light is the sun by day and the moon once the sun has set
    this.sunLight.color.copy(s.lightColor);
    if (dust) this.sunLight.color.lerp(DUSTY_LIGHT, dust * 0.6);
    this.sunLight.intensity = s.lightIntensity * (1 - 0.82 * cover) * (1 - 0.6 * fog) * (1 - 0.35 * dust); // clouds hide it
    this.sunLight.position.copy(s.lightDir);
    this.sunLight.updateMatrixWorld();
    this.uHazeSunDir.value.copy(s.lightDir);
    // halved: the term can't tell sunlit air from the air in the towers' shadow, which is much of a low view ray
    this.uHazeSunColor.value.copy(s.lightColor).multiplyScalar(this.sunLight.intensity * 0.5);

    this.hemiLight.color.copy(s.hemiSky);
    if (dust) this.hemiLight.color.lerp(DUSTY_LIGHT, dust * 0.65);
    this.hemiLight.groundColor.copy(s.hemiGround);
    this.skyLight = s.hemiIntensity * (1 + 0.25 * cover) * (1 + 0.25 * snow); // and scatter it
    this.hemiLight.intensity = this.skyLight + this.flash * 2.6;

    this.scene.fog.color.copy(s.fogColor);
    this.scene.fog.density = s.fogDensity * (0.86 + 0.14 * Math.max(cover, dust, fog) + 5 * rain) + FOG_DENSITY * fog;
    if (this.uFogDensity) {
      this.uFogDensity.value = this.scene.fog.density;
      this.uFogHeight.value = HAZE_HEIGHT * (FOG_HEIGHT / HAZE_HEIGHT) ** Math.min(1, fog * 2);
      this.uFogBlur.value = Math.min(0.6, fog);
    }
    uSnow.value = snow;

    // Update physical Preetham SkyMesh uniforms
    this.sky.mieCoefficient.value = s.mieCoefficient;
    this.sky.cloudCoverage.value = s.cloudCoverage + (0.95 - s.cloudCoverage) * cover;
    this.sky.cloudDensity.value = s.cloudDensity + (0.8 - s.cloudDensity) * cover;
    const skySun = this.sky.sunPosition.value.copy(s.sunDir);
    if (skySun.y < SKY_SUN_MIN_Y) {
      const k = Math.sqrt(1 - SKY_SUN_MIN_Y * SKY_SUN_MIN_Y) / Math.hypot(skySun.x, skySun.z);
      skySun.set(skySun.x * k, SKY_SUN_MIN_Y, skySun.z * k);
    }
    this.uSkyExposure.value = s.skyExposure;
    this.uNightFactor.value = s.nightFactor;
    this.uDust.value = dust;
    const lowSun = THREE.MathUtils.smoothstep(s.sunDir.y, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(s.sunDir.y, 0.45, 0.67));
    this.uRainbow.value = this.rainbow * lowSun * (1 - s.nightFactor) * Math.min(1, s.lightIntensity);
    this.uSunward.value.copy(s.lightDir);
    this.uGlowZenith.value.copy(s.glowZenith);
    this.uGlowHorizon.value.copy(s.glowHorizon);

    // The faked reflections glint with the direct light, dimmed with it (none in the twilight)
    this.cityUniforms.uSunColor.value.copy(s.lightColor).multiplyScalar(Math.min(1, s.lightIntensity));
    this.cityUniforms.uSkySunDir?.value.copy(s.lightDir);
    this.cityUniforms.uSkyTopColor.value.copy(s.skyTop);
    this.cityUniforms.uSkyHorizonColor.value.copy(s.skyHorizon);
    // On a dark day the lights are on, the street lamps' too
    this.cityUniforms.uInteriorGlow.value = s.interiorGlow + Math.max(0, Math.max(rain, dust * 0.5) - 0.4) * Math.max(0, 1 - s.interiorGlow);
    this.cityUniforms.uRoadWetness.value = Math.max(this.wetness, rain * 0.9);

    this.scene.environmentIntensity = s.envIntensity;
    if (bake) this.bakeEnvironmentMap();
  }

  /** The light of a lightning bolt: every frame, as it needs nothing baked */
  setFlash(level) {
    if (level === this.flash) return;
    this.flash = level;
    this.uFlash.value = level;
    this.hemiLight.intensity = this.skyLight + level * 2.6;
  }

  update(focusPos) {
    if (this.transition) {
      // eased in and out. Baking the sky's environment map (the fog's colour too) takes a few ms of GPU time: during a
      // change it is baked 15 times a second, and on arrival
      const now = performance.now();
      const t = Math.min(1, (now - this.transition.start) / (this.transition.seconds * 1000));
      const bake = t >= 1 || now - this.transition.baked >= 1000 / 15;
      this.applyState(blendStates(this.from, this.to, t * t * (3 - 2 * t), this.state), bake);
      if (bake) this.transition.baked = now;
      if (t >= 1) this.transition = null;
    }

    // SunLightShadow automatically fits & texel-snaps its 2 cascades to the view camera frustum
    // every frame inside SunShadowNode.renderShadow(), splitting [near, far] halfway between a uniform and a
    // logarithmic split (the near cascade ends at ~far / 4). Keep far at 300 m at street level so the near cascade
    // stays sharp, and expand it with altitude (helicopter / observatory) so shadows reach all the way down to street level.
    const altitude = focusPos && Number.isFinite(focusPos.y) ? Math.max(0, focusPos.y) : 0;
    this.sunLight.shadow.camera.far = Math.max(220, Math.min(600, 200 + altitude * 1.5));
    updateDistantShadows((this.transition ? this.to : this.state).lightDir, this.sunLight.shadow.camera.far);
  }
}

export { LightingSystem, skyDirection };
