# Vlox Qualification and Root-Cause Log

Status: successful integration proof; production qualification not complete
Branch: `technology-lab/glb-voxel-pipeline`
Last updated: 2026-12-24

## Current conclusion

The official Vlox-to-Babylon integration successfully generated, meshed and rendered actual non-skybox voxel geometry in the Technology Lab. Vlox remains a candidate for the future SPC rewrite; this is not a production engine selection.

The issue that caused the initial blank Vlox scene was the reduced world-radius configuration. Other suspected differences (shared-memory setting, awaiting startup, render-loop ordering and the custom task result shape) were tested independently and were not blockers in the controlled profiles.

## Exact package/tool baseline

From `package.json`:

| Package | Version/range |
|---|---|
| `@divinevoxel/vlox` | `0.0.86` |
| `@divinevoxel/vlox-babylon` | `0.0.65` |
| `@babylonjs/core` | `^8.0.0` |
| `@amodx/threads` | `^0.0.36` |
| `vite` | `^6.0.0` |
| `@playwright/test` | `^1.58.2` |

The integration imports the official `InitDVEBRClassic`, `InitSkybox` and `StartRenderer` entry points. Babylon owns the scene, camera, lighting and GPU rendering. Vlox owns voxel-world startup, generation, meshing and sector updates. SPC lab code supplies the test world, worker wiring, diagnostics and camera.

## How we got it working

The successful path was not guessing at Babylon settings. It was comparing the failed implementation with the upstream VloxMinimal example and then testing the differences.

1. **Reproduced the blank scene.** The strict browser test saw the skybox but no non-skybox voxel mesh with vertices. The visible skybox alone was not accepted as success.
2. **Read the official VloxMinimal implementation.** It showed the expected worker architecture, `StartWorld`, `WorldSimulation`, `StartGenerator`, `WorldGeneration`, `InitDVEBRClassic`, `InitSkybox` and `StartRenderer` flow.
3. **Restored upstream world radii.** The official sample uses render/generation/max radii of 150/250/300. The reduced lab configuration used very small radii (including 8/12/16 in the controlled negative profiles), which produced no usable voxel geometry.
4. **Matched the upstream startup sequence for the known-good baseline.** The render loop was active before dispatching the world start task; the world task was dispatched without awaiting it in the baseline.
5. **Kept strict geometry assertions.** The test filtered out the skybox and required real voxel meshes with nonzero vertices.
6. **Ran controlled deviations.** Each suspected difference was isolated rather than changing several settings at once.
7. **Expanded to combined radius candidates.** The first-appearance sampling was replaced with a fixed 15-second observation window for balanced candidates so comparisons were not taken at arbitrary early generation times.

## Controlled deviation results

