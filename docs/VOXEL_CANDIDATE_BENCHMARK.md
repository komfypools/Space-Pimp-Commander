# SPC voxel candidate benchmark

Status: implementation and verification in progress. No production engine selected.

## Candidates and compatibility findings

| Candidate | Intended role | License / stack | Verification status |
|---|---|---|---|
| `@voxel-tool/cli@0.1.2` | GLB/GLTF mesh to MagicaVoxel VOX conversion | MIT; Node >=18; standalone CLI | Automated conversion of repository GLBs is part of the lab CI. |
| `@divinevoxel/vlox@0.0.86` + `@divinevoxel/vlox-babylon@0.0.65` | Voxel runtime, worker meshing/world updates and Babylon rendering | MIT; Babylon >=7; Vite module workers | Real worker-backed runtime smoke test on this repository's Babylon.js 8 stack. |
| `voxelizer@1.0.0` (andstor) | Three.js mesh voxelization | MIT, but published peer dependency is Three.js `^0.x.x`; depends on `three-mesh-bvh@^0.2.0` | Not added to production dependencies: its six-year-old Three.js peer contract conflicts with Three.js 0.182. A separate compatibility port would be needed before meaningful benchmarking. |
| nimadez/voxel-builder | Full browser voxel editor and GLB voxelization reference | GPL-3.0; Babylon.js / Three.js | External application only. Do not copy code into SPC without explicit GPL decision. |
| Existing SPC converter | Baseline comparison only | Three.js 0.182 | Approximate triangle surface sampling plus experimental parity fill; not a production voxelizer. |

## Benchmark corpus

The CLI test converts three actual CC0 assets from `public/assets/copperbluff/models/`:

- `town_barrel.glb`: curved small prop.
- `town_wall_door.glb`: thin geometry and openings.
- `town_saloon.glb`: assembled building.

All use a maximum axis resolution of 48 and must produce a valid MagicaVoxel `VOX ` header. Conversion time and output bytes are recorded. This is a functional acceptance test, not yet a quality ranking.

## Vlox runtime test

The Vlox lab starts a real Babylon scene, Vlox renderer, world worker, generator worker and mesher worker(s), with shared memory disabled for broad browser compatibility. It starts a generated test floor and verifies the worker task acknowledgement. This validates package and worker integration, not mobile performance or a production world design.

## Decision rules

- Do not choose a voxelizer based on one successful conversion. Compare openings, thin parts, internal volume, texture/vertex-colour retention, palette limits, scale, memory and speed on the same assets.
- Keep Vlox separate from GLB voxelization: it is a world/runtime engine, not the model-to-voxel conversion step.
- Do not merge any GPL-3.0 code into SPC unless the project explicitly accepts the license obligations.
- Keep the game’s semantic building data renderer-neutral; Vlox is only a candidate adapter.
