# Procedural Voxel Island Benchmark — Decision Log

## Scope

This is the first visible procedural-world expansion on the isolated `technology-lab/procedural-voxel-island` branch. It keeps the qualified Vlox 0.0.86 + Vlox Babylon 0.0.65 + Babylon 8.x renderer and the established world/mesher/generator worker roles.

The new `voxel-island.html` page is a production-build benchmark, not a game integration. It generates an approximately 128 m island footprint using a nominal 0.5 m voxel cell size (256 × 256 horizontal cells at full footprint). The world is streamed in Vlox sections rather than allocating the entire addressable volume at once.

## Current implementation

- Deterministic multi-scale value noise / fBm height field with a radial island mask, ridges, slopes and exposed rocky areas.
- Eight registered voxel palette entries: grass, dirt, stone, sand, wood, leaf, crystal and mushroom. Each uses its own generated 16 × 16 PNG tile.
- Voxel flora and geological features: branching/stepped tree crowns, shrubs, mushrooms, crystal spires and boulder clusters.
- Seeded coordinate hashing means generation is repeatable across worker calls and reloads.
- Vlox section writes are clipped to the active vertical section to avoid duplicating or spilling generated objects across section boundaries.
- Dedicated streaming profile: render 16, generation 32, max 48. This is intentionally smaller than the upstream flat-world qualification profile.

## Generator/library strategy

This first benchmark uses small deterministic noise and geometry routines directly in the Vlox generator. That avoids introducing an unverified dependency into the working runtime. The next generator-lab evaluation should compare and selectively adopt:

- `simplex-noise` or equivalent for coherent terrain fields (not a renderer replacement).
- `THREE.Terrain` algorithms as a reference/source of terrain techniques; adapt the algorithms rather than bringing Three.js into the Vlox scene.
- L-systems and space-colonization for plants/trees; evaluate EZ-Tree and TurboTwig as authoring/generator references.
- Metaballs, reaction-diffusion, Voronoi/cellular noise, Mandelbulb/Mandelbox and marching-cubes/dual-contouring for fractoids and biological forms.
- Blender Geometry Nodes / Oddlings-style procedural creature authoring for exported animal assets; Babylon remains the runtime renderer.

No dependency from this list is claimed to be integrated yet. Each candidate should be qualified with a runnable example, license check, package/version pin and performance measurement before adoption.

## Verification

The CI workflow builds the production multi-page Vite output and runs Playwright against Vite Preview. The island test checks:
- page reaches its generated/ready state;
- Vlox reports active sectors and non-empty Babylon voxel geometry;
- all eight voxel palette entries are registered;
- rendered bounds contain meaningful vertical variation;
- no worker, page or console errors occur.

## Known limitations / next work

- Verify actual rendered colors and object distribution in Chromium; a successful build alone does not establish visual quality.
- Water is not yet a transparent/liquid voxel substance; the island currently fades to empty space beyond its coastline.
- Collision, player movement over terrain, voxel editing, save/persistence, caves, multiple biomes and distant LOD are not included yet.
- The 0.5 m scale and island footprint are initial benchmark assumptions; profile and generation cost should be measured before increasing density or world size.


## Baseline isolation correction (2026-12-27)

The first CI pass exposed that replacing the shared generator and voxel registry also removed the original `dve_box` path used by the official baseline. The generator now branches on the generator worker's `self.name`: the official profile retains the original one-voxel-layer `dve_box` generation, while only `procedural-island` runs the new terrain/feature generator. The runtime registers `dve_box` alongside the eight SPC island materials; the island palette report lists only the eight `spc_*` entries. Re-run both baseline and island production-browser tests before treating this correction as verified.
