# SPC voxel candidate benchmark

Status: implementation and verification in progress. No production engine selected.

## Candidates and compatibility findings

| Candidate | Intended role | License / stack | Verification status |
|---|---|---|---|
| `@margoengine/voxel-edit@1.0.1` | Triangle mesh to voxel grid; surface/solid fill, vertex or texture colours, palette reduction | Apache-2.0; pure JS; no renderer dependency | Added as the primary conversion candidate. CI smoke-tests its API; browser tests exercise real repository GLBs. |
| `@divinevoxel/vlox@0.0.86` + `@divinevoxel/vlox-babylon@0.0.65` | Voxel runtime, worker meshing/world updates and Babylon rendering | MIT; Babylon >=7; Vite module workers | Real worker-backed runtime smoke test on this repository's Babylon.js 8 stack. |
| `voxelizer@1.0.0` (andstor) | Three.js mesh voxelization | MIT, but published peer dependency is Three.js `^0.x.x`; depends on `three-mesh-bvh@^0.2.0` | Not added: its legacy Three.js peer contract conflicts with Three.js 0.182. |
| nimadez/voxel-builder | Full browser voxel editor and GLB voxelization reference | GPL-3.0; Babylon.js / Three.js | External application only. Do not copy code into SPC without explicit GPL decision. |
| Existing SPC converter | Baseline comparison only | Three.js 0.182 | Approximate triangle surface sampling plus experimental parity fill; not a production voxelizer. |

## Benchmark corpus

The Margo API smoke test uses a closed tetrahedron to verify surface and solid modes, occupancy arrays and palette output. The browser suite converts **all 46** repository Copperbluff GLBs through the Margo adapter, including thin doors and assembled buildings, and attaches per-asset voxel counts and conversion times to the Playwright run. A same-asset A/B test also compares Margo against the retained SPC baseline. Conversion time, occupied cells, palette, dimensions and open-row diagnostics are recorded. This is a functional test, not yet a quality ranking.

`@voxel-tool/cli@0.1.2` was also tested, but the installed npm package rejected both the documented `-r` and `--resolution` flags. That mismatch prevented a reproducible GLB-to-VOX run, so it has been removed from the active CI path pending upstream package clarification.

## Vlox runtime test

The Vlox lab uses the official `@divinevoxel/vlox-babylon` adapter with Babylon.js 8, Vlox world/generator/mesher workers and strict non-skybox geometry checks. The official package-default shared-memory configuration and an explicitly disabled shared-memory profile both work in tested Chromium runs. A reduced-radius configuration caused the original blank-scene symptom; see [VLOX_QUALIFICATION_LOG.md](VLOX_QUALIFICATION_LOG.md) for the controlled root-cause investigation, exact profile results and reproduction links. The current 96/192/256 radius profile is a candidate only. A separate deterministic `terrain-heightmap` profile now runs alongside the unchanged flat control. Its first complete browser validation passed: 137 non-skybox meshes, 274,700 vertices, Y bounds 50–72, and zero worker/page/console errors in CI run #51743210931. A defensive brush-call cleanup is being rerun on the latest branch head. Neither profile establishes filled terrain volume, mobile performance or a production world design.

## Decision rules

- Do not choose a voxelizer based on one successful conversion. Compare openings, thin parts, internal volume, texture/vertex-colour retention, palette limits, scale, memory and speed on the same assets.
- Keep Vlox separate from GLB voxelization: it is a world/runtime engine, not the model-to-voxel conversion step.
- Do not merge any GPL-3.0 code into SPC unless the project explicitly accepts the license obligations.
- Keep the game’s semantic building data renderer-neutral; Vlox is only a candidate adapter.
