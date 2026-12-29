import * as THREE from 'three/webgpu';
import {
  Fn, If, Loop, float, int, ivec2, uniform, dot, pow, getViewPosition, isBackgroundDepth, texture, sample, normalView, positionViewDirection, metalness, roughness,
  specularColorBlended, ambientOcclusion, unpackOctahedralToNormal, builtinAOContext,
  builtinIndirectSpecularContext, builtinIndirectDiffuseContext, context, rtt, screenUV, textureSize, min, max, mix, vec2, vec3, vec4, smoothstep
} from 'three/tsl';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { reprojectedBeauty } from 'three/addons/tsl/display/ReprojectedBeautyNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { chromaticAberration } from 'three/addons/tsl/display/ChromaticAberrationNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { createDeferredPasses } from './deferred.js';
import { createPostProcessing } from './post-processing.js';
import { createBuildingReflections } from './building-reflections.js';

// The render pipeline: G-buffer -> ambient occlusion & reflections -> deferred lighting -> scene (what stays forward) ->
// bloom & filmic toning -> FSR 1 upscaling
// GTAO and SSR run on the G-buffer, before anything is lit, so the lighting itself applies both: the occlusion dims
// only the ambient light, and the reflections replace the part of the environment reflection that is on screen,
// shaded by the surface's own BRDF.

