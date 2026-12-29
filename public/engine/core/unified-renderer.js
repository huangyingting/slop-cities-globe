import * as THREE from 'three/webgpu';
import {
  pass, mrt, output, normalView, metalness, roughness,
  uniform, vec2, vec3, vec4, float, clamp, mix, dot, max, min, pow,
  screenUV, uv, Fn, Loop, If, select, rtt,
  agxToneMapping, renderOutput,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { ssgi } from 'three/addons/tsl/display/SSGINode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { lensflare } from 'three/addons/tsl/display/LensflareNode.js';
import { chromaticAberration } from 'three/addons/tsl/display/ChromaticAberrationNode.js';

export const GRAPHICS_PRESETS = {
  'igpu-eco': {
    id: 'igpu-eco',
    label: '核显流畅 (iGPU Eco)',
    renderScale: 0.65,
    upscaler: 'fsr1',
    fsrSharpness: 0.35,
    ssr: false,
    ssrScale: 0.5,
    gtao: false,
    ssgi: false,
    godrays: false,
    bloom: true,
    dof: false,
    lensflare: false,
    chromatic: false,
    shadowTile: 512,
    pixelRatio: 1.0,
    far: 980,
  },
  balanced: {
    id: 'balanced',
    label: '核显均衡 (Balanced)',
    renderScale: 0.75,
    upscaler: 'fsr1',
    fsrSharpness: 0.28,
    ssr: true,
    ssrScale: 0.5,
    gtao: true,
    ssgi: false,
    godrays: true,
    bloom: true,
    dof: false,
    lensflare: false,
    chromatic: false,
    shadowTile: 1024,
    pixelRatio: 1.0,
    far: 1550,
  },
  high: {
    id: 'high',
    label: '高画质 (High)',
    renderScale: 0.85,
    upscaler: 'fsr1',
    fsrSharpness: 0.22,
    ssr: true,
    ssrScale: 0.7,
    gtao: true,
    ssgi: false,
    godrays: true,
    bloom: true,
    dof: true,
    lensflare: true,
    chromatic: true,
    shadowTile: 2048,
    pixelRatio: 1.0,
    far: 2150,
  },
  ultra: {
    id: 'ultra',
    label: '极致 r188 (Ultra SSGI)',
    renderScale: 1.0,
    upscaler: 'fxaa',
    fsrSharpness: 0.2,
    ssr: true,
    ssrScale: 0.85,
    gtao: false,
    ssgi: true,
    godrays: true,
    bloom: true,
    dof: true,
    lensflare: true,
    chromatic: true,
    shadowTile: 2048,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    far: 2550,
  },
};

const TIME_GRADE = {
  golden: {
    exposure: 0.96, contrast: 1.06, saturation: 1.12,
    bloomStrength: 0.26, bloomThreshold: 1.18,
    wb: [1.04, 1.0, 0.95],
    godrayStrength: 0.42, godrayColor: [1.0, 0.78, 0.48],
  },
  midday: {
    exposure: 0.94, contrast: 1.03, saturation: 1.04,
    bloomStrength: 0.16, bloomThreshold: 1.38,
    wb: [1.0, 1.0, 1.01],
    godrayStrength: 0.26, godrayColor: [1.0, 0.97, 0.88],
  },
  twilight: {
    exposure: 1.08, contrast: 1.08, saturation: 1.15,
    bloomStrength: 0.36, bloomThreshold: 0.92,
    wb: [1.02, 0.96, 1.05],
    godrayStrength: 0.22, godrayColor: [0.98, 0.56, 0.42],
  },
  midnight: {
    exposure: 1.18, contrast: 1.10, saturation: 1.16,
    bloomStrength: 0.46, bloomThreshold: 0.76,
    wb: [0.94, 0.97, 1.08],
    godrayStrength: 0.08, godrayColor: [0.46, 0.62, 0.95],
  },
};

function detectDefaultPreset() {
  const dpr = window.devicePixelRatio || 1;
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isMobile || cores <= 4) return 'igpu-eco';
  if (dpr >= 2) return 'balanced';
  return 'balanced';
}

