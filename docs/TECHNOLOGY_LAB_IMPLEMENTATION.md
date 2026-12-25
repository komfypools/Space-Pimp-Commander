# Technology Lab implementation — GLB voxel slice

Status: first browser prototype implemented; candidate production architecture not selected.

## What exists

- Independent `technology-lab.html` page; it does not boot the SPC game.
- Three.js GLTFLoader intake for three existing CC0 Copperbluff GLBs: rock prop, saloon building and batwing door leaf.
- Geometry inspection: world-space bounds, mesh/vertex/triangle counts and material slots.
- Voxel conversion: triangle surface sampling at a selectable metric pitch, per-material occupancy, optional experimental X-axis parity fill.
- Instanced voxel preview grouped by material.
- JSON bundle export with source metadata, conversion settings, stable asset ID and manually authored semantic sidecar fields.
- Playwright tests for source inspection, voxel conversion, export and architectural model intake.
- Dedicated GitHub Actions workflow on this branch.

## Known limitations — do not mistake these for solved features

- The current converter samples triangle surfaces; it is not a robust triangle-box voxelizer.
- The optional solid fill uses a simplified X-axis parity scan and is not reliable for open, non-manifold, overlapping or inconsistently wound meshes.
- Texture images/UVs are not baked into voxel colours yet; material slots and base material colours are retained.
- GLB node hierarchy and source transforms are used for world-space sampling but not yet preserved as editable sub-asset transforms in the exported voxel bundle.
- Collision generation, chunk partitioning, localized edits/remeshing, persistence/re-import, semantic building extraction and structural support inference are not implemented.
- A geometry role selected in the sidecar is human-authored metadata, not an AI inference.
- Vlox is integrated in a separate runtime smoke-test page using Babylon.js 8, the Vlox core, the Vlox Babylon renderer, and module workers. This is a compatibility test only; it does not select Vlox for production. The current converter remains a baseline and is not the preferred production candidate. `@voxel-tool/cli@0.1.2` was removed from active CI after the published package rejected its documented resolution flags; its npm package/source documentation mismatch remains recorded for later review.

## External voxelizer candidates

- `@margoengine/voxel-edit@1.0.1` is added as an Apache-2.0 mesh-to-voxel candidate. A standalone API smoke test validates surface and solid output; the browser workbench adapter uses the library on actual repository GLBs.
- `andstor/voxelizer@1.0.0` is MIT but its peer dependency is Three.js `^0.x.x` and it depends on `three-mesh-bvh@^0.2.0`; this conflicts with the repository Three.js 0.182. It is deliberately not loaded into the current browser bundle.
- `nimadez/voxel-builder` is GPL-3.0 and remains an external reference, not code incorporated into SPC.
- See `docs/VOXEL_CANDIDATE_BENCHMARK.md` for test scope and decision rules.

## Acceptance scope for this first slice

A passing browser test means the sample GLB can load, be inspected, converted into a material-grouped voxel preview, and exported with a semantic sidecar. It does not mean the output is production-ready or that functional buildings have been generated.


## Repository asset-library integration

The workbench reads `public/assets/copperbluff/asset-manifest.json` and builds its model picker from the actual runtime GLBs in `public/assets/copperbluff/models/`. The source kit contains 46 CC0 GLBs (17 building modules, 7 assembled buildings, 22 street/interior props; 21,732 manifest triangles). Every listed model can be loaded and voxelized from the workbench. Demo-reference models are no longer the default test source.

The browser tests explicitly load a repository prop (`town_barrel.glb`) and an assembled building (`town_saloon.glb`).
