# Asset pipeline — Space Pimp Commander

Our default is **reuse → adapt → generate → create**. Do not spend days modelling generic content that already exists at better quality.

## Discovery sources

| Source | Best use | Checks before adoption |
|---|---|---|
| [Babylon.js Asset Librarian](https://doc.babylonjs.com/toolsAndResources/assetLibraries/) | Babylon-ready examples and assets | Verify the individual asset's license and runtime requirements |
| [Babylon.js Playground](https://playground.babylonjs.com/) | Reusable implementation ideas and scene techniques | Check source/license; a demo is not automatically a redistributable asset |
| [Three.js Demos](https://threejsdemos.com/) | Procedural systems, shaders, environment techniques and inspiration | Check each demo's source license and dependencies before porting |
| [Sketchfab](https://sketchfab.com/) | Distinctive characters, props, buildings and vehicles | Filter by downloadable license; retain attribution where required |
| [Poly Pizza](https://poly.pizza/) | Stylized low-poly models | Check each model's license and attribution |
| [Quaternius](https://quaternius.com/) | Cohesive game-ready packs | Check pack license and whether commercial use/modification is permitted |
| [Kenney](https://kenney.nl/assets) | Consistent supporting game assets | Check the license packaged with the selected pack |
| [Poly Haven](https://polyhaven.com/) | HDRIs, textures and materials | CC0 library; preserve source metadata |
| [ambientCG](https://ambientcg.com/) | PBR materials and surface textures | CC0 library; preserve source metadata |
| [BlenderKit](https://www.blenderkit.com/) | Blender models, materials and scenes | Check asset-specific license and account requirements |
| [Fab](https://www.fab.com/) | Professional environment, character and animation packs | Check the specific marketplace license and redistribution limits |

## Asset intake rules

For every adopted asset, record:

- Name, creator, source URL and retrieval date.
- Exact license and attribution requirements.
- Original file format and local project path.
- Intended use and any modifications.
- Polygon/texture footprint, animation/rig requirements and collision approach.
- Whether the asset can be redistributed with the game.

Prefer glTF/GLB for runtime models. Keep source files where license permits; keep optimized runtime exports separate. Never commit marketplace assets until redistribution rights are clear.

## Visual cohesion

Imported assets should be reviewed against a shared Pimpala art direction: stylized frontier silhouettes, sun-baked ochres, faded teal accents, dark plum shadows, warm late-day light, restrained surface detail and the chosen low-resolution presentation. Rework materials, scale, lighting and small details before rejecting a good asset.

## Custom asset threshold

Create custom assets when they are game-defining or cannot be sourced at the required quality: brain slugs, signature alien species, major named characters, iconic vehicles, important landmarks and unique possession-related visuals. Generic barrels, rocks, chairs, fences, doors and vegetation should normally be sourced or procedurally assembled.

## Current scene note

The initial Pimpala scene is a visual/playability scaffold using simple procedural geometry. It is not the final asset quality bar. Replace generic supporting pieces with curated models as they are selected; preserve the scene layout and world scale where practical.
