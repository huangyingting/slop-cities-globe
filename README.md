# Slop Cities — Unified 3D Globe & Three.js r188 Engine

A unified 3D Earth globe and shared **Three.js `0.188.0` WebGPU/TSL engine** built with Next.js static export (`output: 'export'`) for GitHub Pages, based on [zz85/slop-cities](https://github.com/zz85/slop-cities).

## Architecture (Option 2: Unified Core Engine + City Packs)

- **Shared Engine Core (`public/engine/`)**:
  - `runner.html` + `core/unified-runtime.js`: Single static city runner dynamically loading `three@0.188.0` (`WebGPURenderer` + `TSL` + `addons`) from jsDelivr via importmap.
  - `core/unified-renderer.js`: Unified **Three.js r188 TSL `RenderPipeline`** tuned for integrated GPUs (iGPUs) through high-end GPUs, featuring 4 presets (`iGPU Eco`, `Balanced`, `High`, `Ultra SSGI`) and live toggles for:
    - **FSR1 Upscaling (`FSR1Node`)** & **FXAA (`FXAANode`)** + dynamic Render Scale (`50%–100%`)
    - **Screen-Space Reflections (`SSRNode`)** with non-metal roughness support for wet streets
    - **GTAO + Fast Denoise (`GTAONode` + `DenoiseNode`)** & **SSGI (`SSGINode`)**
    - **TSL Volumetric Sun Shafts (Godrays)** compatible with CSM `SunLight` & reversed-Z depth
    - **HDR Bloom (`BloomNode`) + AgX Tone Mapping**, **Optical Lensflare (`LensflareNode`)**, **Auto-Focus Depth of Field (`DepthOfFieldNode`)**, and **Chromatic Aberration**
  - `core/weather.js`: 1-draw-call 3D Rain streaks + live Wet Road roughness modifier that pairs with `SSRNode`.
  - `shared/` (12 deduplicated modules, ~160 KB): Vehicle physics, spatial Web Audio synthesis/acoustics, touch & gamepad controls, building collision, polygon/batching utilities shared across city packs.
- **Extracted City Packs (`public/cities/`)**:
  - **New York (`public/cities/new-york/`)** — extracted & converted from `mrdoob/slop-newyork` (Walk / Drive / Cycle / Fly, 11 cameras, 9 landmarks, interactive Street Atlas).
  - **Barcelona (`public/cities/barcelona/`)** — extracted & converted from `biko8/slop-barcelona` (Walk / Drive / Cycle / Scooter / Fly, 11 cameras, 10 landmarks, interactive Street Atlas).
  - Heavy binary/footprint geodata (`nyc-geodata.js`, `building-geodata.bin.gz`, `tree-geodata.bin.gz`, `bcn-geodata.js`, `bcn-metro.js`) is **streamed dynamically** from upstream at runtime to keep this repository lightweight (< 3 MB) and GitHub Pages friendly.
- **Recreated Unified Control HUD (`components/GameView.tsx`)**:
  - Unified mode switcher (`[1–5]`), follow & scenic cameras (`[V]`), time-of-day switcher, landmark teleports, street atlas (`[M]`), spatial audio (`[N]`), live GPU telemetry (FPS, frame ms, internal resolution, draw calls), and the slide-out **r188 Graphics & Weather Panel (`[G]`)**.
  - All 67 cities from `zz85/slop-cities` remain browsable on the 3D globe (highlighting unified r188 cities in cyan, with external preview fallback for unported cities).

## Develop

```bash
npm install
npm run dev
npm run build        # static site in ./out
```

## Re-extract / Refresh City Packs

```bash
python3 scripts/setup-unified-cities.py
```

## Deploy to GitHub Pages

Set the repo's Pages source to **GitHub Actions**; `.github/workflows/deploy.yml` builds with `NEXT_PUBLIC_BASE_PATH=/<repo-name>` and publishes `out/`. For a user/org root site, leave `NEXT_PUBLIC_BASE_PATH` empty.