export class UnifiedRenderer {
  constructor(renderer, scene, camera, lightingSystem, options = {}) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.lighting = lightingSystem;
    this.isWebGPU = !!renderer.backend?.isWebGPUBackend;

    const initialPreset = options.preset || detectDefaultPreset();
    this.settings = {
      ...GRAPHICS_PRESETS[initialPreset],
      exposureOffset: 0,
      wetness: 0,
      rain: 0,
    };

    // Dynamic TSL uniforms (updated per-frame with zero pipeline rebuild)
    this.uExposure = uniform(0.96);
    this.uContrast = uniform(1.06);
    this.uSaturation = uniform(1.12);
    this.uWhiteBalance = uniform(new THREE.Vector3(1.04, 1.0, 0.95));
    this.uWetness = uniform(0.0);
    this.uSunScreen = uniform(new THREE.Vector2(0.5, 0.75));
    this.uGodrayIntensity = uniform(0.35);
    this.uGodrayColor = uniform(new THREE.Vector3(1.0, 0.78, 0.48));
    this.uFocusDistance = uniform(22.0);
    this.uSharpness = uniform(this.settings.fsrSharpness);

    this._bloomNode = null;
    this._pipeline = null;
    this._scenePass = null;
    this._sunVec = new THREE.Vector3();
    this._currentTimePreset = lightingSystem?.activePresetId || 'golden';

