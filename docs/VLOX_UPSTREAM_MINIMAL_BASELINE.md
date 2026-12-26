# Upstream Vlox Minimal baseline

## Purpose

Start from the official VloxMinimal example rather than extending the bespoke compatibility harness. This page is a direct, deliberately small reproduction of the upstream Babylon Classic startup sequence.

## Upstream source

- Repository: https://github.com/Divine-Star-Software/DivineVoxelEngine
- Example: `demos/VloxMinimal/src/App.ts`
- Demo entry reference: https://github.com/Divine-Star-Software/DivineVoxelEngine/tree/main/demos/VloxMinimal
- Vlox core: `@divinevoxel/vlox@0.0.86`
- Babylon renderer: `@divinevoxel/vlox-babylon@0.0.65`
- Babylon engine: `@babylonjs/core`

## What this reproduction retains

- The upstream worker-count formula based on `navigator.hardwareConcurrency`.
- Separate world, mesher, and generator module workers.
- The Classic Vlox Babylon renderer and upstream texture/voxel registration.
- The upstream skybox, FreeCamera configuration, and render-loop ordering.
- The upstream initial `start-world` task dispatch after the render loop starts.
- The official minimal world worker and flat minimal world generator already used by the compatibility slice.

## Local adaptation

The page mounts the canvas inside `#view`, reports startup/worker state, and samples the actual world worker and Babylon scene to confirm geometry exists. The upstream worker-count formula is retained with a minimum of one mesher and one generator worker so low-core browsers do not accidentally start zero workers. Worker entry points are written as statically analyzable `new Worker(new URL(..., import.meta.url), { type: "module" })` expressions so Vite can emit them as production worker chunks.

## Verified production-browser result

GitHub Actions run `52014677166` built the production site and opened `vlox-minimal.html` through Vite Preview in Playwright Chromium 161.0.8219.4. The browser reported four logical CPUs, so the official allocation formula produced one worker per role.

Observed result:

- Vlox renderer initialization: 524 ms from page start.
- `StartRenderer` resolved: 1,041 ms.
- World worker reported `dve_box` registered, 1,193 active sectors, and one generator.
- Babylon created 70 non-skybox voxel meshes with 143,360 vertices.
- First verified voxel geometry: 6,105 ms from page start.
- Worker errors: none. Browser page errors and console errors: none.
- Dedicated production-page Playwright test: 1 passed in 14.4 seconds.

The CI proof is a real production build served by Vite Preview, not a mocked scene or a worker-start-only check.

## Qualification boundary

This confirms the flat minimal world renders in Chromium. It is not yet a performance benchmark or final engine decision, and does not qualify mobile browsers, collision, edits, streaming, or complex terrain. Those are the next expansion stages after this known-working baseline.