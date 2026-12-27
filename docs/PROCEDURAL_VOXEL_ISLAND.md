# Procedural Voxel Island Benchmark — Decision Log

## Scope

This is the first visible procedural-world expansion on the isolated `technology-lab/procedural-voxel-island` branch. It keeps the qualified Vlox 0.0.86 + Vlox Babylon 0.0.65 + Babylon 8.x renderer and the established world/mesher/generator worker roles.

The new `voxel-island.html` page is a production-build benchmark, not a game integration. It generates an approximately 112 m island footprint using a nominal 0.5 m voxel cell size (224 × 224 horizontal cells at full footprint). The world is streamed in Vlox sections rather than allocating the entire addressable volume at once.

## Current implementation

- Deterministic multi-scale value noise / fBm height field with a radial island mask, ridges, slopes and exposed rocky areas.
- Eight registered voxel palette entries: grass, dirt, stone, sand, wood, leaf, crystal and mushroom. Each uses its own generated 16 × 16 PNG tile.
- Voxel flora and geological features: branching/stepped tree crowns, shrubs, mushrooms, crystal spires and boulder clusters.
- Seeded coordinate hashing means generation is repeatable across worker calls and reloads.
- Initial terrain columns are capped to a 12-voxel shell (6 m maximum depth) to keep the first streamed island responsive; deeper destructible geology is a later expansion.
- Vlox generation runs once per sector (16 × 256 × 16 voxels in the pinned settings); the generator fills the full sector height while Vlox meshes the 16³ sections within it.
- Dedicated streaming profile: render 128, generation 160, max 192. This covers the 112 m island footprint plus a neighbor margin without generating the larger empty ring used by the first profile.

## Generator/library strategy

This first benchmark uses small deterministic noise and geometry routines directly in the Vlox generator. That avoids introducing an unverified dependency into the working runtime. The next generator-lab evaluation should compare and selectively adopt:

- `simplex-noise` or equivalent for coherent terrain fields (not a renderer replacement).
- `THREE.Terrain` algorithms as a reference/source of terrain techniques; adapt the algorithms rather than bringing Three.js into the Vlox scene.
- L-systems and space-colonization for plants/trees; evaluate EZ-Tree and TurboTwig as authoring/generator references.
- Metaballs, reaction-diffusion, Voronoi/cellular noise, Mandelbulb/Mandelbox and marching-cubes/dual-contouring for fractoids and biological forms.
- Blender Geometry Nodes / Oddlings-style procedural creature authoring for exported animal assets; Babylon remains the runtime renderer.

No dependency from this list is claimed to be integrated yet. Each candidate should be qualified with a runnable example, license check, package/version pin and performance measurement before adoption.

## Verification

The CI workflow builds the production multi-page Vite output and runs Playwright against Vite Preview. The island test waits through a fixed 30-second generation/meshing observation window before sampling the final world. It checks:
- page reaches its generated/ready state;
- the generator worker actually executes generation calls;
- Vlox reports active sectors and non-empty Babylon voxel geometry;
- all eight voxel palette entries are registered;
- rendered bounds contain meaningful vertical variation;
- no worker, page or console errors occur;
- a browser screenshot is uploaded as a workflow artifact for visual inspection.

## Known limitations / next work

- A production Chromium screenshot is captured by CI and visually inspected; the first pass uses a stylized palette and has no water plane yet.
- Water is not yet a transparent/liquid voxel substance; the island currently fades to empty space beyond its coastline.
- Collision, player movement over terrain, voxel editing, save/persistence, caves, multiple biomes and distant LOD are not included yet.
- The 0.5 m scale and island footprint are initial benchmark assumptions; profile and generation cost should be measured before increasing density or world size.


## Baseline isolation correction (2026-12-27)

The first CI pass exposed that replacing the shared generator and voxel registry also removed the original `dve_box` path used by the official baseline. The generator now branches on the generator worker's `self.name`: the official profile retains the original one-voxel-layer `dve_box` generation, while only `procedural-island` runs the new terrain/feature generator. The runtime registers `dve_box` alongside the eight SPC island materials; the island palette report lists only the eight `spc_*` entries. Re-run both baseline and island production-browser tests before treating this correction as verified.


## Integration policy: prefer maintained upstream adapters (2026-12-27)

Before adding a procedural library, check whether its maintainers provide an official integration package or adapter for the target runtime. Prefer, in order:

1. An official Vlox integration or native Vlox API.
2. An official Babylon.js package/extension that works with the pinned Babylon version.
3. A maintained adapter from the library maintainers.
4. Only then, a small isolated bridge owned by SPC, with explicit input/output contracts and a test.

Do not write a parallel terrain, geometry, material, or game-component integration when an upstream package already supplies it. Do not assume that a Babylon geometry package directly produces Vlox voxels; any geometry-to-voxel conversion must be explicit and benchmarked.

Initial upstream package candidates identified:
- `@dvegames/vlox`: official game components for Babylon.js + Vlox.
- `@dvegames/vlox-tools`: official tooling for Vlox projects.
- `@divinevoxel/vlox` / `@divinevoxel/vlox-babylon`: core voxel pipeline and Babylon renderer already used by the baseline.
- Babylon `NodeGeometry` (in `@babylonjs/core`): built-in procedural geometry graph/noise facilities; evaluate as a source-shape tool, not a presumed voxel adapter.
- `@babylonjs/procedural-textures`: official procedural texture collection; evaluate for material/texture authoring.

Vlox's documented two-pass generation pipeline (terrain generation followed by decoration) should be the default integration point for terrain and voxel flora/geology. Before adding any dependency, check package compatibility with the project's pinned Vlox/Babylon versions, license, maintenance status, browser/worker support, and whether it emits data Vlox can consume without an expensive conversion. Pin exact versions and add a runnable qualification test before adoption.

No new dependency is approved or integrated by this note; this records the selection policy and candidates for qualification.


## Sector-generation and observation corrections (2026-12-27)

The first island attempts exposed two incorrect assumptions in the initial generator:

- `WorldGen.generate` is called once per Vlox **sector**, not once per 16³ section. The pinned world settings use a 16 × 256 × 16 sector containing 16³ mesh sections. Using `WorldSpaces.section.bounds.y` clipped the terrain to a single vertical section; the correct vertical range is `WorldSpaces.sector.bounds.y`.
- The first-mesh signal is not proof that the island is finished. At 30 seconds, the 112 m version still had queued generation work. The island page now holds a 60-second observation window and re-queries sector/task state before it reports the final geometry.

The terrain surface is snapped to an integer voxel Y before choosing grass/dirt/stone, avoiding float-equality errors that could remove the grass cap. Brush material IDs are cached between consecutive paints to avoid repeating registry lookups for every voxel. The render/generation/max profile was narrowed to 128/128/160 to match the island footprint and reduce empty-sector work. The browser test asserts that the generator worker ran and checks the resulting multi-height mesh bounds. These changes remain isolated to the Technology Lab branch.
