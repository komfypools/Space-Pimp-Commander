# Frontier asset comparison — Booty Bay

Updated: 2026-12-20

## Decision

**Copperbluff Main Street is the preferred candidate for Booty Bay's long-term modular town kit.** The current 3DAssets.dev Wild West Frontier Town remains the fast scene prototype and source for the first Loose Goose interior pass. Do not treat either kit as final art direction until the models have been inspected inside Babylon.js.

## Copperbluff Main Street Kit — BennyTheHeal

Source: https://elliottfhotmailfr.itch.io/copperbluff-main-street-kit  
Catalog: https://getassetpack.com/asset/copperbluff-main-street-kit  
License: CC0 1.0; commercial use, modification and redistribution permitted; attribution optional.  
Download: `copperbluff-main-street-kit-copperbluff-main-street-kit.zip`, version 1.0.2, 17 MB.

- 46 modular pieces, 21,732 triangles, GLB and FBX.
- Seven assembled buildings, including a saloon with swing doors and a brick bank with a working safe.
- Shared 4 m grid and metre scale.
- Editable Blender source and Python source that builds the pieces.
- Godot 4 demo with moving saloon doors, jail cell, bank safe and windmill.
- Creator disclosure says AI tools were used to write Blender scripts; the listing does not describe the model geometry itself as AI-generated.

**Why it is the leading candidate:** compact geometry, a consistent modular grid, editable source, and the possibility of extending beyond the main street into matching canyon, railroad, mine, ranch, fort, ghost-town, stage-line, mission and river-landing kits.

The free main-street ZIP download was successfully initiated through itch.io's no-payment flow. The browser download completed on the remote browser, but the ZIP has not yet been imported into this repository or inspected in Blender/Babylon. It must not be represented as vendored in the project.

## Wild West Frontier Town — 3DAssets.dev

Source: https://3dassets.dev/packs/wild-west-frontier-town  
Starter scene: https://cdn.3dassets.dev/assets/30133/v1/model.glb  
License: CC0 1.0; no attribution required.

- 40 assets, 79,148 triangles across the pack.
- Starter scene: 1.39 MB, 39,814 triangles, 143 meshes, 11 materials.
- Modular 3.2 m bays, six storefront facades, boardwalk, porch roofs, balconies, saloon room, church, jail, water tower, windmill and props.
- The pack declares all 40 assets AI-generated (Claude Fable 5.1).

**Why it remains useful:** the starter scene gives us a complete town layout quickly, and its individual saloon props are separately available as GLBs. Those standalone pieces are now being used for the Loose Goose room prototype.

## Current use in the game

- The 3DAssets.dev starter scene is loaded into the Booty Bay blockout as a temporary whole-scene environment.
- The Loose Goose prototype uses its standalone saloon facade, bar counter, mirrored back bar, card table, round tables, chairs, piano, stove and spittoon GLBs.
- Copperbluff is not yet in the repository because the ZIP downloaded in a remote browser session is not available as a local project file. Attach the ZIP to the project conversation to allow direct extraction, visual comparison, and integration.
- Keep source, creator, license, retrieval date, original file names, modifications and runtime asset paths recorded for every adopted asset.

## Next asset decision

After Copperbluff is available locally, compare the actual models in the Babylon scene for:
1. silhouette and architectural quality at game camera distance;
2. material palette and consistency with Pimpala's sunset frontier art direction;
3. modularity and ease of rebranding buildings for Loose Goose, sheriff, Quiki-Mart and other businesses;
4. interior coverage, doors, collision and walkable geometry;
5. download size, triangles, mesh/material count and texture cost.

Prefer mixing kits only when their proportions, palette and surface treatment can be unified. Avoid combining visibly incompatible packs just to maximize asset count.
