# Slop Cities — Unified 3D Globe & Three.js r188 React Three Fiber Engine

A unified 3D Earth globe and shared **Next.js + React Three Fiber (`@react-three/fiber` v9) + Three.js `0.188.0` WebGPU/TSL engine** compiled as a static site (`output: 'export'`) for GitHub Pages, based on [zz85/slop-cities](https://github.com/zz85/slop-cities).

## Architecture (Native Next.js + React Three Fiber Unified Engine)

- **Native React Three Fiber 3D Views (`components/`)**:
  - `components/Globe.tsx`: Declarative `@react-three/fiber` 3D Earth globe with atmosphere shader, starfield, animated city pins (cyan for unified cities), and camera fly-to controls.
  - `components/UnifiedCityCanvas.tsx`: Native `@react-three/fiber` `<Canvas>` with an async `THREE.WebGPURenderer` + `ClusteredLighting` factory, driving our shared `UnifiedRenderer` TSL `RenderPipeline` inside `useFrame(..., 1)` with **zero iframes and zero `postMessage`** — directly wired to React HUD controls, inline Minimap, and Street Atlas with full GPU/listener cleanup on unmount.
- **Shared Engine Core (`engine/`)**:
  - `engine/core/unified-renderer.js`: Unified **Three.js r188 TSL `RenderPipeline`** tuned for integrated GPUs (iGPUs) through high-end GPUs, featuring 4 presets (`iGPU Eco`, `Balanced`, `High`, `Ultra SSGI`) and live toggles for:
    - **FSR1 Upscaling (`FSR1Node`)** & **FXAA (`FXAANode`)** + dynamic Render Scale (`50%–100%`)
    - **Screen-Space Reflections (`SSRNode`)** with non-metal roughness support for wet streets
    - **GTAO + Fast Denoise (`GTAONode` + `DenoiseNode`)** & **SSGI (`SSGINode`)**
    - **TSL Volumetric Sun Shafts (Godrays)** compatible with CSM `SunLight` & reversed-Z depth
    - **HDR Bloom (`BloomNode`) + AgX Tone Mapping**, **Optical Lensflare (`LensflareNode`)**, **Auto-Focus Depth of Field (`DepthOfFieldNode`)**, and **Chromatic Aberration**
  - `engine/core/weather.js`: 1-draw-call 3D Rain streaks + live Wet Road roughness modifier that pairs with `SSRNode`.
  - `engine/core/lifecycle.ts`: Automatic listener scope tracking so switching `Globe ↔ New York ↔ Barcelona` leaves zero leaked listeners.
  - `engine/shared/` (13 deduplicated modules): Vehicle physics, spatial Web Audio synthesis/acoustics, touch & gamepad controls, building collision, city context, polygon/batching utilities shared across all city packs.
- **Code-Split Extracted City Packs (`cities/`)**:
  - `cities/registry.ts`: Lazy `import()` registry so Next.js/Turbopack splits each city into its own on-demand JS chunk.
  - **New York (`cities/new-york/`)** — extracted & converted from `mrdoob/slop-newyork` (Walk / Drive / Cycle / Fly, 11 cameras, 9 landmarks, interactive Street Atlas).
  - **Barcelona (`cities/barcelona/`)** — extracted & converted from `biko8/slop-barcelona` (Walk / Drive / Cycle / Scooter / Fly, 11 cameras, 10 landmarks, interactive Street Atlas).
  - Heavy binary/footprint geodata (`nyc-geodata.js`, `building-geodata.bin.gz`, `tree-geodata.bin.gz`, `bcn-geodata.js`, `bcn-metro.js`) is **streamed dynamically at runtime** to keep static bundles lightweight and GitHub Pages friendly.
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
