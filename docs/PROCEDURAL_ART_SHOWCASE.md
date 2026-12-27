# SPC Procedural Art Showcase — library evaluation and first visual workshop

## Intent
Create visible, attractive procedural environment assets first. This is an isolated Technology Lab experiment; it does not change the production game or the existing Vlox island.

## First workshop
- `procedural-art-showcase.html`: Three.js scene with generated redwood forms, mushrooms, quartz clusters, alien bioforms, rocks, ground cover and terrain studies.
- TreeGen Studio's MIT-licensed `ThreeJSTreeGen` package is integrated directly for real Coast Redwood geometry (wind-capable, with generated bark and foliage meshes).
- Seeded variation and asset-family switching.
- Orbit/zoom controls.
- Select and detach a generated mesh part with a simple gravity/bounce preview.
- GLB import/export so generated assets from external tools can be brought into the same workshop.
- Adds `threejs-tree-gen` as a runtime dependency and updates Three.js to `0.187.0` to match its published peer requirement. This is an explicit dependency addition, not a dependency-free integration.

## Candidate external generators

### TreeGen Studio / ProcThreeTree
- Repository: https://github.com/SamG-Coder/ProcThreeTree
- Studio: https://samg-coder.github.io/ProcThreeTree/
- Three.js package: `threejs-tree-gen`, distributed from the project's GitHub release tarball.
- Advertises a large procedural library spanning trees, shrubs, flowers, ferns, fungi, rocks and minerals, with GLB export, LOD, wind and collision options.
- Project and generated plants are MIT-licensed according to its repository README. Keep its MIT license/notice when bundling its code.
- Integrated in the showcase for Coast Redwood generation using the published `ThreeJSTreeGen` API. The showcase also links to the Studio and accepts GLB imports for other generated assets.

### TurboTwig
- Repository: https://github.com/3merillon/turbotwig
- MIT-licensed TypeScript/WebGL 2 generator.
- L-system vegetation, roots, collision avoidance, branch welding and GLB export.
- Promising for custom tree silhouettes and roots; very new/small project, so qualify output and maintenance before adopting.

### Procedural Mushrooms
- Repository: https://github.com/leafar-tb/proc-shrooms
- Blender add-on with procedural mushroom generation, mutation and combining parent forms.
- Best treated as an offline asset-generation tool initially. Check Blender-version compatibility and inspect the source/license before redistributing code.

### GrowthNodes
- Repository: https://github.com/hsab/GrowthNodes
- GPL-3.0 Blender add-on for organic growth on polygon surfaces, including fungal, geological and other organic/non-organic forms.
- Useful as a DCC-side exploration tool. GPL terms mean it should not be copied into SPC runtime without an explicit licensing decision.

### TopoTopo
- Repository: https://github.com/topotopo-dev/topotopo
- Apache-2.0 procedural geometry engine; advertises SDF/implicit geometry, voxel remeshing, L-systems, scattering, booleans and Voronoi fracture.
- Worth investigating for future object construction and fracture workflows; not yet integrated.

## Maintenance fixes in the current branch
- Scene rebuild now removes children through Three.js `remove()` rather than mutating the children array directly, disposes generated geometry, and invokes generator disposal hooks.
- Terrain amplitude was reduced so the initial vegetation and props no longer float roughly one metre above the ground surface.
- TreeGen wind animation now uses the documented `updateWind(elapsedSeconds, strength)` API directly.

## Verification status
- The upstream README documents the `ThreeJSTreeGen` constructor and `updateWind` API, and the v2.30.0 release tarball is referenced in `package.json`.
- A local clone/build could not be run in this environment because GitHub DNS resolution failed. The PR has no associated Actions run, so compile and browser rendering remain unverified. Do not merge or claim visual completion until those checks pass.

## Important limitation
The first workshop is a visual prototype, not yet the final destructible Vlox pipeline. The current detach action operates on mesh parts. Next meaningful step is to take a high-quality imported/generated asset, split it into intentional destructible pieces or voxelize it, then verify that the result still looks good at close range.
