# Voxel World Foundation

Status: architecture decision and integration target
Branch: `voxel-world-foundation`

## The rule

The explorable world is voxel-native. Do not build a polygon world first and sprinkle destructible cubes on it. Terrain, cliffs, roads, walls, roofs, floors, trees, grass, rocks, furniture, props, rubble and building interiors are authored and simulated as voxel data. NPCs may use rigged GLB models. A planet may use a sphere for its distant astronomical silhouette, but its explorable surface is voxel terrain.

"Voxel" does not mean Minecraft cubes. A voxel cell can select a reusable geometric model made from boxes, quads and triangles. Models can include sloped, bevelled, irregular and multi-material surfaces. Chunk meshing produces triangulated GPU geometry. The grid is the data/physics/editing substrate; the visible surface is a detailed mesh.

## Candidate engine: Vlox / Divine Voxel Engine

Primary candidate: [DivineVoxelEngine](https://github.com/Divine-Star-Software/DivineVoxelEngine), packages `@divinevoxel/vlox` and `@divinevoxel/vlox-babylon`.

The project's current README documents:
- TypeScript voxel core separated from its renderer.
- Babylon.js Classic and PBR renderers.
- Worker-based meshing, generation and world updates.
- JSON-authored reusable voxel models with boxes, quads and triangles.
- Ambient occlusion, culling, sunlight and propagated/emissive light.
- Terrain generation plus a decoration pass for grass, trees and ores.
- Runtime voxel placement/erasure, ray picking, templates and selections.
- Sector streaming and pluggable storage, with binary and JSON region/template export.

This maps unusually closely to SPC's needs and is a much better starting point than writing a chunk mesher, voxel model format and worker pipeline from scratch. The repository identifies the engine as MIT-licensed (the repository's asset/demo content may have separate terms, so check those individually). Its current package metadata references Babylon 9.15, which aligns with SPC's previously selected engine direction. It is still a candidate, not a blind dependency adoption: prototype it on this branch and verify exact published package versions, package-level license files, runtime compatibility, mobile browser behavior, memory use and live editing before making it the production foundation.

## Geometry and data architecture

1. **Stable substrate coordinates.** Keep integer lattice coordinates and stable node/cell IDs. World positions derive from a fixed origin and voxel pitch. Reuse the existing spatial-substrate coordinate convention; do not create a second incompatible coordinate system.
2. **Voxel cell model.** Each occupied cell stores a material/model ID, state, flags and optional typed component data. Reusable model definitions describe triangulated geometry, material slots, collision shape and interaction metadata.
3. **Chunked storage.** Store cells in typed arrays in streamed chunks/sectors. Keep JSON for manifests, authoring and inspection, not per-frame hot-path state. Use worker meshing and chunk-level dirty updates.
4. **Surface rendering.** Merge/cull faces across neighboring cells; build indexed triangle meshes per chunk/material. Use PBR materials, normal/roughness/metalness maps, AO, shadows, fog, emissive light and detail textures. Use geometric detail where silhouette or destruction benefits; use shader/material detail for microtexture that does not need collision.
5. **Collision and destruction.** Collision is derived from the same voxel occupancy and structural metadata as rendering. Edits update the affected chunk and neighboring seam, collision, navigation and structural graph. Do not let visual debris and invisible collision disagree.
6. **Structures.** Buildings are connected voxel assemblies with semantic parts: foundation, support, wall, lintel, floor, roof, doors, windows, furniture and utility systems. Supports carry load relationships. Damage removes material; support failure triggers deterministic collapse of unsupported components, followed by debris simulation. No deleting a roof at an arbitrary damage percentage.
7. **Procedural ecology.** Terrain generation establishes biome, slope, moisture and material fields. A decoration pass places voxel-rooted grass, shrubs, trees, roots, rocks and debris using deterministic seeds and ecological rules. Trees can be multi-resolution voxel assemblies; grass can use instanced tuft geometry or compact voxel clumps, with close-up detail and distance LOD.
8. **Interaction/inspection.** A camera raycast resolves the exact voxel, model instance or structure part. A hover/inspect panel shows stable ID, display name, category, material, durability, damage, ownership/faction, structural role, contents, state and available interaction. Unknown fields are omitted, never fabricated. On touch, tap/long-press provides the same inspect behavior.
9. **NPC boundary.** NPC bodies remain rigged GLB assets with animation and AI. Their equipment, carried objects, footprints, impacts and world interactions connect to voxel data. No need to voxelize every animated character to satisfy the world rule.

