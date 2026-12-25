# Code provenance and review status

Updated: 2026-12-24

This file records code that ChatGPT did not author and does not yet recognize as independently reviewed. The user identified the changes below as Grok's work. This is a provenance marker, **not** a judgment that the code is wrong.

## Grok-authored / not independently reviewed by ChatGPT

Changes introduced after ChatGPT's known commit `b83afa64ab97b0a6fe3e2f36b631642f0c7001f2`, through main HEAD `1ab35789aa9adc3567b98b890025fe44bd945569`:

- `src/rendering/quality.ts` — new device-aware rendering presets and static-scene freezing helpers.
- `src/main.ts` — mobile/E2E quality settings wired into the playable game; terrain and mountain parameters now depend on the quality preset.
- `scripts/wire-mobile-quality.py` — source-rewriting script that modifies `src/main.ts`.
- `scripts/fix-campaign-progression.py` — source-rewriting script that modifies `combined-frontier.html`.
- `combined-frontier.html` — Grok's campaign progression, shadow initialization, and mobile FX changes are mixed into this file. The exact changed sections should be treated as Grok-authored until reviewed.
- `.github/workflows/wire-mobile-quality.yml` — manually dispatched workflow that runs the mobile wiring script and pushes to `main`.
- `.github/workflows/fix-campaign-progression.yml` — manually dispatched workflow that runs the campaign patch script and pushes to `main`.
- `.github/workflows/apply-mobile-combined-frontier.yml` — manually dispatched workflow that patches mobile FX defaults in `combined-frontier.html` and pushes to `main`.

## Review status

- These files and changes are **recognized as Grok's contributions**, but their behavior has not been fully audited by ChatGPT.
- No claim is made that they pass runtime validation.
- The mobile quality presets and benchmark campaign progression changes may be useful; preserve them unless a concrete conflict or defect is demonstrated.
- The source-rewriting workflows are not part of the benchmark's runtime architecture. Avoid adding more patch-generating workflows as a substitute for directly editing and reviewing the benchmark code.
- The existing browser test failures are recorded separately; do not let building or auditing a test harness displace work on the combined benchmark itself.

## Working rule

When a change is not authored or independently understood by ChatGPT, identify it here as unreviewed rather than silently treating it as known code. Update this record as those sections are reviewed or changed.

## ChatGPT-authored benchmark changes

On 2026-12-24, ChatGPT updated `combined-frontier.html` in commit `78c48e99304b65e112e3f7edd0508adb38cbbae2`:

- Bumped the benchmark build ID to `combined-frontier-2026-12-24-r4`.
- Replaced non-deterministic scene placement with a fixed-seed PRNG so repeated runs and the HIGH-tier effect comparisons use repeatable prop placement.
- Made the PBR checkbox select actual `BABYLON.PBRMaterial` or `BABYLON.StandardMaterial` instances rather than only recording a checkbox value.
- Added a HIGH / STANDARD MATERIALS campaign stage and a manual STANDARD MATERIALS profile.

These changes cover only the listed benchmark behavior. They do **not** constitute a full audit of the older Grok-authored campaign, rendering, or source-rewriting changes in this file. The remaining mixed-provenance sections above stay marked unreviewed.

## Benchmark initialization correction

The 2026-12-24-r4 edit initially introduced a malformed `runTier()` declaration, which caused a JavaScript parse error and prevented the entire page's button handlers from being installed. This was corrected in commit `b909d2ed97640d35ae20cd56937b16a1661f817c`. The complete inline script now passes JavaScript syntax compilation. This is a source-level syntax check only; runtime/browser behavior still requires verification.

## Browser QA replacement and benchmark test corrections

On 2026-12-24, ChatGPT audited the combined benchmark and existing Playwright workflow:

- The combined benchmark's inline JavaScript passes syntax compilation, and a static audit found all 22 HTML buttons have corresponding click handlers. This is not a substitute for a browser run.
- `tests/combined-frontier.campaign.spec.ts` used an origin-root URL (`/combined-frontier.html`) that bypassed the configured GitHub Pages project base path. It now navigates relatively to `combined-frontier.html`.
- `tests/combined-frontier.benchmark.spec.ts` expected eight campaign stages, while the actual campaign intentionally contains nine, including HIGH / STANDARD MATERIALS. The expected stage count and ordered tier/profile assertions now match the implementation.
- `.github/workflows/browser-smoke.yml` previously used `cancel-in-progress: true`, allowing a subsequent push to cancel an active browser test. It now queues newer runs instead.
- The workflow summary previously read the wrong destruction-report property. It now reads `features.campaignDestruction.removedVoxels`.

