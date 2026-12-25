# SPC Technology Lab

Status: active research and prototype track
Branch: `technology-lab/glb-voxel-pipeline`
Updated: 2026-12-24

## Working records

Use the [Technology Lab Investigation Playbook](TECHNOLOGY_LAB_PLAYBOOK.md) for the required experiment, evidence and reproducibility workflow. The [Vlox Qualification Log](VLOX_QUALIFICATION_LOG.md) records the successful root-cause investigation, controlled deviations, exact test runs and remaining qualification gates. Keep these records current alongside code changes; do not rely on chat history as the only record.

## Purpose

The current Space Pimp Commander game is a pre-beta prototype and is not the architecture that the technology work must preserve. The Technology Lab is an independently testable collection of reusable systems and benchmarks for the eventual rewrite.

The current game is a source of representative assets and gameplay scenarios. It is not a constraint on renderer, physics engine, voxel engine, world format, or procedural architecture choices.

## Rules

1. Benchmark libraries and workflows that can become production technology. Label synthetic stress tests as synthetic; never present them as representative gameplay measurements.
2. Keep simulation/world data independent of the renderer wherever practical. Rendering backends are adapters.
3. Keep stable IDs, semantic metadata, transforms, material identity, structural relationships and provenance through every conversion.
4. Compare candidate libraries with the same inputs, scene, device, workload and acceptance tests.
5. Prefer reusable, maintained, licensed systems over rebuilding commodity technology. Verify package versions, license, maintenance, browser compatibility and mobile behavior before adoption.
6. Do not lower scene complexity just to improve benchmark numbers. Measure quality/performance trade-offs explicitly.
7. Mark unfamiliar or externally authored code in `docs/CODE-PROVENANCE.md` until reviewed.

## Intended technology layers

| Layer | Responsibility | Candidate direction |
|---|---|---|
| Asset intake | GLB/glTF loading, validation, metadata and license manifest | glTF ecosystem; Babylon loader or a renderer-neutral parser |
| Geometry processing | Transform normalization, mesh inspection, voxelization, material sampling | Compare existing voxelizers with a focused in-house adapter only if needed |
| Voxel world | Cells, models, chunking, meshing, edits, streaming and persistence | Vlox / Divine Voxel Engine is the first candidate, not yet adopted |
| Semantic architecture | Buildings, rooms, openings, structure, furniture, utilities and ownership | SPC-owned typed schema; import/export interoperability where useful |
| Rendering | PBR, lighting, shadows, effects, LOD and backend selection | Compare Babylon WebGL and WebGPU using identical scenes |
| Physics | Character, vehicle, rigid bodies, constraints, debris and contacts | Havok candidate; compare a second Physics V2-compatible engine where feasible |
| Navigation | Indoor/outdoor pathfinding, doors, stairs and dynamic obstacles | Recast candidate; keep navigation data replaceable |
| Persistence/streaming | Save, load, region streaming, deterministic regeneration | Voxel-engine storage adapter plus explicit world schema |
| Gameplay | Player, NPCs, vehicles, interaction and destruction | Uses the above interfaces; does not own renderer-specific world data |

## First vertical slice: GLB to functional voxel building

Build an independent prototype that accepts a GLB and produces a voxel-native, inspectable, editable asset. It must not require booting the current SPC game.

### Input set

Use legally redistributable test assets with source manifests:
- A simple solid prop.
- A detailed prop with multiple materials.
- A building shell with doors and windows.
- A furnished interior with multiple rooms.
- A model with thin geometry and open surfaces, to expose voxelization edge cases.

Keep original GLBs unchanged. Record source URL, author, license, retrieval date, dimensions, mesh/triangle/material counts, and file hash.

### Conversion stages

1. Load GLB and resolve scene transforms, mesh instances, materials and textures.
2. Normalize units and origin without destroying source transforms.
3. Inspect geometry: bounds, topology, normals, thin parts, disconnected components and material slots.
4. Voxelize at selectable world-space pitches and sampling modes. Preserve per-material occupancy and surface colour/material references.
5. Produce an occupancy/voxel-model representation and optimized chunk mesh.
6. Derive collision separately from render geometry.
7. Attach semantic annotations where known: wall, floor, roof, door, window, stair, furniture, fixture, support, decoration. Never infer certainty from geometry alone; support manual/sidecar annotations.
8. Export a versioned asset bundle containing voxel data, semantic manifest, collision data, optimized render data, conversion settings and source provenance.
9. Re-import the bundle and verify stable IDs, material mapping, dimensions and editability.
10. Edit a localized region and verify chunk seams, collision refresh and persistence.

