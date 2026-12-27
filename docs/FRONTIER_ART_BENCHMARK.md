# Frontier Art Benchmark — Technology Lab

## Purpose
This is the visual benchmark for SPC's intended environment quality, not a replacement for the legacy geometry-throughput benchmark. It measures a dense, close-range procedural alien environment while making the art target directly inspectable.

## What it renders
- Four procedural environment families: ancient redwood grove, fungal basin, mineral shelf, and xeno garden.
- Procedural heightfield terrain with layered ground texture, weathered rocks, ground cover, sculptural trunks/branches/canopies, giant fungi with cap details and gills, translucent quartz spires, and emissive alien growths.
- Physically based materials, shadowed directional lighting, hemisphere fill, atmospheric fog, ACES tone mapping, and orbit/zoom camera.
- Interactive asset selection, detach/fracture preview, scene regeneration, and GLB export.

## Benchmark controls and output
- Density multiplier and geometry-detail tier are adjustable.
- Shadows, bioluminescent lighting, and fog can be toggled.
- A 30-second run samples frame times and reports average FPS, median and p95 frame time, draw calls, triangles, rendered objects, geometry/texture counts, quality settings, and device/browser metadata.
- JSON results can be copied from the page. Compare devices using the same biome, density, geometry tier, effects and camera framing. CI-host FPS is not a substitute for target-device measurements.

## Scope limits
- This is a visual/renderer stress test and procedural-art direction prototype. It does not claim final SPC art quality or production-ready voxel destruction.
- The break action detaches selected generated object groups and applies simple gravity/bounce. It is not structural fracture, persistent damage, or Vlox voxel editing.
- It uses procedural Three.js geometry to establish an immediate visual baseline. This does not qualify the Vlox pipeline or prove a production renderer choice.
- Geometry/detail sliders apply when the scene is regenerated.

## Verification checklist
1. Install dependencies and run the production build.
2. Open frontier-art-benchmark.html in a WebGL2 browser.
3. Inspect each biome at close range; confirm no console errors, missing materials, or detached/floating asset groups.
4. Run the 30-second benchmark at each quality tier on target Android browser and desktop GPU.
5. Export a GLB and verify it opens in an independent viewer.

## Decision
Keep this benchmark isolated on technology-lab/frontier-art-benchmark. Do not merge or deploy to production main until visual inspection and target-device measurements have been reviewed.
