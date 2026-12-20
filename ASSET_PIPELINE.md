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


## Current integration — first frontier town kit

The first external environment is now wired into the Babylon.js scene as a remote GLB:
- **Wild West Frontier Town — Main Street** by 3DAssets.dev.
- Runtime source: https://cdn.3dassets.dev/assets/30133/v1/model.glb
- Pack page: https://3dassets.dev/packs/wild-west-frontier-town
- License: CC0 1.0 Universal; no attribution required.
- Starter scene: 1.39 MB, 39,814 triangles, 143 meshes, 11 materials; approximately 45.7 × 11.3 × 18.8 m.
- Includes six modular false-front businesses, boardwalk/porch/balcony pieces, furnished saloon interior, church, jail, water tower, windmill, well and street props.
- The pack declares all 40 assets AI-generated (Claude Fable 5.1). This is a practical first environment integration, not a final art-quality endorsement. Review it in-game and compare it against more human-authored options before locking the town's visual identity.
- The scene is rotated to align its main street with the existing Booty Bay approach. Imported meshes receive collision flags; imported animation groups are started.
- The asset is streamed from the creator's permanent CORS-enabled CDN rather than copied into this repository. This keeps the initial repository lean, but means the environment depends on that CDN being available. A local vendored copy can be considered after visual acceptance and license/source verification.

## First asset shortlist (2026-12-20)

These are concrete candidates discovered during the initial project setup. They are not yet bundled into the repository; inspect their previews and individual files before choosing what becomes part of the Pimpala scene.

### Strong first candidates

- [Copperbluff Main Street Kit — BennyTheHeal](https://elliottfhotmailfr.itch.io/copperbluff-main-street-kit): CC0, GLB/FBX, 46 modular pieces, seven assembled buildings, 21,732 triangles, editable Blender source and a Godot street demo. Particularly promising as a coherent, human-authored starter town kit. Preview/catalog: https://getassetpack.com/asset/copperbluff-main-street-kit
- [Wild West Frontier Town — 3DAssets.dev](https://3dassets.dev/packs/wild-west-frontier-town): CC0, 40 GLB models, 3.6 MB, 79,148 triangles, shared metre scale and palette. Includes facade bays, boardwalk, saloon room/furnishings, church, jail, water tower, windmill, well and street props. The pack reports AI-assisted geometry; inspect quality carefully before adopting. Starter scene: https://cdn.3dassets.dev/assets/30133/v1/model.glb
- [Low-Poly Frontier Town Kit — Left It Running](https://leftitrunning.itch.io/frontier-town-kit): CC0, 38 models, 8,798 triangles, GLB/FBX/OBJ/Blend and a shared palette texture. Includes saloon, general store, sheriff's office, water tower, wind pump, wagon, horse, mine entrance and desert props.
- [Low Poly Wild West Town Vol.2 — reodesuxz](https://reodesuxz.itch.io/low-poly-wild-west-town-vol2-pack): 29 models in GLB/FBX/OBJ/Blend; commercial use permitted under its stated terms. Includes hotel, jail, barbershop, undertaker, stable, chapel, wagons, saloon bar and props.

### Additional useful finds

- [Old West Town — NaiveGoblin](https://naivegoblin.itch.io/old-west-asset-pack): CC0 GLB pack with buildings and some nature assets; listed as a prototype and still developing.
- [Retro Town Buildings — kkyqr](https://kkyqr.itch.io/retro-town-buildings-low-poly-3d): 71 CC0 GLB models with a retro-console look; useful for country-town structures and supporting props.
- [Quaternius license](https://quaternius.com/license): current QAL permits commercial use and modification, but prohibits redistributing the assets as standalone assets.

**Initial recommendation:** inspect Copperbluff first for the main street's visual quality and modularity; compare its look against the 3DAssets.dev pack for interior completeness and component coverage. Do not automatically use an entire pack unchanged. Mix only assets whose proportions, palette and surface treatment can be brought into one coherent Pimpala style.