Run: [#51730314682](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51730314682)

| Profile | Render / generation / max | Result |
|---|---:|---|
| Official | 150 / 250 / 300 | Pass |
| Small render radius | 8 / 250 / 300 | No voxel meshes |
| Small generation radius | 150 / 12 / 300 | No voxel meshes |
| Small max radius | 150 / 250 / 16 | No voxel meshes; only 9 active sectors |
| Medium render radius | 64 / 250 / 300 | 7 meshes; 14,336 vertices |
| Medium generation radius | 150 / 128 / 300 | 13 meshes; 26,624 vertices |
| Medium max radius | 150 / 250 / 192 | 55 meshes; 112,640 vertices |
| Shared memory disabled | 150 / 250 / 300 | Pass; 89 meshes; 182,272 vertices |
| Await startup task | 150 / 250 / 300 | Pass; 52 meshes; 106,496 vertices |
| Await before render loop | 150 / 250 / 300 | Pass; 88 meshes; 180,224 vertices |

Interpretation: tiny radii were directly associated with absent terrain in these controlled tests. Disabling shared memory and the tested await/render-loop variations did not prevent geometry generation. Mesh counts are snapshots and can vary with timing; do not compare them as final settled performance measurements.

## Task-result protocol test

Run: [#51731441615](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51731441615)

The original custom task return shape was tested explicitly. The world worker returned a structured `tick-loop-started` result including generator count and dimension ID; the runtime awaited the task result. The test passed with 1,193 active sectors, 69 non-skybox meshes and 141,312 vertices, with zero worker, page or console errors.

Conclusion: the original custom task return shape was not the cause of the blank scene.

## Combined radius candidate test

Initial combined-profile run: [#51732466208](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51732466208)

Four candidate combinations were added:
- 96 / 160 / 224
- 96 / 192 / 256
- 128 / 192 / 256
- 96 / 128 / 192

All generated non-skybox voxel geometry. That first run was not a fair final comparison because it sampled too close to first mesh appearance.

The test was then changed to observe balanced profiles for a fixed 15-second window, sampling mesh/vertex counts approximately once per second and taking the final sample at the end.

Fixed-window run: [#51733524332](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51733524332)

Observed candidate results:
- `96 / 192 / 256`: 109 voxel meshes, 223,232 vertices, 877 active sectors at the end of the observation window.
- `128 / 192 / 256`: same final mesh/vertex output in this run.
- The recorded candidate observations reached a stable mesh count during the window (approximately 4.9 seconds onward for the leading profile).
- The suite passed 22/22 tests, including expected-negative profiles and Margo voxelization smoke coverage.

The `96 / 192 / 256` profile is the current lower-radius candidate for further testing, not a final selected production setting. This CI result is a browser correctness/geometry result, not a mobile performance benchmark. Run IDs, exact artifacts and commit history should be checked before quoting a different candidate's numbers.

## Reproduction

From the repository root:

```bash
npm ci
npm run build
npx playwright test --config=playwright.technology-lab.config.ts
```

The GitHub Actions technology-lab workflow runs the browser tests and stores diagnostics/screenshots as workflow artifacts. Use the exact run links above to inspect logs and artifacts. A green test suite may include intentional negative tests; read each profile's assertion and diagnostic JSON rather than interpreting the pass count as every profile succeeding.

Key implementation files:
- `src/technology-lab/vlox-runtime.js`
- `src/technology-lab/Contexts/World/index.js`
- `src/technology-lab/Contexts/Generator/WorldGen.js`
- `tests/vlox-runtime.spec.ts`
- `vlox-lab.html`
- `package.json`

## What did not work / what not to repeat

- Do not reduce all world radii to tiny values and expect the official sample's generation behavior.
- Do not accept a skybox, running render loop or worker acknowledgement as proof of terrain generation.
- Do not compare candidate mesh counts sampled at first appearance; generation is still progressing.
- Do not infer that shared memory must be disabled for compatibility; the tested package default also works.
- Do not infer that awaiting a startup task is inherently broken; both tested orderings generated geometry.
- Do not treat a flat test plane as proof of a complete procedural terrain system.
- Do not conflate Vlox world generation/runtime with Margo's GLB-to-voxel conversion; they are separate pipeline stages and candidates.

## Remaining qualification gates

1. Test varied terrain, height changes, caves, overhangs and material/voxel variety rather than only the current simple test plane.
2. Verify chunk seams, streaming as the camera moves, unload/reload and deterministic regeneration.
3. Measure CPU/GPU frame time, worker load, memory, startup latency and sustained performance on desktop and Android separately.
4. Test edits/destruction and remeshing under concurrent world generation.
5. Test collision and walkability output; rendered geometry alone is not gameplay-ready terrain.
6. Compare Vlox core output with an alternate renderer or renderer-neutral extraction path before committing to Babylon.
7. Repeat radius comparisons across multiple runs with the same seed, fixed warm-up and fixed camera path.
8. Keep Vlox as a candidate until these gates pass. Do not merge the lab branch or change production Pages without explicit approval.


## Next vertical-slice experiment: deterministic height-field terrain

Date: 2026-12-24
Status: implemented on the isolated branch; CI/browser result pending.

### Question and acceptance gate

Does the Vlox generator path produce visibly non-flat, deterministic terrain rather than only the upstream flat test plane? Acceptance requires real non-skybox voxel meshes, a measurable vertical range across generated mesh bounds, registered voxel data, and zero browser/worker errors.

### Controlled design

- Kept the original `official` flat-plane profile unchanged as the control.
- Added a separate `terrain-heightmap` profile using the previously observed 96/192/256 candidate radii.
- The height function combines fixed sine/cosine scales and rounds to integer voxel elevations. It is coordinate-derived and has no random seed/state, so repeated generation at a coordinate is deterministic.
- Each sampled column paints a three-voxel-thick crust. This is intentionally a lightweight first test, not a finished terrain material/strata system.
- Kept Vlox brush operations in the documented sequential-call style (`setId`, then `setXYZ`, then `paint`) rather than assuming the brush API is chainable.
- The Playwright assertion checks the combined rendered mesh-bound Y range exceeds 8 world units, in addition to the existing strict non-skybox mesh/vertex checks.

### Limitations

This test does not yet prove filled terrain volume, chunk seam continuity, caves, overhangs, biome/material transitions, collision, player traversal, streaming or mobile performance. The three-layer crust may reveal the height field but is not an acceptable final terrain representation by itself.

### Evidence and next step

Initial full browser validation: [run #51743210931](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51743210931), commit `5f02541a63c1d136e3c001d127f77d892fe7df80`.
- Technology Lab workflow completed successfully: 23/23 browser tests passed; build, Margo smoke test and artifact upload also passed.
- `terrain-heightmap` specifically passed in 31.0 seconds. Diagnostic sample: 137 non-skybox meshes, 274,700 vertices, 877 active sectors, voxel `dve_box` registered, rendered mesh bounds from Y=50 through Y=72 (22 world units), zero worker errors, zero page errors and zero console errors.
- Artifact: [margo-voxelize-benchmark #17831797692](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51743210931/artifacts/17831797692) (includes Playwright diagnostics and screenshots).

The first successful run used the chained brush-call form. Because that return contract was not independently verified, a defensive follow-up changed it to sequential `setId`, `setXYZ`, and `paint` calls. The corrected final-tree run is [#51744008816](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51744008816) and is pending at the time of this log update. Several intermediate commits triggered duplicate CI runs; do not treat those as separate terrain experiments. If the terrain profile fails, preserve the failure and isolate whether the generator coordinates, brush API or mesh-bounds assertion caused it before changing the known-good flat control.

## Public-page entrypoint defect (2026-12-25)

The user reported that the public `vlox-lab.html` page renders nothing. Repository inspection found the main HTML points to `./src/vlox-lab/main.js`, while no `src/vlox-lab/` source directory or `main.js` exists in the main tree. This is an application-entrypoint defect, separate from Vlox engine initialization. The isolated Technology Lab branch uses the existing `./src/technology-lab/vlox-runtime.js` module instead. Its CI run 51744444505 completed 23/23 Vlox profile tests successfully; logs show Babylon.js 8.56.2, Vlox 0.0.86, Vlox Babylon adapter 0.0.65, 1,193 active sectors and 37 rendered non-skybox meshes in the custom-task-result profile, with no page/console/worker errors. The public main page remains unfixed until the isolated change is explicitly approved for publication.
