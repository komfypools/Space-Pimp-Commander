# Pimpala procedural mountain terrain

Updated: 2026-12-21

## Current implementation

Booty Bay now generates four deterministic mountain ranges around its playable plain:

- Copperback northern range
- Redglass southern range
- Cinderwall western range
- Sunspine eastern range

Each range is a triangulated Babylon.js heightfield, not a stack of primitive cylinders. A seeded value-noise function is combined across octaves; domain warping bends the crest line; ridged noise creates irregular peaks; a broad cross-range envelope creates foothills and valleys. Vertex colours shift from dark rust at the foothills toward ochre and pale exposed stone at higher elevations.

The terrain is generated locally at startup, requires no network asset download, and uses a fixed seed so the same landscape is reproduced on every run. Each range is a single mesh with 112 by 36 grid cells, kept separate from the town's flat, walkable ground. Mountain meshes are decorative and do not currently participate in player collision.

## Research and engine fit

Babylon.js supports heightmap-derived ground meshes and normal mesh vertex data. The implementation uses the latter so mountain silhouettes can be generated directly from deterministic math and coloured per vertex without creating or downloading heightmap images. Reference material:

- Babylon.js heightmap ground: https://doc.babylonjs.com/features/featuresDeepDive/mesh/creation/set/ground_hmap/
- Ridged multifractal noise and domain warping are established ways to create sharp, non-uniform ridgelines; see https://github.com/jfblanchard/fractal-terrain and https://github.com/SimonSorcerer/terrain-generator
- Hydraulic erosion can carve drainage networks and sediment fans into an initial heightfield; see https://github.com/ctkrug/erosion

## Deliberate limits / next quality pass

This is the first real mountain system, not a finished geological simulator. It currently has no hydraulic or thermal erosion, no stratified cliff meshes, no distant LOD/chunk streaming, and no collision or walkable paths on the mountain slopes. The current heightfields are four horizon ranges rather than a continuous explorable mountain biome.

Next improvements should be driven by actual in-game screenshots and performance measurements:

1. Tune range distance, peak height and silhouettes against the camera's actual horizon.
2. Add a low-cost erosion pass offline or at generation time to carve gullies and alluvial fans.
3. Blend slope-aware rock, scree and dust materials instead of relying only on vertex colour.
4. Add LOD or impostors only if profiling shows a need.
5. If mountains become explorable, replace the flat ground assumption with chunked terrain and robust collision/navigation.

Do not replace these meshes with scaled cylinders or randomly scattered cones.