/** `streetLight`, `heightMap` & `shade`: the light worked out from the height map of the city (street-light.js, city-light.js) */
function createRendering({ renderer, scene, camera, lightingSystem, streetLight, heightMap, shade, cityUniforms, settings }) {
  // Everything before the upscaling renders at a lower resolution (the scene with MSAA) and FidelityFX Super Resolution 1
  // reconstructs that of the display. `renderScale` is per CSS pixel, so that a high-density display costs no more.
  const pixelRatio = () => renderer.getPixelRatio();
  const renderScale = (ratio) => Math.min(1, settings.renderScale / ratio);
  const RENDER_SCALE = renderScale(pixelRatio());

  // SSR traces the glossy surfaces with metalness (the ones the materials make mirror their surroundings) and fades out
  // with distance and roughness, so it spends its rays on visible reflections.
  const SSR_DISTANCE = 360;
  const SSR_ROUGHNESS = 0.75;

  const { gBuffer, edges, lightingPass, litScene, scenePass } = createDeferredPasses(scene, camera, renderer.samples, RENDER_SCALE);
  const gBufferDepth = gBuffer.getTextureNode('depth');
  const gBufferNormal = sample((uv) => unpackOctahedralToNormal(gBuffer.getTextureNode('normal').sample(uv).rg));
  const gBufferGloss = gBuffer.getTextureNode('gloss');

  // Ground Truth Ambient Occlusion: contact shading under cars and people and along the foot of every wall
  const aoPass = ao(gBufferDepth, gBufferNormal, camera);
  aoPass.radius.value = 2.0;
  // Edge-aware filter for GTAO's per-pixel noise pattern (no TRAA to resolve it over time)
  const occlusion = denoise(aoPass.getTextureNode(), { depth: gBufferDepth, normal: gBufferNormal, camera });

  // Reflections trace the lit scene of the previous frame, moved to where its surfaces are now. Towards the edges of the
  // screen, where they would end abruptly, they give way to the environment.
  const history = reprojectedBeauty(scenePass, gBuffer);
  const reflectedScene = sample((uv) => {
    // At the centre of a pixel, whose depth it checks last frame's against: off it, the walls along a street are so
    // steep in depth that the check fails and leaves holes. A thin edge that passes in part still counts in full.
    const size = vec2(textureSize(gBufferDepth)).toConst();
    const lit = history.sample(uv.mul(size).floor().add(0.5).div(size)).toVar();
    const edge = min(min(uv.x, uv.x.oneMinus()), min(uv.y, uv.y.oneMinus()));
    return vec4(lit.rgb, lit.a.mul(4).min(1).mul(smoothstep(0.0, 0.1, edge)));
  });
  const ssrPass = ssr(reflectedScene, gBufferDepth, gBufferNormal, {
    metalnessNode: gBufferGloss.r.greaterThan(1 - SSR_ROUGHNESS).select(gBufferGloss.g, 0), // only skips the pixels SSR doesn't reflect on
    camera,
    binaryRefine: true // refines the hits of the few coarse steps below, which keeps reflection edges precise
  });
  ssrPass.blurQuality = 1;
  ssrPass.maxDistance.value = 42;
  ssrPass.thickness.value = 0.85;
  ssrPass.quality.value = 0.25;

  // An effect that is off isn't rendered (see compose()); these hide what it last left behind, without compiling a material again
  const aoAmount = uniform(1), ssrAmount = uniform(1);

  // What the materials take from the effects: the occlusion, and the reflected radiance with its coverage in alpha
  // (scaling both hands the rest back to the environment). They sample plain textures: a pass texture node would set
  // its effect up again, SSR's shader included, for every material that is compiled.
  // Surfaces that aren't metallic are left out, so that the blur by roughness never bleeds onto matte neighbours, and the
  // sample and the lift are skipped where nothing reflects. That is decided per pixel, not when a material's shader is
  // built: three.js shares one shader between materials that differ only in the value of their roughness.
  const blurredReflections = (rough) => {
    const node = ssrPass.getBlurredTextureNode(rough);
    return texture(node.value, screenUV).level(node.levelNode);
  };
  const reflections = createBuildingReflections({
    cityUniforms, camera, lighting: lightingSystem, map: heightMap, heights: streetLight.heights, shade,
    depth: gBufferDepth, gloss: gBufferGloss, normals: gBuffer.getTextureNode('normal'),
    ssr: { node: (rough) => blurredReflections(rough).mul(ssrAmount), distance: SSR_DISTANCE, roughness: SSR_ROUGHNESS }, resolutionScale: RENDER_SCALE
  });
  const sceneReflections = Fn(() => {
    const result = vec4(0).toVar();
    If(metalness.greaterThan(0), () => {
      const hit = texture(reflections.value, screenUV).level(0).toVar();
      If(hit.a.greaterThan(0), () => {
        // The materials dim their reflections by how much of the surroundings hides the sky (street-light.js &
        // GTAO). What the rays found is those very surroundings, so it is lifted by as much beforehand: the specular occlusion of
        // PhysicalLightingModel.ambientOcclusion(), undone. Without it, puddles keep a quarter of their reflections.
        const facing = normalView.dot(positionViewDirection).clamp();
        const visible = ambientOcclusion.sub(facing.add(ambientOcclusion).pow(roughness.mul(-16).sub(1).exp2()).oneMinus()).clamp();
        const a = specularColorBlended.mul(2.0404).sub(0.3324);
        const b = specularColorBlended.mul(-4.7951).add(0.6417);
        const c = specularColorBlended.mul(2.7552).add(0.6903);
        const multiBounce = max(vec3(visible), a.mul(visible).add(b).mul(visible).add(c).mul(visible));
        result.assign(hit.mul(vec4(multiBounce.max(0.05).reciprocal(), 1)));
      });
    });
    return result;
  })();
  const contact = mix(float(1), texture(occlusion.getTexture(), screenUV).r, aoAmount);
  lightingPass.contextNode = builtinAOContext(
    contact.mul(streetLight.visibility),
    builtinIndirectDiffuseContext(vec4(streetLight.bounce.mul(contact), 0), builtinIndirectSpecularContext(sceneReflections))
  );
  scenePass.contextNode = context(lightingPass.contextNode, { invariant: true }); // on the G-buffer's very depth

  // Of the optional effects: the distance of what is in view, for the depth of field, and the shafts of light around the sun
  const depthAt = (uv) => gBufferDepth.load(ivec2(uv.clamp(0, 0.9999).mul(vec2(textureSize(gBufferDepth))))).level(int(0)).r;
  const projectionInverse = uniform(camera.projectionMatrixInverse); // not a full-screen pass's own camera's
  const viewZ = Fn(() => getViewPosition(screenUV, depthAt(screenUV), projectionInverse).z)();
  const sunOnScreen = uniform(new THREE.Vector2(0.5, 0.5));
  const shaftColor = uniform(new THREE.Color(0));
  const SHAFT_STEPS = 14;
  const sunShafts = rtt(Fn(() => {
    const toSun = sunOnScreen.sub(screenUV).toConst();
    const jitter = dot(screenUV, vec2(12.9898, 78.233)).sin().mul(43758.5453).fract().toConst();
    const sum = float(0).toVar(), weight = float(1).toVar();
    Loop(SHAFT_STEPS, ({ i }) => {
      const at = screenUV.add(toSun.mul(float(i).add(jitter).div(SHAFT_STEPS).mul(0.85))).toConst();
      sum.addAssign(isBackgroundDepth(depthAt(at)).select(weight, 0));
      weight.mulAssign(0.92);
    });
    const near = float(1).sub(toSun.length().mul(0.9)).clamp();
    return vec4(shaftColor.mul(sum.div(SHAFT_STEPS)).mul(pow(near, 2.5)), 1);
  })(), null, null, { depthBuffer: false });

  const colorGrade = createPostProcessing(renderer, scenePass.getTextureNode(), { sunShafts, viewZ });
  const renderPipeline = new THREE.RenderPipeline(renderer);
  renderPipeline.outputColorTransform = false; // already in colorGrade
  let graded = null, upscaler = null;

  /** Puts the last passes together from the effects that are on. Only these compile again. */
  function compose(effects = settings) {
    aoAmount.value = effects.gtao ? 1 : 0;
    ssrAmount.value = effects.ssr ? 1 : 0;
    graded?.dispose();
    upscaler?.dispose();
    let picture = colorGrade.compose(effects);
    if (effects.chromatic) picture = chromaticAberration(picture, float(0.35), vec2(0.5), float(1.02));
    graded = rtt(picture, null, null, { depthBuffer: false });
    upscaler = effects.upscaler === 'fsr1' ? fsr1(graded, sharpness) : null;
    const upscaled = upscaler ? upscaler.getTextureNode() : graded;
    // Plain textures don't tell the scene pass to wait for the effects, so the final pass names them first. The G-buffer goes
    // before GTAO, which would have it clear to white.
    renderPipeline.outputNode = Fn(() => {
      gBuffer.getTextureNode().toVar();
      if (effects.gtao) occlusion.getTextureNode().toVar();
      if (effects.ssr) ssrPass.getTextureNode().toVar();
      reflections.toVar();
      if (edges) edges.toVar();
      litScene.toVar();
      scenePass.getTextureNode().toVar(); // sets it up before the G-buffer first renders, which clears their shared depth through it
      return upscaled;
    })();
    renderPipeline.needsUpdate = true;
    updateResolution();
  }
  const sharpness = uniform(0.2);

  /** Call it when the render scale changes, or the window: it may have moved to another display. */
  function updateResolution() {
    const ratio = pixelRatio();
    const scale = renderScale(ratio);
    for (const node of [gBuffer, lightingPass, scenePass, edges, litScene, reflections, graded]) node?.setResolutionScale(scale);
    // The effects take as many pixels per CSS pixel on every display. They are soft, so more of them hardly shows.
    aoPass.resolutionScale = 0.5 * scale;
    ssrPass.resolutionScale = scale;
    sunShafts.setResolutionScale(0.35 / ratio);
    colorGrade.bloomPass.setResolutionScale(0.35 / ratio); // as wide a glow on every display
    cityUniforms.uMipBias.value = Math.log2(scale);
  }

  const toSun = new THREE.Vector3(), forward = new THREE.Vector3();
  /** Every frame. `focus`: what the depth of field is focused on */
  function update(dt, focus) {
    colorGrade.update(dt);
    if (settings.godrays) {
      const { sunLight } = lightingSystem;
      toSun.copy(sunLight.position).normalize();
      const ahead = toSun.dot(camera.getWorldDirection(forward));
      toSun.multiplyScalar(1000).add(camera.position).project(camera);
      sunOnScreen.value.set(toSun.x * 0.5 + 0.5, 0.5 - toSun.y * 0.5);
      const amount = ahead > 0 ? Math.min(1, ahead * 1.5) * 0.09 * sunLight.intensity * (1 - lightingSystem.rain) : 0;
      shaftColor.value.copy(sunLight.color).multiplyScalar(amount);
    }
    if (settings.dof && focus) {
      const distance = Math.max(4, Math.min(200, camera.position.distanceTo(focus)));
      colorGrade.focusDistance.value += (distance - colorGrade.focusDistance.value) * Math.min(1, dt * 6);
    }
  }

  // The first frame sets up every effect, whose targets the materials sample from then on
  compose({ ...settings, gtao: true, ssr: true });

  function dispose() {
    renderPipeline.dispose();
    for (const node of [gBuffer, lightingPass, scenePass, edges, litScene, reflections, graded, upscaler, sunShafts, aoPass, occlusion, ssrPass, history, colorGrade.bloomPass]) node?.dispose?.();
  }

  return { renderPipeline, colorGrade, compose, update, updateResolution, dispose, passes: [gBuffer, lightingPass, scenePass] };
}

export { createRendering };
