# Slop Cities

Spin the globe, pick a city, and walk, drive, cycle or fly through it. Live at
[huangyingting.github.io/slop-cities-globe](https://huangyingting.github.io/slop-cities-globe/).

New York and Barcelona run in this site's own engine; the other cities of
[zz85/slop-cities](https://github.com/zz85/slop-cities) open on their own sites, in a frame. The native cities need a
browser with WebGPU (current Chrome, Edge or Safari).

Built with Next.js (static export), React Three Fiber and three.js r188.

## How it fits together

- `app/`, `components/`: the city select screen, the in-game HUD and `components/ui/`, the site's own select, tooltip,
  slider and switch. `components/CityCanvas.tsx` connects a running city to React.
- `engine/core/city-runtime.js` builds any city pack into a running world. `graphics-settings.js` has the quality presets.
- `engine/render/`: the shared pipeline. G-buffer, GTAO, screen-space and traced building reflections, deferred lighting,
  sky and bounce light in the streets, soft sun shadows, auto exposure, AgX grading and FSR 1 upscaling.
- `engine/shared/`: physics, controls, sound, trees and the map's theme.
- `cities/<city>/city-pack.js`: what the runtime needs to know of a city. Register new ones in `cities/registry.ts`.
  Large geodata streams from the original projects' sites at runtime.

`python3 scripts/sync-new-york.py` refreshes New York's models from a pinned commit of the original. Barcelona's are
maintained here.

## Develop

```bash
npm install
npm run dev
npm run build        # static site in ./out
```

## Deploy to GitHub Pages

Set the repo's Pages source to **GitHub Actions**; `.github/workflows/deploy.yml` builds with `NEXT_PUBLIC_BASE_PATH=/<repo-name>` and publishes `out/`. For a user/org root site, leave `NEXT_PUBLIC_BASE_PATH` empty.

## Credits

New York is based on [mrdoob/slop-newyork](https://github.com/mrdoob/slop-newyork) and Barcelona on
[biko8/slop-barcelona](https://github.com/biko8/slop-barcelona), both MIT licensed (see `THIRD_PARTY_NOTICES.md`).
Barcelona's street data is from OpenStreetMap, © OpenStreetMap contributors.