### Required measurements

- Source load and parse time.
- Conversion time by stage.
- Peak memory and output size.
- Source triangle count, occupied voxel count and output mesh triangle count.
- Material/texture retention and visual deviation at several voxel pitches.
- Thin-feature retention, watertight/fill behavior and internal-volume handling.
- Collision accuracy and generation time.
- Chunk count, meshing time and localized edit/remesh latency.
- Deterministic output hash for identical input/settings.
- Desktop and Android performance, reported separately.

### Functional building acceptance

A converted building is not accepted merely because it looks voxelized. The prototype must demonstrate:
- Stable building, room and component IDs.
- Walkable floor and connected room/corridor layout.
- Door openings with explicit door entities and interaction states.
- Window openings with explicit window entities and breakable/replaceable state.
- Furniture entities with collision and interaction metadata.
- A structural support graph that can distinguish load-bearing from decorative parts.
- A localized damage test that creates a real opening and updates collision.
- A support-removal test that identifies unsupported components for later rigid-body simulation.
- Save/load with semantic relationships intact.

GLB geometry alone cannot reliably reveal intended room names, door behavior, structural support, furniture function or ownership. Preserve authored metadata when present and provide a sidecar authoring format for missing semantics.

## BIM-like semantic building model

Do not make an IFC parser the runtime building system. IFC is a valuable interoperability format for architectural/BIM data, but a game needs a smaller runtime schema designed around simulation, interaction and streaming.

The SPC schema should represent:
- Building/site identity, transform, footprint and terrain attachment.
- Floors, levels, rooms, zones, corridors and portals.
- Walls, slabs, roofs, columns, beams, foundations and support edges.
- Doors, windows, stairs, ladders and traversal constraints.
- Furniture, appliances, fixtures, storage and interaction points.
- Power/water/utility networks when implemented.
- Materials, durability, damage, ownership, occupancy and gameplay tags.
- Navigation regions and collision references.
- Source asset and generation provenance.

Use explicit typed relationships, not only nested visual meshes. Consider IFC import/export through `web-ifc` when actual IFC interoperability is required; do not add it to the runtime bundle without a demonstrated need.

## Candidate library notes (not adoption decisions)

### Vlox / Divine Voxel Engine

Repository: https://github.com/Divine-Star-Software/DivineVoxelEngine

The project documents a renderer-independent TypeScript voxel core, worker-based generation/meshing, JSON voxel models, runtime edits, templates, sector streaming and a Babylon renderer. This is a strong first candidate because it overlaps with the intended voxel-native world. Its renderer options and current compatibility must be tested; do not assume the Babylon adapter is already WebGPU-native. Benchmark Vlox core and its available renderer separately.

### Havok

Documentation: https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin/
Package: https://www.npmjs.com/package/@babylonjs/havok

Havok is available to the web through WebAssembly and has a Babylon Physics V2 plugin. Test it for character movement, vehicles, rigid-body debris, constraints and collision workloads. Structural semantics and deterministic collapse decisions remain in SPC's building model; physics handles motion and contacts after components detach. Confirm SIMD/browser support on target devices.

### Alternative Physics V2 candidate

Babylon's Box3D community extension documents an MIT-licensed WASM rigid-body engine with a Physics V2-compatible plugin. Include it as a comparison candidate if the integration is maintained and its feature limits fit our workload. Do not assume API compatibility means identical behavior.

### GLB voxelization

The MIT-licensed `andstor/voxelizer` project documents Three.js mesh sampling, glTF loading through GLTFLoader and 3D-array/BINVOX/XML output. Treat it as a candidate/reference implementation, not a production choice: test maintenance, geometry correctness, material fidelity, performance and output integration against Vlox and a small purpose-built converter.

