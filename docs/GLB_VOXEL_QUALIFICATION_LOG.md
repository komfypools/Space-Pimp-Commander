# GLB to Voxel Texture Qualification Log

Status: texture sampling and palette path implemented; browser regression added; visual/export fidelity still under verification.
Branch: `release/technology-lab-textured-voxels`

## User-reported defect

The public workbench converted GLB geometry into white voxel output. The deployed implementation used only each material's base color and did not sample the GLB material texture map, so textured models lost their authored appearance.

## Corrective implementation

The replacement workbench uses Three.js GLTFLoader and `@margoengine/voxel-edit@1.0.1`. It samples texture pixels through UV coordinates and supplies per-vertex RGBA colors to Margo's voxelizer. It retains the generated voxel palette and displays palette diagnostics (`texture_sampled_vertices`, `palette_color_count`, `palette_preview`). The UI supports choosing source assets, voxel pitch, surface/solid conversion, and bundle export.

## Regression gate

The Copperbluff saloon browser test now requires:
- source texture samples greater than zero;
- non-empty output voxel data;
- more than one palette color;
- at least one palette color other than white.

The full 46-model corpus benchmark previously recorded 4,050 texture-derived samples for `town_saloon`; this proves the texture sampler ran, not that visual similarity or exported round-trip is fully qualified. The new output-palette assertions are the stronger regression gate.

## Known limitations / remaining qualification

- Palette sampling and voxel palette assignment are not yet proof of pixel-perfect texture baking.
- Need visual comparison of source and voxel previews at representative pitches, including repeated/atlas UVs, alpha textures, normal/roughness maps, and multi-material meshes.
- Need export/re-import round-trip tests that assert palette and voxel appearance metadata survive.
- Solid fill still has the documented closed-mesh/parity limitations.
- Do not select Margo as final production asset pipeline until texture fidelity, metadata, geometry edge cases and Android performance are qualified.

## Vlox page wiring

The public Vlox HTML previously referenced missing `src/vlox-lab/main.js`. The release page references the present `src/technology-lab/vlox-runtime.js`, with dedicated world/generator/mesher module workers under `src/technology-lab/Contexts`.
