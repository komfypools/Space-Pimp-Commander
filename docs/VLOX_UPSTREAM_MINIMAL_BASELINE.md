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

The only intended adaptation is mounting the canvas inside `#view` and showing a simple startup status. Worker entry points are written as statically analyzable `new Worker(new URL(..., import.meta.url), { type: "module" })` expressions so Vite can emit them as production worker chunks.

## Qualification boundary

This page is a baseline reproduction, not a performance benchmark or final engine decision. First confirm it runs and renders. Only after that should we add terrain, controls, edits, streaming, collision, and comparative measurements.