    this._applyRendererResolution();
    this._applyShadowResolution();
    this.rebuildPipeline();
  }

  getSettings() {
    return { ...this.settings };
  }

  applyPreset(presetId) {
    const p = GRAPHICS_PRESETS[presetId];
    if (!p) return this.getSettings();
    const { exposureOffset, wetness, rain } = this.settings;
    this.settings = { ...p, exposureOffset, wetness, rain };
    this.uSharpness.value = this.settings.fsrSharpness;
    this._applyRendererResolution();
    this._applyShadowResolution();
    this.rebuildPipeline();
    return this.getSettings();
  }

  updateSettings(patch) {
    if (!patch || typeof patch !== 'object') return this.getSettings();
    if (patch.preset && GRAPHICS_PRESETS[patch.preset]) {
      this.applyPreset(patch.preset);
    }

    const rebuildKeys = [
      'renderScale', 'upscaler', 'ssr', 'ssrScale', 'gtao', 'ssgi',
      'godrays', 'bloom', 'dof', 'lensflare', 'chromatic',
    ];
    let needRebuild = false;
    let needRes = false;
    let needShadow = false;

    for (const [k, v] of Object.entries(patch)) {
      if (k === 'preset') continue;
      if (this.settings[k] === v) continue;
      this.settings[k] = v;
      if (rebuildKeys.includes(k)) needRebuild = true;
      if (k === 'pixelRatio' || k === 'far') needRes = true;
      if (k === 'shadowTile') needShadow = true;
      if (k === 'fsrSharpness') this.uSharpness.value = Number(v) || 0.25;
      if (k === 'wetness') this.uWetness.value = Math.max(0, Math.min(1, Number(v) || 0));
    }

    // Mutually exclusive AO backends: enabling SSGI disables standalone GTAO to avoid double-darkening
    if (patch.ssgi === true && this.settings.gtao) {
      this.settings.gtao = false;
      needRebuild = true;
    } else if (patch.gtao === true && this.settings.ssgi) {
      this.settings.ssgi = false;
      needRebuild = true;
    }

    // Lensflare depends on bloom pass
    if (patch.lensflare === true && !this.settings.bloom) {
      this.settings.bloom = true;
      needRebuild = true;
    }

    if (needRes) this._applyRendererResolution();
    if (needShadow) this._applyShadowResolution();
    if (needRebuild) this.rebuildPipeline();
    return this.getSettings();
  }

  _applyRendererResolution() {
    const pr = Math.max(0.75, Math.min(2, Number(this.settings.pixelRatio) || 1));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  _applyShadowResolution() {
    const tile = Number(this.settings.shadowTile) || 1024;
    const sun = this.lighting?.sunLight;
    if (sun?.shadow?.mapSize) {
      sun.shadow.mapSize.set(tile, tile);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.needsUpdate = true;
    }
  }

  _buildVolumetricSunShafts(sceneDepthNode) {
    // Fast 12-step radial screen-space occlusion shafts compatible with BOTH WebGPU reversed depth & WebGL2 depth
    const isWebGPU = this.isWebGPU;
    const sunScreen = this.uSunScreen;
    const intensity = this.uGodrayIntensity;
    const rayColor = this.uGodrayColor;

    return Fn(() => {
      const baseUV = screenUV;
      const toSun = sunScreen.sub(baseUV);
      const distToSun = toSun.length();
      const stepVec = toSun.mul(float(1.0 / 12.0)).mul(float(0.82));

      // Simple screen-space blue-ish hash jitter to eliminate banding at 12 samples
      const jitter = dot(baseUV, vec2(12.9898, 78.233)).sin().mul(43758.5453).fract();
      const sampleUV = baseUV.add(stepVec.mul(jitter)).toVar();
      const accum = float(0.0).toVar();
      const decay = float(1.0).toVar();

      Loop(12, () => {
        const clampedUV = clamp(sampleUV, vec2(0.002), vec2(0.998));
        const d = sceneDepthNode.sample(clampedUV).r;
        // WebGPU uses reversed-Z (sky near 0.0); WebGL2 uses standard-Z (sky near 1.0)
        const isSky = select(
          isWebGPU ? d.lessThan(float(0.0008)) : d.greaterThan(float(0.9992)),
          float(1.0),
          float(0.0),
        );
        accum.addAssign(isSky.mul(decay));
        decay.mulAssign(float(0.88));
        sampleUV.addAssign(stepVec);
      });

      const radialFalloff = clamp(float(1.0).sub(distToSun.mul(0.85)), 0.0, 1.0);
      const mask = accum.div(12.0).mul(pow(radialFalloff, float(1.8)));
      return rayColor.mul(mask.mul(intensity));
    })();
  }

  rebuildPipeline() {
    const cfg = this.settings;
    const scale = Math.max(0.5, Math.min(1.0, Number(cfg.renderScale) || 0.75));
    const needsMRT = !!(cfg.ssr || cfg.gtao || cfg.ssgi);

    const scenePass = pass(this.scene, this.camera);
    scenePass.setResolutionScale(scale);
    if (needsMRT) {
      scenePass.setMRT(mrt({
        output,
        normal: normalView,
        metalrough: vec2(metalness, roughness),
      }));
    }
    this._scenePass = scenePass;

    const sceneColor = scenePass.getTextureNode('output');
    const sceneDepth = scenePass.getTextureNode('depth');
    const sceneNormal = needsMRT ? scenePass.getTextureNode('normal') : null;
    const mrNode = needsMRT ? scenePass.getTextureNode('metalrough') : null;

    let hdrRgb = sceneColor.rgb;

    // 1. Ambient Occlusion / Global Illumination (Three.js r188)
    if (cfg.ssgi && sceneNormal) {
      try {
        const giPass = ssgi(sceneColor, sceneDepth, sceneNormal, this.camera);
        giPass.resolutionScale = Math.max(0.35, scale * 0.55);
        giPass.sliceCount.value = 1;
        giPass.stepCount.value = 8;
        giPass.radius.value = 14;
        giPass.giIntensity.value = 4.2;
        giPass.aoIntensity.value = 1.15;
        giPass.useTemporalFiltering = false;
        const aoTerm = clamp(giPass.getAONode(), 0.28, 1.0);
        const giTerm = giPass.getGINode();
        hdrRgb = hdrRgb.mul(aoTerm).add(giTerm.mul(0.55));
      } catch (err) {
        console.warn('[UnifiedRenderer] SSGI fallback:', err);
      }
    } else if (cfg.gtao && sceneNormal) {
      try {
        const aoPass = ao(sceneDepth, sceneNormal, this.camera);
        aoPass.resolutionScale = Math.max(0.35, scale * 0.5);
        aoPass.samples.value = 8;
        aoPass.radius.value = 1.1;
        aoPass.distanceExponent.value = 1.4;
        const denoisedAO = denoise(aoPass.getTextureNode(), {
          depth: sceneDepth,
          normal: sceneNormal,
          camera: this.camera,
          quality: 'fast',
        });
        const aoFactor = clamp(denoisedAO.r, 0.32, 1.0);
        hdrRgb = hdrRgb.mul(mix(float(1.0), aoFactor, float(0.85)));
      } catch (err) {
        console.warn('[UnifiedRenderer] GTAO fallback:', err);
      }
    }

    // 2. Screen-Space Reflections (Three.js r188 SSRNode + wet-road boost)
    if (cfg.ssr && sceneNormal && mrNode) {
      try {
        const metalNode = mrNode.r;
        const roughNode = mrNode.g;
        const ssrPass = ssr(sceneColor, sceneDepth, sceneNormal, {
          metalnessNode: metalNode,
          roughnessNode: roughNode,
          camera: this.camera,
          reflectNonMetals: true,
          binaryRefine: true,
        });
        ssrPass.resolutionScale = Math.max(0.35, Math.min(0.85, (cfg.ssrScale || 0.5) * scale));
        ssrPass.maxDistance.value = 42;
        ssrPass.thickness.value = 0.22;
        ssrPass.intensity.value = 0.85;
        ssrPass.quality.value = cfg.id === 'ultra' ? 0.75 : 0.45;
        const reflStrength = ssrPass.a.mul(float(0.62).add(this.uWetness.mul(0.35)));
        hdrRgb = mix(hdrRgb, ssrPass.rgb, clamp(reflStrength, 0.0, 0.92));
      } catch (err) {
        console.warn('[UnifiedRenderer] SSR fallback:', err);
      }
    }

    // 3. Fast TSL Volumetric Sun Shafts (works with SunLight CSM on iGPU!)
    if (cfg.godrays) {
      try {
        const shafts = this._buildVolumetricSunShafts(sceneDepth);
        hdrRgb = hdrRgb.add(shafts);
      } catch (err) {
        console.warn('[UnifiedRenderer] Godrays fallback:', err);
      }
    }

    // 4. HDR Bloom + r188 Optical Lensflare
    this._bloomNode = null;
    if (cfg.bloom) {
      const grade = TIME_GRADE[this._currentTimePreset] || TIME_GRADE.golden;
      const bloomPass = bloom(vec4(hdrRgb, 1.0), grade.bloomStrength, 0.36, grade.bloomThreshold);
      this._bloomNode = bloomPass;
      hdrRgb = hdrRgb.add(bloomPass.rgb);

      if (cfg.lensflare) {
        try {
          const flare = lensflare(bloomPass, {
            threshold: 1.05,
            ghostSamples: 4,
            ghostSpacing: 0.26,
            ghostAttenuationFactor: 22,
            downSampleRatio: 4,
          });
          hdrRgb = hdrRgb.add(flare.rgb.mul(0.35));
        } catch (err) {
          console.warn('[UnifiedRenderer] Lensflare fallback:', err);
        }
      }
    }

    // 5. Three.js r188 Depth of Field (auto-focus on active player/vehicle)
    let composed = vec4(hdrRgb, 1.0);
    if (cfg.dof) {
      try {
        const viewZ = scenePass.getViewZNode();
        composed = dof(composed, viewZ, this.uFocusDistance, float(38.0), float(1.8));
      } catch (err) {
        console.warn('[UnifiedRenderer] DoF fallback:', err);
      }
    }

    // 6. Subtle Optical Chromatic Aberration
    if (cfg.chromatic) {
      try {
        composed = chromaticAberration(composed, float(0.45), vec2(0.5, 0.5), float(1.06));
      } catch (err) {
        console.warn('[UnifiedRenderer] ChromaticAberration fallback:', err);
      }
    }

    // 7. Exposure + AgX Tone Mapping + Film Grading + sRGB Output Transform
    const balancedRgb = composed.rgb.mul(this.uWhiteBalance);
    const tonemapped = agxToneMapping(balancedRgb, this.uExposure);
    const luma = dot(tonemapped, vec3(0.2126, 0.7152, 0.0722));
    const saturated = mix(vec3(luma), tonemapped, this.uSaturation);
    const contrasted = clamp(saturated.sub(0.5).mul(this.uContrast).add(0.5), 0.0, 1.0);
    const displayNode = renderOutput(vec4(contrasted, 1.0));

    // 8. Final Upscaler / Anti-Aliasing Stage
    let finalOutput = displayNode;
    if (cfg.upscaler === 'fsr1') {
      try {
        const lowResRT = rtt(displayNode, null, null, { depthBuffer: false, resolutionScale: scale });
        finalOutput = fsr1(lowResRT, this.uSharpness, false);
      } catch (err) {
        console.warn('[UnifiedRenderer] FSR1 fallback:', err);
        finalOutput = displayNode;
      }
    } else if (cfg.upscaler === 'fxaa') {
      try {
        finalOutput = fxaa(displayNode);
      } catch (err) {
        console.warn('[UnifiedRenderer] FXAA fallback:', err);
        finalOutput = displayNode;
      }
    }

    this._pipeline = new THREE.RenderPipeline(this.renderer, finalOutput);
    this._pipeline.outputColorTransform = false;
  }

  updatePerFrame(dt, focusTarget) {
    const presetName = this.lighting?.activePresetId || 'golden';
    this._currentTimePreset = presetName;
    const g = TIME_GRADE[presetName] || TIME_GRADE.golden;

    const targetExposure = Math.max(0.45, Math.min(2.2, g.exposure + (this.settings.exposureOffset || 0)));
    const alpha = Math.min(1, dt * 4);
    this.uExposure.value += (targetExposure - this.uExposure.value) * alpha;
    this.uContrast.value += (g.contrast - this.uContrast.value) * alpha;
    this.uSaturation.value += (g.saturation - this.uSaturation.value) * alpha;
    this.uWhiteBalance.value.x += (g.wb[0] - this.uWhiteBalance.value.x) * alpha;
    this.uWhiteBalance.value.y += (g.wb[1] - this.uWhiteBalance.value.y) * alpha;
    this.uWhiteBalance.value.z += (g.wb[2] - this.uWhiteBalance.value.z) * alpha;

    if (this._bloomNode) {
      this._bloomNode.strength.value += (g.bloomStrength - this._bloomNode.strength.value) * alpha;
      this._bloomNode.threshold.value += (g.bloomThreshold - this._bloomNode.threshold.value) * alpha;
    }

    // Project SunLight position into screen UV for TSL Volumetric Sun Shafts
    const sun = this.lighting?.sunLight;
    if (sun && this.camera) {
      this._sunVec.copy(sun.position).normalize().multiplyScalar(500).add(this.camera.position);
      this._sunVec.project(this.camera);
      const sx = this._sunVec.x * 0.5 + 0.5;
      const sy = 1.0 - (this._sunVec.y * 0.5 + 0.5);
      const inFront = this._sunVec.z >= -1 && this._sunVec.z <= 1;
      const distOff = Math.hypot(sx - 0.5, sy - 0.5);
      const vis = inFront ? Math.max(0, 1 - Math.max(0, distOff - 0.45) * 1.4) : 0;
      this.uSunScreen.value.set(sx, sy);
      this.uGodrayIntensity.value = g.godrayStrength * vis * (1 - (this.settings.rain || 0) * 0.55);
      this.uGodrayColor.value.set(g.godrayColor[0], g.godrayColor[1], g.godrayColor[2]);
    } else {
      this.uGodrayIntensity.value = 0;
    }

    // Smooth auto-focus distance for DepthOfFieldNode
    if (focusTarget && this.camera) {
      const dist = this.camera.position.distanceTo(focusTarget);
      const clamped = Math.max(4, Math.min(260, dist));
      this.uFocusDistance.value += (clamped - this.uFocusDistance.value) * Math.min(1, dt * 6);
    }
  }

  render() {
    if (this._pipeline) {
      this._pipeline.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  resize() {
    this._applyRendererResolution();
  }

  getInternalResolution() {
    const w = Math.round(window.innerWidth * this.settings.pixelRatio * this.settings.renderScale);
    const h = Math.round(window.innerHeight * this.settings.pixelRatio * this.settings.renderScale);
    return `${w}×${h}`;
  }
}