### BIM / IFC interoperability

`web-ifc` reads and writes IFC in JavaScript/WASM and can expose building elements and properties. It is useful for importing real BIM-authored building semantics. Its project documentation warns that supported IFC element coverage is still evolving. Test representative files before depending on it. It is not itself a procedural building generator.

### Procedural building generation

Build the game-oriented generator around a graph/schema:
- A building program specifies room types, sizes, adjacency, entrances and required facilities.
- A floor-plan solver places connected room polygons and portals while respecting circulation and footprint constraints.
- An architectural grammar assembles walls, openings, floors, roofs, stairs and structural members.
- A furnishing pass places furniture based on room function, access clearances and interaction needs.
- A validation pass checks reachability, collisions, openings, support and semantic completeness.
- A style pass selects coherent sourced/modular assets and materials.

Search for reusable layout solvers and architectural grammars before implementing each algorithm. Keep the output in the same semantic building schema so hand-authored, generated and GLB-converted buildings behave consistently.

## Benchmark suites

Keep these suites distinct but built on shared measurement/reporting code:

1. **Asset conversion:** GLB intake, voxelization, fidelity, memory and edit tests.
2. **Voxel world:** terrain generation, chunk meshing, streaming, persistence and edits.
3. **Building system:** floor-plan generation, structural validation, furnishing, navigation and destruction.
4. **Physics:** character, vehicle, rigid body, debris and many-body workloads.
5. **Rendering:** identical production-like scenes under WebGL/WebGPU and quality profiles.
6. **Gameplay integration:** representative player/NPC/vehicle interactions in generated and converted environments.

Every report records exact library versions, browser/device, backend, workload seed, warm-up, measured duration, repeats, order, camera/input path, frame-time distribution, memory and errors. Separate synthetic ceilings from representative gameplay tests.

## First implementation gate

Do not install a stack of candidate dependencies at once. First create a minimal independent GLB intake + geometry inspection + voxelization comparison prototype. Use one simple prop and one architectural GLB. Compare:
- A Vlox-native representation path.
- The existing open-source voxelizer candidate.
- A minimal reference voxelizer only if needed to validate correctness.

Then select the best conversion boundary and connect it to a semantic building manifest. Only after this passes should the prototype add Havok or procedural building generation.

## Non-goals

- Do not port the current SPC game wholesale into the lab.
- Do not require WebGPU as a prerequisite for all experiments.
- Do not optimize only for the current phone or desktop.
- Do not equate polygon-to-voxel conversion with semantic building understanding.
- Do not claim a candidate library is adopted until its tests pass on desktop and Android.

## Current user-reported page defects (2026-12-25)

- **Vlox public page on main:** `vlox-lab.html` references `./src/vlox-lab/main.js`, but that module path is absent from the main repository tree. The page therefore has no application entry point and appears blank. The isolated Technology Lab branch's `vlox-lab.html` instead loads `./src/technology-lab/vlox-runtime.js`, which is present and covered by the Vlox Playwright suite. CI run [51744444505](https://github.com/komfypools/Space-Pimp-Commander/actions/runs/51744444505) passed 23 Vlox profiles/tests with rendered non-skybox geometry; this validates the branch test harness, not the public main page.
- **GLB texture loss on main:** its older `src/technology-lab/main.js` only copies `material.color` into voxel groups and does not read `material.map` texture pixels. This explains why textured source assets become flat/white-looking voxel output. The isolated branch has `texturePixels` / `vertexColor` / `collectVoxelInput` and passes baked per-vertex RGBA into Margo (`@margoengine/voxel-edit` 1.0.1). The 46-asset CI report recorded texture-derived vertex samples across most Copperbluff models (including `town_saloon`: 4,050 texture-sampled vertices). That count proves sampling occurred, not yet that the rendered/exported palette visually matches the source.
- Added palette diagnostics (`palette_color_count`, `palette_preview`, `texture_sampled_vertices`) and a saloon regression assertion requiring non-white palette colours. The new assertions are pending the next Technology Lab CI run.
- Keep these repairs isolated on `technology-lab/glb-voxel-pipeline`. Do not edit or deploy `main` until the user explicitly authorizes production publication.