## Quality and mobile performance

Do not design the art around the lowest common denominator. The desktop RTX 4060 target should render high-detail chunks, richer PBR, shadows, ambient occlusion, reflections where practical, dense vegetation, volumetric-looking dust/smoke and substantial debris. The Galaxy S23 FE / Adreno 730 should use the same world data and gameplay rules with adaptive chunk distance, mesh LOD, material quality, shadow resolution, foliage density, debris lifetime and dynamic render scale.

The important optimization is not making the world visually crude. It is avoiding one draw call and one physics body per voxel. Mesh chunks, instance repeated details, pool effects, stream sectors and keep structural simulation local to changed regions. Profile actual Android GPU/thermal behavior before choosing voxel pitch or quality limits.

## Existing systems and resources to evaluate

- [Vlox / DivineVoxelEngine](https://github.com/Divine-Star-Software/DivineVoxelEngine) — first engine integration candidate; its documented model system explicitly includes triangle geometry.
- [Vlox demos](https://divine-star-software.github.io/DivineVoxelEngine/) and [Divine Craft](https://dc.divinevoxelengine.org/) — inspect actual generation, meshing and visual quality before integration.
- [RileyB3D CC0 model library](https://rileyb3d.com/library?category=Vegetation) — potential vegetation/prop source; verify each model's stated license and format.
- [KayKit Forest Nature Pack](https://kaylousberg.itch.io/kaykit-forest) — CC0 vegetation pack; useful as source/reference for foliage variation, but convert/adapt into voxel-native world assets rather than leaving the world as ordinary polygon props.
- [ThreeNative procedural vegetation](https://threenative.com/docs/packages/procedural-vegetation) — MIT-licensed Arbor/forest-kit procedural generators documented by its package page; investigate as an offline source for tree silhouettes/branch layouts, then voxelize or use the results to seed voxel assemblies. This is Three.js-oriented, so do not assume direct Babylon integration.
- [Duke Maps community levels](https://www.dukemaps.net/) and [Mapster32 / EDuke32](https://www.eduke32.com/) — use as level-design research: room sequencing, secrets, vertical routes, ambush spaces, readable landmarks, breakable set pieces and interactive architecture. Community maps are not automatically free assets. Do not redistribute map files, textures, sprites, sounds or other copyrighted game content without permission. Build original SPC spaces inspired by their design ideas; investigate a map parser/converter only if it can legally operate on user-provided files and extract layout semantics without bundling protected content.

## First playable voxel proof

The feature branch now contains an initial playable implementation in `src/voxel/destructible-voxel-depot.ts`, wired into the existing Killdozer loop:

- The depot uses a 16-way refinement of the 2.5 m spatial lattice (`2.5 / 16 = 0.15625 m) cells), with stable integer cell coordinates.
- Cells are grouped into a small number of material meshes. Exposed faces are triangulated with recessed chamfer rings; this is not one draw call or one physics body per voxel.
- Foundation, masonry, steel supports and roof have separate material/durability data. Removing cells rebuilds visible geometry and collision.
- The structural graph uses six face-adjacent links. Steel support piers anchor the upper assembly; severing the remaining load paths detaches unsupported wall/roof components, which fall as voxel geometry. The floor slab remains.
- Right-click or touch long-press inspects the actual hit cell and displays its coordinates, stable ID, material, durability, role and owner.
- The existing Killdozer, NPC, contraband, fence-sale and territory loop remains in place.

This is a vertical-slice proof, not yet a conversion of the entire Booty Bay environment. The surrounding terrain, town kit, vehicle and loose props still use the previous scene assets. Keep the branch isolated until the build and desktop/mobile gameplay are verified; do not replace the full scene or merge to `main` based only on this first structure.

## Prototype gates before replacing the current game scene

1. Install the Vlox packages on this branch and compile against the selected Babylon version (the prior engine direction is Babylon 9.15; do not silently remain on Babylon 8).
2. Render a small terrain chunk with at least three non-cubic voxel models: a triangulated slope/cliff, a bevelled masonry unit and a multi-material timber/roof piece.
3. Generate a small biome patch with voxel terrain, grass, shrubs, rocks and trees; demonstrate deterministic regeneration.
4. Ray-pick a cell, display its inspect metadata, remove it, and verify chunk seam updates and collision changes.
5. Build a small functional voxel building with door/window openings, interior floor/walls, support graph and a collapse triggered by removing a load-bearing part.
6. Measure draw calls, frame time, memory and edit latency on desktop and Android. Tune chunk size and detail from measurements, not guesses.
7. Only after these gates pass, replace the current depot/building blockout and move the demolition benchmark onto this foundation.

## Acceptance criteria

- The player can walk inside a building whose shell, interior and structural parts are voxel-authored.
- Voxel models visibly include triangulated, non-cubic geometry; no giant one-metre cubes masquerading as detail.
- Removing material creates a real hole; structural failure causes a physically legible collapse.
- Terrain and vegetation are generated from coherent biome rules and are editable/destructible where gameplay requires.
- Hover/tap inspection returns the exact entity/cell metadata and updates immediately after damage or ownership changes.
- Desktop quality is not artificially capped to phone settings; Android uses adaptive quality while preserving the same world simulation and interactions.
- The current polygonal blockout remains available until the voxel replacement is proven, not treated as the final art direction.


## Implemented demolition-slice prototype

The current feature-branch prototype uses a 0.15625 m voxel pitch (16 subdivisions of the 2.5 m spatial lattice) for the rival depot. Its voxel data is authoritative for material, cell durability, structure support, collision rebuilds, and inspection identity. Rendering is batched by material; exposed voxel faces use triangulated recessed chamfers and deterministic per-cell tint variation.

The warehouse now contains:
- A connected foundation and load-bearing wall courses.
- Steel corner/inner piers and a roof-beam grid.
- A narrow loading entrance and glazed window openings.
- Interior steel stock racks, timber pallets, cargo stacks, and a dispatch cage.
- Per-cell durability and a radial damage API for future explosive weapons.
- Directional support propagation: vertical load paths plus steel-only lateral beam transfer. Unsupported connected sections detach as falling assemblies.
- Desktop right-click and mobile long-press voxel inspection.

The Killdozer itself is a single batched 12 cm voxel mesh with a cast chassis, engine deck, glazed cab, hydraulic blade frame, individually raised track grousers, rollers, grille and lights. The vehicle uses the same visible voxel-cell scale family as the depot, while keeping its moving transform separate from world geometry.\n\nThe Killdozer breach is deliberately aligned to the central loading entrance. Its blade attacks the lower wall courses; removing a load path should detach the unsupported upper wall/roof bay instead of deleting the entire building at an arbitrary percentage.

### Slice verification gate

- [ ] Production TypeScript/Vite build passes on the feature branch.
- [ ] Browser smoke test enters the game, drives the Killdozer into the depot, removes voxel cells, and observes at least one falling structural assembly.
- [ ] Player can walk through the breach and inspect remaining voxel material/durability.
- [ ] Contraband can be collected and sold; territory capture remains reachable.
- [ ] Mobile touch movement/look and long-press inspection work on a real Adreno 730 device.
- [ ] Sustained mobile frame time and thermal behavior are measured before choosing the final renderer/voxel pitch.

The feature branch is not the live Pages build. Do not merge into `main` until the browser gate passes and the mobile performance gate has been exercised.


## Browser verification notes

The focused Chromium demolition test now passes: the dozer can be entered, driven toward the depot with the blade engaged, and it removes voxel cells while producing structural debris. The test also checks the 0.15625 m depot voxel pitch and the voxel-built vehicle count.

The browser CI runner uses SwiftShader software rendering and runs the full scene at a much lower frame rate than a hardware GPU. In E2E mode only, the Killdozer simulation therefore uses a bounded 250 ms update cap so the automated playthrough advances in real time; normal builds retain the 100 ms cap. The vehicle uses a third-person chase camera, avoiding the previous opaque windshield view.

The focused demolition test is green on the feature branch. The complete gameplay/mobile smoke suite is the next CI gate; physical Android GPU/thermal performance still requires an actual device run.