**Browser automation replacement:** use the repository's existing Playwright + Chromium test suite in GitHub Actions. It runs against the local Vite preview on the hosted runner, needs no TinyFish wallet, and produces GitHub Actions logs/artifacts. TinyFish is not a dependency of this QA path.

These corrections repair known test and reporting defects. The latest browser execution must still pass before runtime behavior is considered verified.

## Volumetric-lighting disposal defect

On 2026-12-24, ChatGPT traced the Android r4 campaign failure to the VLS lifecycle in `combined-frontier.html`:

- The stack points to `vls.dispose()` inside `clear()`. Babylon's VLS API declares `dispose(camera: Camera)`; the benchmark omitted the required camera argument. Cleanup now calls `vls.dispose(camera)` and records a cleanup warning rather than aborting the entire stage if disposal itself still fails.
- The VLS constructor also incorrectly supplied the directional `sun` light as its `lightSourceMesh` argument. Babylon expects a mesh (or `null` to create its default source mesh). It now passes `null`, then positions/scales the generated default mesh at the directional light's position.
- The constructor correction was committed as `d440bdadb89efe4a8b84a6bde4b7af23df5c075b`; the explicit camera-disposal correction was committed as `79b8cb7c75241c557db49ed1f3a846d213accee4`.

These are targeted corrections based on the runtime stack and Babylon API contract. They are not considered fixed until the deployed nine-stage campaign completes and Playwright validates the campaign transition.

## Technology Lab plan

On 2026-12-24, ChatGPT authored `docs/TECHNOLOGY_LAB.md` on branch `technology-lab/glb-voxel-pipeline`. It defines an architecture-independent benchmark and prototype track for the eventual SPC rewrite. It is a research/architecture plan only; it does not claim that Vlox, Havok, web-ifc, or any other candidate has been installed, integrated, or adopted.


## Technology Lab GLB voxel prototype

On 2026-12-24, ChatGPT added the independent GLB-to-voxel prototype on branch `technology-lab/glb-voxel-pipeline`:

- `technology-lab.html`, `src/technology-lab/main.js`, and `src/technology-lab/lab.css` — standalone Three.js workbench for loading the CC0 Copperbluff sample GLBs, inspecting geometry/materials, sampling triangle surfaces into material-grouped voxel instances, and exporting a JSON bundle with a human-authored semantic sidecar.
- `tests/technology-lab.voxel.spec.ts` and `playwright.technology-lab.config.ts` — focused browser tests for intake, conversion, export, and an architectural GLB.
- `.github/workflows/technology-lab.yml` — isolated build and browser-test workflow for this branch.
- `docs/TECHNOLOGY_LAB_IMPLEMENTATION.md` — explicit implementation scope and limitations.

The converter is a baseline prototype, not a production voxelizer. Its surface sampling is approximate; optional solid fill is experimental and only uses a simplified X-axis parity scan. Texture baking, robust volume classification, collision, chunks, localized remeshing, semantic building extraction and structural behavior remain unimplemented. Three.js is used only in the lab prototype; it is not yet selected as the SPC production renderer.


## External voxel technology candidate integration

On 2026-12-24, ChatGPT added a separate benchmark track on `technology-lab/glb-voxel-pipeline`: `@margoengine/voxel-edit@1.0.1` is being evaluated for actual GLB mesh-to-grid conversion, and `@divinevoxel/vlox@0.0.86` plus `@divinevoxel/vlox-babylon@0.0.65` are wired into a standalone Babylon runtime smoke test. Worker code follows the published Vlox Getting Started guide. These are benchmark integrations, not a production technology selection. `@voxel-tool/cli@0.1.2` was removed from active CI after the published package rejected the documented resolution options. `andstor/voxelizer@1.0.0` was reviewed but not installed because its Three.js `^0.x.x` peer dependency and `three-mesh-bvh@^0.2.0` predate the repository's Three.js 0.182 stack. `nimadez/voxel-builder` remains an external GPL-3.0 reference only.
